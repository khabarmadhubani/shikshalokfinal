import { useEffect, useRef, useState, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { io, type Socket } from "socket.io-client";
import {
  Mic, MicOff, Video, VideoOff, MonitorUp, MonitorX, PhoneOff,
  Users, MessageSquare, X, Send, Pin, PinOff, Ban, Hand,
  Radio, AlertCircle, Camera, CircleDot, Loader2, CheckCircle2, Square, RefreshCw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const SOCKET_PATH = "/api/socket.io";
const API = window.location.origin;

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    {
      urls: "turn:openrelay.metered.ca:80",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:openrelay.metered.ca:443",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:openrelay.metered.ca:443?transport=tcp",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ],
};

interface ChatMsg {
  id: string;
  userId: string;
  userName: string;
  message: string;
  isHost: boolean;
  timestamp: string;
}

interface PollState {
  question: string;
  options: string[];
  results?: Record<string, number>;
  total?: number;
}

interface HandRaiser { userId: string; userName: string; }

type Phase = "setup" | "live";

export default function LiveBroadcast() {
  const [match, params] = useRoute("/live/:sessionId");
  const sessionId = params?.sessionId ?? "";
  const [, navigate] = useLocation();
  const { user } = useAuth();

  const broadcasterId = user?.email ?? "admin";
  const broadcasterName = user?.name ?? "Admin";

  const [phase, setPhase] = useState<Phase>("setup");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCam, setSelectedCam] = useState("");
  const [selectedMic, setSelectedMic] = useState("");
  const [setupError, setSetupError] = useState("");
  const [sessionTitle, setSessionTitle] = useState("Live Class");

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [screenShareError, setScreenShareError] = useState("");
  const [viewerCount, setViewerCount] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [msgText, setMsgText] = useState("");
  const [pinnedMessage, setPinnedMessage] = useState<ChatMsg | null>(null);
  const [raisedHands, setRaisedHands] = useState<HandRaiser[]>([]);
  const [poll, setPoll] = useState<PollState | null>(null);
  const [pollQ, setPollQ] = useState("");
  const [pollOpts, setPollOpts] = useState(["", ""]);
  const [showPollModal, setShowPollModal] = useState(false);
  const [showHands, setShowHands] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const [recordEnabled, setRecordEnabled] = useState(true);
  const [recordingStatus, setRecordingStatus] = useState<"idle" | "recording" | "uploading" | "done" | "error">("idle");

  const socketRef = useRef<Socket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const setupVideoRef = useRef<HTMLVideoElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartRef = useRef<number>(0);

  useEffect(() => {
    fetch(`${API}/api/live-sessions/${sessionId}`)
      .then(r => r.json())
      .then(d => { if (d?.title) setSessionTitle(d.title); })
      .catch(() => {});
  }, [sessionId]);

  const prevDeviceIdsRef = useRef<Set<string>>(new Set());

  const refreshDevices = useCallback(async (autoSelectNew = false) => {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      setDevices(devs);
      if (autoSelectNew) {
        const newIds = new Set(devs.map(d => d.deviceId));
        const added = devs.filter(d => !prevDeviceIdsRef.current.has(d.deviceId));
        const newMic = added.find(d => d.kind === "audioinput");
        const newCam = added.find(d => d.kind === "videoinput");
        if (newMic) setSelectedMic(newMic.deviceId);
        if (newCam) setSelectedCam(newCam.deviceId);
        prevDeviceIdsRef.current = newIds;
      } else {
        prevDeviceIdsRef.current = new Set(devs.map(d => d.deviceId));
        const cam = devs.find(d => d.kind === "videoinput");
        const mic = devs.find(d => d.kind === "audioinput");
        setSelectedCam(prev => prev || cam?.deviceId || "");
        setSelectedMic(prev => prev || mic?.deviceId || "");
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
        localStreamRef.current = stream;
        if (setupVideoRef.current) setupVideoRef.current.srcObject = stream;
        await refreshDevices(false);
      } catch {
        setSetupError("Could not access camera/microphone. Please allow permissions in your browser and try again.");
      }
    }
    init();

    const onDeviceChange = () => refreshDevices(true);
    navigator.mediaDevices.addEventListener("devicechange", onDeviceChange);
    return () => {
      localStreamRef.current?.getTracks().forEach(t => t.stop());
      navigator.mediaDevices.removeEventListener("devicechange", onDeviceChange);
    };
  }, [refreshDevices]);

  const startRecording = useCallback((stream: MediaStream) => {
    try {
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm") ? "video/webm" : "video/mp4";
      const mr = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_500_000 });
      recordedChunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
      mr.start(5000);
      recordingStartRef.current = Date.now();
      mediaRecorderRef.current = mr;
      setRecordingStatus("recording");
    } catch (err) {
      console.warn("MediaRecorder start failed:", err);
      setRecordingStatus("idle");
    }
  }, []);

  const uploadRecording = useCallback(async (sid: string, title: string) => {
    if (!mediaRecorderRef.current || recordedChunksRef.current.length === 0) return;
    setRecordingStatus("uploading");
    try {
      const mr = mediaRecorderRef.current;
      if (mr.state !== "inactive") await new Promise<void>(resolve => { mr.onstop = () => resolve(); mr.stop(); });
      const duration = Math.round((Date.now() - recordingStartRef.current) / 1000);
      const mimeType = mr.mimeType || "video/webm";
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      const ext = mimeType.includes("mp4") ? "mp4" : "webm";
      const urlRes = await fetch(`${API}/api/recordings/upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `recording-${sid}.${ext}`, size: blob.size, contentType: mimeType }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json() as { uploadURL: string; objectPath: string };
      const uploadRes = await fetch(uploadURL, { method: "PUT", body: blob, headers: { "Content-Type": mimeType } });
      if (!uploadRes.ok) throw new Error("Upload to storage failed");
      await fetch(`${API}/api/recordings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ liveSessionId: sid, educatorId: 0, educatorName: broadcasterName, title, videoPath: objectPath, duration, mimeType }),
      });
      setRecordingStatus("done");
    } catch (err) {
      console.error("Recording upload failed:", err);
      setRecordingStatus("error");
    }
  }, [broadcasterName]);

  const toggleLiveRecording = useCallback(async () => {
    if (recordingStatus === "recording") {
      const mr = mediaRecorderRef.current;
      if (mr && mr.state !== "inactive") {
        await new Promise<void>(resolve => { mr.onstop = () => resolve(); mr.stop(); });
      }
      await uploadRecording(sessionId, sessionTitle);
      recordedChunksRef.current = [];
      mediaRecorderRef.current = null;
    } else if (recordingStatus === "idle" || recordingStatus === "done" || recordingStatus === "error") {
      const stream = localStreamRef.current;
      if (stream) {
        recordedChunksRef.current = [];
        startRecording(stream);
      }
    }
  }, [recordingStatus, sessionId, sessionTitle, uploadRecording, startRecording]);

  const goLive = useCallback(async () => {
    setSetupError("");
    try {
      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
        ...(selectedMic ? { deviceId: { exact: selectedMic } } : {}),
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        video: selectedCam ? { deviceId: { exact: selectedCam } } : true,
        audio: audioConstraints,
      });
      localStreamRef.current?.getTracks().forEach(t => t.stop());
      localStreamRef.current = stream;
      setPhase("live");
      setTimeout(() => { if (liveVideoRef.current) liveVideoRef.current.srcObject = stream; }, 50);
      if (recordEnabled) startRecording(stream);

      fetch(`${API}/api/live-sessions/${sessionId}/go-live`, { method: "PATCH" }).catch(() => {});

      const socket = io(window.location.origin, { path: SOCKET_PATH, transports: ["websocket", "polling"] });
      socketRef.current = socket;

      socket.on("connect", () => {
        setIsConnected(true);
        socket.emit("join-room", { sessionId, userId: broadcasterId, userName: broadcasterName, role: "broadcaster" });
      });
      socket.on("disconnect", () => setIsConnected(false));
      socket.on("viewer-count", (c: number) => setViewerCount(c));

      socket.on("new-viewer", ({ viewerId }: { viewerId: string }) => {
        if (peersRef.current.has(viewerId)) return;
        const pc = new RTCPeerConnection(ICE_CONFIG);
        localStreamRef.current?.getTracks().forEach(track => {
          pc.addTrack(track, localStreamRef.current!);
        });
        pc.onicecandidate = (e) => {
          if (e.candidate) {
            socket.emit("signal", { to: viewerId, signal: { type: "candidate", candidate: e.candidate.toJSON() } });
          }
        };
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "failed" || pc.connectionState === "closed") {
            peersRef.current.delete(viewerId);
          }
        };
        pc.createOffer().then(offer => {
          return pc.setLocalDescription(offer);
        }).then(() => {
          socket.emit("signal", { to: viewerId, signal: { type: "offer", sdp: pc.localDescription } });
        }).catch(() => {});
        peersRef.current.set(viewerId, pc);
      });

      socket.on("signal", ({ from, signal }: { from: string; signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit } }) => {
        const pc = peersRef.current.get(from);
        if (!pc || pc.signalingState === "closed") return;
        if (signal.type === "answer" && signal.sdp) {
          pc.setRemoteDescription(new RTCSessionDescription(signal.sdp)).catch(() => {});
        } else if (signal.type === "candidate" && signal.candidate) {
          pc.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
        }
      });

      socket.on("user-left", ({ userId: uid }: { userId: string }) => {
        peersRef.current.get(uid)?.close();
        peersRef.current.delete(uid);
      });

      socket.on("chat-message", (msg: ChatMsg) => {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
      });

      socket.on("hand-raised", ({ userId: uid, userName: uName, raised }: { userId: string; userName: string; raised: boolean }) => {
        setRaisedHands(prev => raised
          ? [...prev.filter(h => h.userId !== uid), { userId: uid, userName: uName }]
          : prev.filter(h => h.userId !== uid));
      });

      socket.on("message-pinned", (msg: ChatMsg) => setPinnedMessage(msg));
      socket.on("message-unpinned", () => setPinnedMessage(null));
      socket.on("poll-results", (d: { results: Record<string, number>; total: number }) => {
        setPoll(prev => prev ? { ...prev, results: d.results, total: d.total } : null);
      });
      socket.on("poll-ended", () => setPoll(null));
    } catch {
      setSetupError("Failed to start broadcast. Please check camera/mic permissions and try again.");
    }
  }, [sessionId, broadcasterId, broadcasterName, selectedCam, selectedMic]);

  const cleanup = () => {
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    peersRef.current.forEach(pc => pc.close());
    peersRef.current.clear();
    socketRef.current?.disconnect();
  };

  useEffect(() => { return () => { if (phase === "live") cleanup(); }; }, [phase]);

  const toggleMic = () => {
    const t = localStreamRef.current?.getAudioTracks()[0];
    if (t) { t.enabled = !t.enabled; setMicOn(t.enabled); }
  };

  const toggleCam = () => {
    const t = localStreamRef.current?.getVideoTracks()[0];
    if (t) { t.enabled = !t.enabled; setCamOn(t.enabled); }
  };

  const shareScreen = async () => {
    setScreenShareError("");
    if (screenSharing) {
      try {
        const cam = await navigator.mediaDevices.getUserMedia({ video: selectedCam ? { deviceId: { exact: selectedCam } } : true });
        const camTrack = cam.getVideoTracks()[0];
        localStreamRef.current?.getVideoTracks().forEach(t => t.stop());
        peersRef.current.forEach(pc => {
          pc.getSenders().find(s => s.track?.kind === "video")?.replaceTrack(camTrack).catch(() => {});
        });
        const audioTracks = localStreamRef.current?.getAudioTracks() ?? [];
        const ns = new MediaStream([camTrack, ...audioTracks]);
        localStreamRef.current = ns;
        if (liveVideoRef.current) liveVideoRef.current.srcObject = ns;
        setScreenSharing(false);
      } catch (err) {
        setScreenShareError("Could not switch back to camera.");
        console.warn("Screen share stop error:", err);
      }
    } else {
      try {
        const ds = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        const dt = ds.getVideoTracks()[0];
        const audioTracks = localStreamRef.current?.getAudioTracks() ?? [];
        const ns = new MediaStream([dt, ...audioTracks]);
        peersRef.current.forEach(pc => {
          pc.getSenders().find(s => s.track?.kind === "video")?.replaceTrack(dt).catch(() => {});
        });
        localStreamRef.current = ns;
        if (liveVideoRef.current) liveVideoRef.current.srcObject = ns;
        dt.onended = async () => {
          try {
            const cam = await navigator.mediaDevices.getUserMedia({ video: selectedCam ? { deviceId: { exact: selectedCam } } : true });
            const ct = cam.getVideoTracks()[0];
            peersRef.current.forEach(pc => {
              pc.getSenders().find(s => s.track?.kind === "video")?.replaceTrack(ct).catch(() => {});
            });
            const audio = localStreamRef.current?.getAudioTracks() ?? [];
            const ns2 = new MediaStream([ct, ...audio]);
            localStreamRef.current = ns2;
            if (liveVideoRef.current) liveVideoRef.current.srcObject = ns2;
          } catch {}
          setScreenSharing(false);
        };
        setScreenSharing(true);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("not allowed") || msg.toLowerCase().includes("security")) {
          setScreenShareError("Screen sharing was blocked. Open the admin panel in a new browser tab (not the preview) and try again.");
        } else if (!msg.toLowerCase().includes("abort") && !msg.toLowerCase().includes("cancel")) {
          setScreenShareError("Could not start screen sharing. Please try again.");
        }
        console.warn("Screen share error:", err);
      }
    }
  };

  const endSession = async () => {
    socketRef.current?.emit("end-session");
    fetch(`${API}/api/live-sessions/${sessionId}/end`, { method: "PATCH" }).catch(() => {});
    const wasRecording = recordingStatus === "recording";
    cleanup();
    if (wasRecording) await uploadRecording(sessionId, sessionTitle);
    navigate("/live-sessions");
  };

  const sendMessage = () => {
    if (!msgText.trim()) return;
    socketRef.current?.emit("chat-message", { message: msgText.trim(), userName: broadcasterName, isHost: true });
    setMsgText("");
  };

  const launchPoll = () => {
    const opts = pollOpts.filter(o => o.trim());
    if (!pollQ.trim() || opts.length < 2) return;
    socketRef.current?.emit("launch-poll", { question: pollQ.trim(), options: opts });
    setPoll({ question: pollQ.trim(), options: opts });
    setShowPollModal(false); setPollQ(""); setPollOpts(["", ""]);
  };

  const cams = devices.filter(d => d.kind === "videoinput");
  const mics = devices.filter(d => d.kind === "audioinput");

  if (!match) return null;

  // ── Setup screen ──────────────────────────────────────────────────────────
  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-3xl">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Radio className="w-6 h-6 text-red-500" />
              <span className="text-2xl font-bold">Broadcast Studio</span>
              <span className="ml-1 text-xs bg-violet-600/30 text-violet-300 border border-violet-500/30 px-2 py-0.5 rounded-full">Admin</span>
            </div>
            <p className="text-zinc-400 text-sm">{sessionTitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="relative aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-700">
              <video ref={setupVideoRef} autoPlay playsInline muted
                className="w-full h-full object-cover" style={{ transform: "scaleX(-1)" }} />
              {setupError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/95 gap-3 p-4 text-center">
                  <Camera className="w-10 h-10 text-zinc-500" />
                  <p className="text-zinc-400 text-sm">{setupError}</p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wide">Camera</label>
                <select value={selectedCam} onChange={e => setSelectedCam(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50">
                  {cams.length === 0 && <option value="">No camera detected</option>}
                  {cams.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || "Camera"}</option>)}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Microphone</label>
                  <button
                    type="button"
                    onClick={() => refreshDevices(false)}
                    title="Refresh device list"
                    className="flex items-center gap-1 text-zinc-500 hover:text-zinc-200 text-xs transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
                <select value={selectedMic} onChange={e => setSelectedMic(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50">
                  {mics.length === 0 && <option value="">No microphone detected</option>}
                  {mics.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || "Microphone"}</option>)}
                </select>
              </div>

              {setupError && (
                <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl px-3 py-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  {setupError}
                </div>
              )}

              <div className="bg-zinc-800/50 rounded-xl p-3 space-y-1.5 text-xs text-zinc-400 border border-zinc-700">
                <p className="font-medium text-zinc-300">Admin Broadcast Controls</p>
                <p>• Students will only watch — no student video or mic</p>
                <p>• You can share your screen at any time</p>
                <p>• Pin messages, remove students, launch polls</p>
              </div>

              <button
                onClick={() => setRecordEnabled(v => !v)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-sm border transition-all ${recordEnabled ? "bg-red-500/10 border-red-500/30 text-red-400" : "bg-zinc-800/50 border-zinc-700 text-zinc-400"}`}
              >
                <CircleDot className={`w-4 h-4 shrink-0 ${recordEnabled ? "text-red-500" : "text-zinc-500"}`} />
                <div className="flex-1 text-left">
                  <span className="font-medium">{recordEnabled ? "Recording enabled" : "Recording disabled"}</span>
                  <p className="text-xs opacity-70 mt-0.5">Session will be saved for students to replay</p>
                </div>
                <div className={`w-10 h-5 rounded-full transition-colors relative ${recordEnabled ? "bg-red-500" : "bg-zinc-600"}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${recordEnabled ? "translate-x-5" : "translate-x-0.5"}`} />
                </div>
              </button>

              <button onClick={goLive}
                className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl py-3.5 transition-colors">
                <Radio className="w-5 h-5" /> Go Live
              </button>

              <button onClick={() => navigate("/live-sessions")}
                className="w-full text-zinc-500 hover:text-zinc-300 text-sm text-center py-2 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Live screen ───────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 bg-zinc-950 text-white flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-1.5 bg-red-500 text-white px-2.5 py-1 rounded-full text-xs font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE
        </div>
        {recordingStatus === "recording" && (
          <div className="flex items-center gap-1 text-red-400 text-xs font-medium">
            <CircleDot className="w-3.5 h-3.5 animate-pulse" /> REC
          </div>
        )}
        {recordingStatus === "uploading" && (
          <div className="flex items-center gap-1 text-yellow-400 text-xs font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…
          </div>
        )}
        {recordingStatus === "done" && (
          <div className="flex items-center gap-1 text-green-400 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Saved
          </div>
        )}
        <span className="font-semibold text-sm truncate flex-1">{sessionTitle}</span>
        <div className="flex items-center gap-3 ml-auto">
          {!isConnected && <span className="text-yellow-400 text-xs">Connecting…</span>}

          {/* Manual record/stop button */}
          {recordingStatus === "uploading" ? (
            <div className="flex items-center gap-1.5 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2.5 py-1 rounded-full text-xs font-medium">
              <Loader2 className="w-3 h-3 animate-spin" /> Saving…
            </div>
          ) : recordingStatus === "recording" ? (
            <button
              onClick={toggleLiveRecording}
              className="flex items-center gap-1.5 bg-red-500/20 text-red-400 border border-red-500/40 px-2.5 py-1 rounded-full text-xs font-medium hover:bg-red-500/30 transition-colors"
            >
              <Square className="w-3 h-3 fill-red-400" /> Stop REC
            </button>
          ) : (
            <button
              onClick={toggleLiveRecording}
              className="flex items-center gap-1.5 bg-zinc-700 hover:bg-zinc-600 text-zinc-200 border border-zinc-600 px-2.5 py-1 rounded-full text-xs font-medium transition-colors"
            >
              <CircleDot className="w-3 h-3 text-red-400" />
              {recordingStatus === "done" ? "REC Again" : "REC"}
            </button>
          )}

          <div className="flex items-center gap-1.5 text-sm text-zinc-300">
            <Users className="w-4 h-4 text-zinc-400" />
            <span className="font-semibold">{viewerCount}</span>
            <span className="text-zinc-500 text-xs">watching</span>
          </div>
          {raisedHands.length > 0 && (
            <button onClick={() => setShowHands(!showHands)}
              className="flex items-center gap-1 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2.5 py-1 rounded-full text-xs font-medium hover:bg-yellow-500/30">
              <Hand className="w-3.5 h-3.5" /> {raisedHands.length}
            </button>
          )}
        </div>
      </div>

      {showHands && raisedHands.length > 0 && (
        <div className="absolute top-14 right-4 z-50 bg-zinc-800 border border-zinc-700 rounded-xl p-3 w-52 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-zinc-300">Raised Hands</span>
            <button onClick={() => setShowHands(false)}><X className="w-3.5 h-3.5 text-zinc-500" /></button>
          </div>
          {raisedHands.map(h => <p key={h.userId} className="text-xs text-zinc-300 py-0.5 truncate">✋ {h.userName}</p>)}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="min-h-0 flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            <video ref={liveVideoRef} autoPlay playsInline muted
              className="w-full h-full object-contain" style={{ transform: screenSharing ? "none" : "scaleX(-1)" }} />
            {!camOn && !screenSharing && (
              <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-2">
                <VideoOff className="w-10 h-10 text-zinc-600" />
                <p className="text-zinc-500 text-sm">Camera is off</p>
              </div>
            )}
            {screenSharing && (
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-blue-600/90 px-2.5 py-1 rounded-full text-xs font-medium">
                <MonitorUp className="w-3.5 h-3.5" /> Screen sharing
              </div>
            )}
          </div>

          <div className="bg-zinc-900 border-t border-zinc-800 px-4 py-3 shrink-0">
            {poll && (
              <div className="mb-3 bg-zinc-800 border border-zinc-700 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium truncate">📊 {poll.question}</p>
                  <button onClick={() => { socketRef.current?.emit("end-poll"); setPoll(null); }}
                    className="text-zinc-400 hover:text-white text-xs ml-2 shrink-0">End poll</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {poll.options.map(opt => {
                    const votes = poll.results?.[opt] ?? 0;
                    const total = poll.total ?? 0;
                    const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
                    return <div key={opt} className="bg-zinc-700 rounded-lg px-2.5 py-1 text-xs">{opt}: <span className="font-bold text-white">{pct}%</span> ({votes})</div>;
                  })}
                </div>
              </div>
            )}

            {screenShareError && (
              <div className="mb-2 text-xs text-orange-300 bg-orange-900/40 border border-orange-500/30 rounded-lg px-3 py-2 text-center">
                {screenShareError}
              </div>
            )}
            <div className="flex items-center justify-center gap-3">
              <button onClick={toggleMic} title={micOn ? "Mute" : "Unmute"}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${micOn ? "bg-zinc-700 hover:bg-zinc-600" : "bg-red-500 hover:bg-red-600"}`}>
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <button onClick={toggleCam} title={camOn ? "Camera off" : "Camera on"}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${camOn ? "bg-zinc-700 hover:bg-zinc-600" : "bg-red-500 hover:bg-red-600"}`}>
                {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </button>
              <button onClick={shareScreen} title={screenSharing ? "Stop share" : "Share screen"}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${screenSharing ? "bg-blue-500 hover:bg-blue-600" : "bg-zinc-700 hover:bg-zinc-600"}`}>
                {screenSharing ? <MonitorX className="w-5 h-5" /> : <MonitorUp className="w-5 h-5" />}
              </button>
              <button onClick={() => setShowPollModal(true)} title="Poll"
                className="w-12 h-12 rounded-full bg-zinc-700 hover:bg-zinc-600 flex items-center justify-center">
                <span className="text-lg">📊</span>
              </button>
              <button onClick={() => setChatOpen(!chatOpen)} title="Chat"
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${chatOpen ? "bg-violet-600 hover:bg-violet-500" : "bg-zinc-700 hover:bg-zinc-600"}`}>
                <MessageSquare className="w-5 h-5" />
              </button>
              <button onClick={endSession} title="End session"
                className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center">
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {chatOpen && (
          <div className="w-80 bg-zinc-900 border-l border-zinc-800 flex flex-col shrink-0">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <span className="font-semibold text-sm flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Live Chat</span>
              <button onClick={() => setChatOpen(false)} className="text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            {pinnedMessage && (
              <div className="mx-3 mt-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-2.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-yellow-400 flex items-center gap-1"><Pin className="w-2.5 h-2.5" />Pinned</span>
                  <button onClick={() => socketRef.current?.emit("unpin-message")} className="text-zinc-500 hover:text-white"><PinOff className="w-3 h-3" /></button>
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{pinnedMessage.message}</p>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.length === 0 && <p className="text-zinc-500 text-xs text-center py-6">No messages yet</p>}
              {messages.map(m => (
                <div key={m.id} className="group">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {m.isHost && <span className="text-[10px] bg-violet-600/30 text-violet-300 px-1.5 rounded">Host</span>}
                        <span className="text-[10px] text-zinc-400 truncate">{m.userName}</span>
                      </div>
                      <div className={`px-3 py-2 rounded-2xl text-xs leading-relaxed ${m.isHost ? "bg-violet-600/25 border border-violet-500/20 text-violet-100" : "bg-zinc-800 text-zinc-100"}`}>
                        {m.message}
                      </div>
                    </div>
                    {!m.isHost && (
                      <div className="hidden group-hover:flex flex-col gap-1 shrink-0 mt-4">
                        <button onClick={() => socketRef.current?.emit("pin-message", m)} title="Pin" className="text-zinc-500 hover:text-yellow-400"><Pin className="w-3 h-3" /></button>
                        <button onClick={() => socketRef.current?.emit("ban-user", { targetUserId: m.userId })} title="Remove" className="text-zinc-500 hover:text-red-400"><Ban className="w-3 h-3" /></button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t border-zinc-800 flex gap-2">
              <input className="flex-1 bg-zinc-800 text-white text-xs rounded-xl px-3 py-2 placeholder:text-zinc-500 focus:outline-none border border-zinc-700 focus:border-violet-500"
                placeholder="Say something to students…" value={msgText}
                onChange={e => setMsgText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()} />
              <button onClick={sendMessage} className="w-8 h-8 rounded-xl bg-violet-600 hover:bg-violet-500 flex items-center justify-center shrink-0">
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showPollModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-5 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Launch a Poll</h3>
              <button onClick={() => setShowPollModal(false)} className="text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <input className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-3 py-2.5 text-sm mb-3 focus:outline-none focus:border-violet-500 placeholder:text-zinc-500"
              placeholder="Poll question…" value={pollQ} onChange={e => setPollQ(e.target.value)} />
            <div className="space-y-2 mb-3">
              {pollOpts.map((opt, i) => (
                <input key={i}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500 placeholder:text-zinc-500"
                  placeholder={`Option ${i + 1}…`} value={opt}
                  onChange={e => { const o = [...pollOpts]; o[i] = e.target.value; setPollOpts(o); }} />
              ))}
            </div>
            <button onClick={() => setPollOpts([...pollOpts, ""])} className="text-xs text-zinc-400 hover:text-white mb-4 block">+ Add option</button>
            <button onClick={launchPoll} className="w-full bg-violet-600 hover:bg-violet-500 text-white font-medium rounded-xl py-2.5 text-sm">Launch Poll</button>
          </div>
        </div>
      )}
    </div>
  );
}
