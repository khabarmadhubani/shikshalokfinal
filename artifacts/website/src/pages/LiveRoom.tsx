import { useEffect, useRef, useState, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { io, type Socket } from "socket.io-client";
import {
  Lock, LogIn, CreditCard, ShieldCheck, CheckCircle, Loader2, AlertTriangle,
  MessageSquare, Hand, X, Send, Pin, PinOff, ArrowLeft, Radio,
  Mic, MicOff, Video, VideoOff, MonitorUp, MonitorX, PhoneOff,
  Users, Ban, AlertCircle, Camera, Maximize2, Minimize2, Scan, ScanLine,
} from "lucide-react";
import { getStudentUser } from "@/lib/session";

// ─── Auth detection ───────────────────────────────────────────────────────────

interface ActiveUser {
  role: "educator" | "admin" | "student";
  name: string;
  id: string;
}

function detectActiveUser(): ActiveUser {
  // 0. If URL has ?student=1 (e.g. from admin "View Room" preview link), force student role
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("student") === "1") {
      const s = getStudentUser();
      const name = s?.name ?? "Preview";
      const id = s?.id ? String(s.id) : `preview-${Math.random().toString(36).slice(2, 7)}`;
      return { role: "student", name, id };
    }
  } catch {}

  // 1. Student login takes HIGHEST priority — a logged-in student always sees student view
  const s = getStudentUser();
  if (s?.id) {
    return { role: "student", name: s.name ?? "Student", id: String(s.id) };
  }

  // 2. No student logged in — check if an educator is logged in (localStorage, set on panel load/login)
  try {
    const raw = localStorage.getItem("edu_live_broadcaster");
    if (raw) {
      const u = JSON.parse(raw);
      if (u?.role && u?.id) {
        const name = `${u.name ?? ""} ${u.lastName ?? ""}`.trim() || (u.role === "admin" ? "Admin" : "Educator");
        return { role: u.role as "educator" | "admin", name, id: String(u.id) };
      }
    }
  } catch {}

  // 3. sessionStorage fallback (same-tab sessions)
  try {
    const eduRaw = sessionStorage.getItem("edu_educator_user");
    if (eduRaw) {
      const u = JSON.parse(eduRaw);
      if (u?.id) {
        localStorage.setItem("edu_live_broadcaster", JSON.stringify({ role: "educator", id: u.id, name: u.name ?? "Educator", lastName: u.lastName ?? "" }));
        return { role: "educator", name: `${u.name ?? "Educator"} ${u.lastName ?? ""}`.trim(), id: String(u.id) };
      }
    }
  } catch {}
  try {
    const adminRaw = sessionStorage.getItem("edu_admin_user");
    if (adminRaw) {
      const u = JSON.parse(adminRaw);
      if (u?.email) {
        localStorage.setItem("edu_live_broadcaster", JSON.stringify({ role: "admin", id: u.email, name: u.name ?? "Admin", lastName: "" }));
        return { role: "admin", name: u.name ?? "Admin", id: u.email };
      }
    }
  } catch {}

  // 4. Not logged in at all — show student/guest view
  return {
    role: "student",
    name: "Guest",
    id: `guest-${Math.random().toString(36).slice(2, 7)}`,
  };
}

// ─── Shared types ─────────────────────────────────────────────────────────────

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
  voted?: string;
  results?: Record<string, number>;
  total?: number;
  ended?: boolean;
}

const SOCKET_PATH = "/api/socket.io";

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

// ─── Live Session Payment Gate ────────────────────────────────────────────────

interface GatewayInfo { id: string; name: string; displayName: string; keyId: string; }

function LiveSessionPaymentGate({
  sessionId, price, title, thumbnail, educatorName,
  studentUser, onPaymentSuccess,
}: {
  sessionId: string;
  price: number;
  title: string;
  thumbnail: string;
  educatorName: string;
  studentUser: { id: string; name: string; lastName?: string; email?: string; mobile?: string };
  onPaymentSuccess: () => void;
}) {
  const [, navigate] = useLocation();
  const [step, setStep] = useState<"ready" | "no-gateway" | "paying" | "verifying" | "done" | "error">("ready");
  const [gateway, setGateway] = useState<GatewayInfo | null>(null);
  const [iframeUrl, setIframeUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    fetch("/api/payments/active-gateway")
      .then(r => r.json())
      .then((d: { gateway: GatewayInfo | null }) => {
        if (!d.gateway) setStep("no-gateway");
        else setGateway(d.gateway);
      })
      .catch(() => setStep("no-gateway"));
  }, []);

  useEffect(() => {
    async function handleMessage(event: MessageEvent) {
      let payload: { type: string; razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string; paymentIntentId?: string; message?: string; description?: string } | null = null;
      try { payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data; } catch { return; }
      if (!payload?.type) return;

      if (payload.type === "success") {
        setStep("verifying");
        try {
          let verified = false;
          let paymentRef = "";

          if (gateway?.id === "razorpay" && payload.razorpay_order_id) {
            const vRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: payload.razorpay_order_id,
                razorpay_payment_id: payload.razorpay_payment_id,
                razorpay_signature: payload.razorpay_signature,
              }),
            });
            const vData = await vRes.json() as { verified: boolean; paymentId?: string };
            verified = vData.verified;
            paymentRef = vData.paymentId ?? "";
          } else if (gateway?.id === "stripe" && payload.paymentIntentId) {
            verified = true;
            paymentRef = payload.paymentIntentId;
          }

          if (!verified) { setErrorMsg("Payment verification failed."); setStep("error"); return; }

          await fetch(`/api/live-sessions/${sessionId}/record-payment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: Number(studentUser.id),
              studentName: `${studentUser.name} ${studentUser.lastName ?? ""}`.trim(),
              studentEmail: studentUser.email ?? "",
              paidAmount: price,
              paymentMethod: gateway?.id ?? "online",
              paymentRef,
            }),
          });
          setStep("done");
          setTimeout(() => onPaymentSuccess(), 2000);
        } catch { setErrorMsg("Something went wrong after payment. Please contact support."); setStep("error"); }
      } else if (payload.type === "failed") {
        setErrorMsg(payload.description ?? payload.message ?? "Payment failed. Please try again.");
        setStep("error");
      } else if (payload.type === "dismissed") {
        setStep("ready");
        setIframeUrl("");
      } else if (payload.type === "error") {
        setErrorMsg(payload.message ?? "Payment error.");
        setStep("error");
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [gateway, sessionId, price, studentUser]);

  async function handlePay() {
    if (!gateway) return;
    setStep("paying");
    setErrorMsg("");
    const prefill_name = `${studentUser.name} ${studentUser.lastName ?? ""}`.trim();
    const prefill_email = studentUser.email ?? "";
    const prefill_contact = studentUser.mobile ?? "";

    try {
      if (gateway.id === "razorpay") {
        const oRes = await fetch("/api/payments/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: price, sessionId, sessionTitle: title }),
        });
        const oData = await oRes.json() as { orderId?: string; amount?: number; currency?: string; keyId?: string; error?: string };
        if (!oRes.ok || !oData.orderId) { setErrorMsg(oData.error ?? "Could not create order."); setStep("error"); return; }
        const params = new URLSearchParams({
          orderId: oData.orderId, keyId: oData.keyId ?? gateway.keyId,
          amount: String(oData.amount ?? price * 100), currency: oData.currency ?? "INR",
          name: "ShikshaLok", description: `Live Class: ${title}`,
          prefill_name, prefill_email, prefill_contact,
        });
        setIframeUrl(`/api/payments/razorpay/checkout?${params.toString()}`);
      } else if (gateway.id === "stripe") {
        const iRes = await fetch("/api/payments/stripe/create-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: price, currency: "inr", sessionId }),
        });
        const iData = await iRes.json() as { clientSecret?: string; publishableKey?: string; error?: string };
        if (!iRes.ok || !iData.clientSecret) { setErrorMsg(iData.error ?? "Could not create intent."); setStep("error"); return; }
        const params = new URLSearchParams({
          clientSecret: iData.clientSecret, publishableKey: iData.publishableKey ?? gateway.keyId,
          amount: String(price * 100), currency: "INR", courseTitle: `Live: ${title}`,
        });
        setIframeUrl(`/api/payments/stripe/checkout?${params.toString()}`);
      } else {
        setErrorMsg("Unsupported payment gateway."); setStep("error");
      }
    } catch { setErrorMsg("Failed to start payment."); setStep("error"); }
  }

  if (step === "done") {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-2xl font-black text-white mb-2">Payment Successful!</h1>
          <p className="text-zinc-400 text-sm">Joining the live class...</p>
          <Loader2 className="w-5 h-5 animate-spin mx-auto mt-4 text-primary" />
        </div>
      </div>
    );
  }

  if (step === "verifying") {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-5" />
          <h1 className="text-xl font-bold text-white mb-1">Verifying Payment...</h1>
          <p className="text-zinc-400 text-sm">Please wait.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4 py-10">
      {/* Payment iframe overlay */}
      {step === "paying" && iframeUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl relative" style={{ height: "min(90vh, 640px)" }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Lock className="w-4 h-4 text-green-400" />
                Secure Payment — {gateway?.displayName ?? gateway?.name}
              </div>
              <button className="text-zinc-400 hover:text-white text-lg" onClick={() => { setStep("ready"); setIframeUrl(""); }}>✕</button>
            </div>
            <iframe ref={iframeRef} src={iframeUrl} className="w-full h-full border-0" allow="payment" title="Payment" />
          </div>
        </div>
      )}

      <div className="w-full max-w-md">
        {/* Session info card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-5">
          {thumbnail && (
            <div className="relative h-44 overflow-hidden">
              <img src={thumbnail} alt={title} className="w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-red-500 text-white px-2.5 py-1 rounded-full text-xs font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE CLASS
              </div>
            </div>
          )}
          <div className="p-5">
            <h2 className="text-white font-bold text-base leading-snug mb-1">{title}</h2>
            {educatorName && <p className="text-zinc-400 text-sm">{educatorName}</p>}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Session fee</span>
              <span className="text-2xl font-black text-white">₹{price.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Gateway info */}
        {gateway && step !== "no-gateway" && step !== "error" && (
          <div className="flex items-center gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 mb-5">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm text-white">{gateway.displayName}</p>
              <p className="text-xs text-zinc-500">
                {gateway.id === "razorpay" ? "UPI · Cards · Net Banking · Wallets" : "Credit / Debit Card · Wallets"}
              </p>
            </div>
            <Lock className="w-4 h-4 text-green-400 ml-auto" />
          </div>
        )}

        {/* Trust badges */}
        <div className="space-y-2 text-xs text-zinc-500 mb-6">
          <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-green-400" /> Secure payment — instant access after payment</div>
          <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-green-400" /> Card details never stored on our servers</div>
        </div>

        {step === "no-gateway" && (
          <div className="text-center py-6">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <p className="text-white font-semibold mb-1">Payments Not Available</p>
            <p className="text-zinc-400 text-sm mb-5">No payment gateway configured. Contact support.</p>
            <button onClick={() => navigate("/")} className="text-sm text-primary hover:underline">Go Home</button>
          </div>
        )}

        {step === "error" && (
          <div className="mb-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
            <p className="text-red-400 text-sm font-medium mb-3">{errorMsg}</p>
            <button onClick={() => { setStep("ready"); setIframeUrl(""); }} className="text-sm text-primary hover:underline">Try Again</button>
          </div>
        )}

        {(step === "ready" || step === "paying") && gateway && (
          <button
            onClick={handlePay}
            disabled={step === "paying" && !iframeUrl}
            className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground text-base font-bold py-4 rounded-2xl hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            {step === "paying" && !iframeUrl ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Opening payment...</>
            ) : (
              <><ShieldCheck className="w-5 h-5" /> Pay ₹{price.toLocaleString("en-IN")} &amp; Join Live</>
            )}
          </button>
        )}

        <button onClick={() => navigate("/")} className="w-full mt-3 text-sm text-zinc-500 hover:text-zinc-300 transition-colors py-2">
          ← Go Back
        </button>
      </div>
    </div>
  );
}

// ─── Student gate: checks payment before showing StudentView ──────────────────

function LiveRoomStudentGate({ sessionId, activeUser }: { sessionId: string; activeUser: { id: string; name: string; role: string } }) {
  const studentUser = getStudentUser();
  const [status, setStatus] = useState<"loading" | "free" | "paid" | "unpaid">("loading");
  const [sessionMeta, setSessionMeta] = useState<{ price: number; title: string; thumbnail: string; educatorName: string }>({ price: 0, title: "", thumbnail: "", educatorName: "" });

  useEffect(() => {
    (async () => {
      try {
        const [statusRes, sessionRes] = await Promise.all([
          fetch(`/api/live-sessions/${sessionId}/payment-status?userId=${studentUser?.id ?? ""}`),
          fetch(`/api/live-sessions/${sessionId}`),
        ]);
        const statusData = await statusRes.json() as { sessionIsPaid: boolean; price: number; hasPaid: boolean; title: string };
        const sessionData = await sessionRes.json() as { thumbnail?: string; educatorName?: string };
        setSessionMeta({ price: statusData.price, title: statusData.title, thumbnail: sessionData.thumbnail ?? "", educatorName: sessionData.educatorName ?? "" });
        if (!statusData.sessionIsPaid) setStatus("free");
        else setStatus(statusData.hasPaid ? "paid" : "unpaid");
      } catch { setStatus("free"); }
    })();
  }, [sessionId, studentUser?.id]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (status === "unpaid" && studentUser) {
    return (
      <LiveSessionPaymentGate
        sessionId={sessionId}
        price={sessionMeta.price}
        title={sessionMeta.title}
        thumbnail={sessionMeta.thumbnail}
        educatorName={sessionMeta.educatorName}
        studentUser={studentUser}
        onPaymentSuccess={() => setStatus("paid")}
      />
    );
  }

  return <StudentView sessionId={sessionId} userId={activeUser.id} userName={activeUser.name} />;
}

// ─── Login gate for unauthenticated visitors ──────────────────────────────────

function LiveRoomLoginGate({ sessionId }: { sessionId: string }) {
  const [, navigate] = useLocation();
  const [showMsg, setShowMsg] = useState(false);

  function goToAuth() {
    sessionStorage.setItem("auth_redirect", `/live/${sessionId}`);
    navigate("/auth");
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <div
          className="cursor-pointer group"
          onClick={() => setShowMsg(true)}
        >
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 mb-6 flex flex-col items-center justify-center gap-4">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary/5 pointer-events-none" />
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Lock className="h-10 w-10 text-white/60" />
            </div>
            <p className="text-white/50 text-sm">Click to join the live class</p>
          </div>
        </div>
        <h2 className="text-white text-lg font-bold mb-2">Login Required</h2>
        <p className="text-zinc-400 text-sm mb-6">
          You need to log in to watch this live class and participate in the session.
        </p>
        <button
          onClick={goToAuth}
          className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-semibold py-3 rounded-xl hover:bg-primary/90 transition-colors"
        >
          <LogIn className="h-4 w-4" /> Log In to Watch
        </button>

        {showMsg && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-50 px-4" onClick={() => setShowMsg(false)}>
            <div className="bg-card border border-border rounded-2xl p-6 max-w-xs w-full text-center shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Lock className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-base font-bold text-foreground mb-2">Live Class Locked</h3>
              <p className="text-sm text-muted-foreground mb-5">
                Please log in to your student account to join this live class and interact with the educator.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={goToAuth}
                  className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <LogIn className="h-4 w-4" /> Log In Now
                </button>
                <button
                  onClick={() => setShowMsg(false)}
                  className="w-full text-sm text-muted-foreground py-2 hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export default function LiveRoom() {
  const [match, params] = useRoute("/live/:sessionId");
  const sessionId = params?.sessionId ?? "";
  const activeUser = detectActiveUser();
  const isLoggedIn = !!getStudentUser()?.id;

  if (!match) return null;

  if (activeUser.role === "educator" || activeUser.role === "admin") {
    return <BroadcasterView sessionId={sessionId} userId={activeUser.id} userName={activeUser.name} />;
  }

  if (!isLoggedIn) {
    return <LiveRoomLoginGate sessionId={sessionId} />;
  }

  return <LiveRoomStudentGate sessionId={sessionId} activeUser={activeUser} />;
}

// ─── BROADCASTER VIEW (educator / admin) ─────────────────────────────────────

type BroadcastPhase = "setup" | "live";

function BroadcasterView({ sessionId, userId, userName }: { sessionId: string; userId: string; userName: string }) {
  const [, navigate] = useLocation();
  const [phase, setPhase] = useState<BroadcastPhase>("setup");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCam, setSelectedCam] = useState("");
  const [selectedMic, setSelectedMic] = useState("");
  const [setupError, setSetupError] = useState("");
  const [sessionTitle, setSessionTitle] = useState("Live Class");

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [msgText, setMsgText] = useState("");
  const [pinnedMessage, setPinnedMessage] = useState<ChatMsg | null>(null);
  const [raisedHands, setRaisedHands] = useState<{ userId: string; userName: string }[]>([]);
  const [poll, setPoll] = useState<{ question: string; options: string[]; results?: Record<string, number>; total?: number } | null>(null);
  const [pollQ, setPollQ] = useState("");
  const [pollOpts, setPollOpts] = useState(["", ""]);
  const [showPollModal, setShowPollModal] = useState(false);
  const [showHands, setShowHands] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const setupVideoRef = useRef<HTMLVideoElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/live-sessions/${sessionId}`)
      .then(r => r.json())
      .then(d => { if (d?.title) setSessionTitle(d.title); })
      .catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    async function init() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (setupVideoRef.current) setupVideoRef.current.srcObject = stream;
        const devs = await navigator.mediaDevices.enumerateDevices();
        setDevices(devs);
        const cam = devs.find(d => d.kind === "videoinput");
        const mic = devs.find(d => d.kind === "audioinput");
        if (cam) setSelectedCam(cam.deviceId);
        if (mic) setSelectedMic(mic.deviceId);
      } catch {
        setSetupError("Could not access camera or microphone. Please check browser permissions.");
      }
    }
    init();
    return () => { localStreamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  const goLive = useCallback(async () => {
    setSetupError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: selectedCam ? { deviceId: { exact: selectedCam } } : true,
        audio: selectedMic ? { deviceId: { exact: selectedMic } } : true,
      });
      localStreamRef.current?.getTracks().forEach(t => t.stop());
      localStreamRef.current = stream;
      setPhase("live");
      setTimeout(() => { if (liveVideoRef.current) liveVideoRef.current.srcObject = stream; }, 50);

      const socket = io(window.location.origin, { path: SOCKET_PATH, transports: ["websocket", "polling"] });
      socketRef.current = socket;

      socket.on("connect", () => {
        setIsConnected(true);
        socket.emit("join-room", { sessionId, userId, userName, role: "broadcaster" });
      });
      socket.on("disconnect", () => setIsConnected(false));
      socket.on("viewer-count", (c: number) => setViewerCount(c));

      const sendOfferToViewer = (viewerId: string) => {
        const existing = peersRef.current.get(viewerId);
        if (existing) { try { existing.close(); } catch {} peersRef.current.delete(viewerId); }
        if (!localStreamRef.current) return;
        const pc = new RTCPeerConnection(ICE_CONFIG);
        localStreamRef.current.getTracks().forEach(track => {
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
      };

      socket.on("new-viewer", ({ viewerId }: { viewerId: string }) => {
        sendOfferToViewer(viewerId);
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
      socket.on("poll-results", (data: { results: Record<string, number>; total: number }) => {
        setPoll(prev => prev ? { ...prev, ...data } : null);
      });
      socket.on("poll-ended", () => setPoll(null));
    } catch {
      setSetupError("Failed to access camera/microphone. Please allow permissions and try again.");
    }
  }, [sessionId, userId, userName, selectedCam, selectedMic]);

  const toggleMic = () => {
    const t = localStreamRef.current?.getAudioTracks()[0];
    if (t) { t.enabled = !t.enabled; setMicOn(t.enabled); }
  };

  const toggleCam = () => {
    const t = localStreamRef.current?.getVideoTracks()[0];
    if (t) { t.enabled = !t.enabled; setCamOn(t.enabled); }
  };

  const shareScreen = async () => {
    if (screenSharing) {
      try {
        const cam = await navigator.mediaDevices.getUserMedia({ video: selectedCam ? { deviceId: { exact: selectedCam } } : true });
        const camTrack = cam.getVideoTracks()[0];
        localStreamRef.current?.getVideoTracks().forEach(t => t.stop());
        peersRef.current.forEach(pc => {
          pc.getSenders().find(s => s.track?.kind === "video")?.replaceTrack(camTrack).catch(() => {});
        });
        if (localStreamRef.current && liveVideoRef.current) {
          const ns = new MediaStream([camTrack, ...localStreamRef.current.getAudioTracks()]);
          localStreamRef.current = ns;
          liveVideoRef.current.srcObject = ns;
        }
        setScreenSharing(false);
      } catch {}
    } else {
      try {
        const ds = await (navigator.mediaDevices as unknown as { getDisplayMedia(c: object): Promise<MediaStream> })
          .getDisplayMedia({ video: true, audio: false });
        const dt = ds.getVideoTracks()[0];
        peersRef.current.forEach(pc => {
          pc.getSenders().find(s => s.track?.kind === "video")?.replaceTrack(dt).catch(() => {});
        });
        if (liveVideoRef.current && localStreamRef.current) {
          liveVideoRef.current.srcObject = new MediaStream([dt, ...localStreamRef.current.getAudioTracks()]);
        }
        dt.onended = () => setScreenSharing(false);
        setScreenSharing(true);
      } catch {}
    }
  };

  const endSession = () => {
    socketRef.current?.emit("end-session");
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    peersRef.current.forEach(pc => pc.close());
    peersRef.current.clear();
    socketRef.current?.disconnect();
    navigate("/");
  };

  const sendMessage = () => {
    if (!msgText.trim()) return;
    socketRef.current?.emit("chat-message", { message: msgText.trim(), userName, isHost: true });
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

  // ── Setup screen ──
  if (phase === "setup") {
    return (
      <div className="fixed inset-0 bg-zinc-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-3xl">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Radio className="w-6 h-6 text-red-500" />
              <span className="text-2xl font-bold">Broadcast Studio</span>
            </div>
            <p className="text-zinc-400 text-sm">{sessionTitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="relative aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-700">
              <video ref={setupVideoRef} autoPlay playsInline muted
                className="w-full h-full object-cover" style={{ transform: "scaleX(-1)" }} />
              {setupError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 gap-3 p-4 text-center">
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
                <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wide">Microphone</label>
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

              <div className="bg-zinc-800/50 rounded-xl p-3 space-y-1 text-xs text-zinc-400 border border-zinc-700">
                <p className="font-medium text-zinc-300 mb-1">You are the broadcaster</p>
                <p>• Students will only watch — no student camera or mic</p>
                <p>• You can share your screen during the class</p>
                <p>• Chat and raise hand available for students</p>
              </div>

              <button onClick={goLive}
                className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl py-3.5 transition-colors">
                <Radio className="w-5 h-5" /> Go Live
              </button>

              <button onClick={() => navigate("/")}
                className="w-full text-zinc-500 hover:text-zinc-300 text-sm text-center py-2 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Live screen ──
  return (
    <div className="fixed inset-0 bg-zinc-950 text-white flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-1.5 bg-red-500 px-2.5 py-1 rounded-full text-xs font-bold shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE
        </div>
        <span className="font-semibold text-sm truncate flex-1">{sessionTitle}</span>
        <div className="flex items-center gap-3 ml-auto">
          {!isConnected && <span className="text-yellow-400 text-xs">Connecting…</span>}
          <div className="flex items-center gap-1.5 text-sm">
            <Users className="w-4 h-4 text-zinc-400" />
            <span className="font-semibold">{viewerCount}</span>
            <span className="text-zinc-500 text-xs">watching</span>
          </div>
          {raisedHands.length > 0 && (
            <button onClick={() => setShowHands(!showHands)}
              className="flex items-center gap-1 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2.5 py-1 rounded-full text-xs font-medium hover:bg-yellow-500/30">
              ✋ {raisedHands.length}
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
          {raisedHands.map(h => (
            <p key={h.userId} className="text-xs text-zinc-300 py-0.5 truncate">✋ {h.userName}</p>
          ))}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 relative bg-black flex items-center justify-center">
            <video ref={liveVideoRef} autoPlay playsInline muted
              className="w-full h-full object-cover" style={{ transform: screenSharing ? "none" : "scaleX(-1)" }} />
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
              <div className="mb-3 bg-zinc-800 border border-zinc-700 rounded-xl p-3 flex items-center justify-between gap-3">
                <p className="text-sm font-medium truncate">📊 {poll.question}</p>
                <button onClick={() => { socketRef.current?.emit("end-poll"); setPoll(null); }}
                  className="text-zinc-400 hover:text-white text-xs shrink-0">End poll</button>
              </div>
            )}
            <div className="flex items-center justify-center gap-3">
              <CtrlBtn active={micOn} activeClass="bg-zinc-700 hover:bg-zinc-600" inactiveClass="bg-red-500 hover:bg-red-600" onClick={toggleMic} title={micOn ? "Mute" : "Unmute"}>
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </CtrlBtn>
              <CtrlBtn active={camOn} activeClass="bg-zinc-700 hover:bg-zinc-600" inactiveClass="bg-red-500 hover:bg-red-600" onClick={toggleCam} title={camOn ? "Camera off" : "Camera on"}>
                {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </CtrlBtn>
              <CtrlBtn active={!screenSharing} activeClass="bg-zinc-700 hover:bg-zinc-600" inactiveClass="bg-blue-500 hover:bg-blue-600" onClick={shareScreen} title={screenSharing ? "Stop share" : "Share screen"}>
                {screenSharing ? <MonitorX className="w-5 h-5" /> : <MonitorUp className="w-5 h-5" />}
              </CtrlBtn>
              <button onClick={() => setShowPollModal(true)} title="Poll"
                className="w-12 h-12 rounded-full bg-zinc-700 hover:bg-zinc-600 flex items-center justify-center text-lg transition-all">📊</button>
              <button onClick={() => setChatOpen(!chatOpen)} title="Chat"
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${chatOpen ? "bg-violet-600 hover:bg-violet-500" : "bg-zinc-700 hover:bg-zinc-600"}`}>
                <MessageSquare className="w-5 h-5" />
              </button>
              <button onClick={endSession} title="End session"
                className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all">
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
              <div className="mx-3 mt-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-2.5 shrink-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-yellow-400 flex items-center gap-1"><Pin className="w-2.5 h-2.5" /> Pinned</span>
                  <button onClick={() => socketRef.current?.emit("unpin-message")} className="text-zinc-500 hover:text-white"><PinOff className="w-3 h-3" /></button>
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{pinnedMessage.message}</p>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.length === 0 && <p className="text-zinc-500 text-xs text-center py-6">No messages yet</p>}
              {messages.map(m => (
                <div key={m.id} className="group">
                  <div className="flex items-start gap-1.5">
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
                      <div className="hidden group-hover:flex flex-col gap-1 mt-4 shrink-0">
                        <button onClick={() => socketRef.current?.emit("pin-message", m)} title="Pin" className="text-zinc-500 hover:text-yellow-400"><Pin className="w-3 h-3" /></button>
                        <button onClick={() => socketRef.current?.emit("ban-user", { targetUserId: m.userId })} title="Remove" className="text-zinc-500 hover:text-red-400"><Ban className="w-3 h-3" /></button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t border-zinc-800 flex gap-2 shrink-0">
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
            <button onClick={launchPoll} className="w-full bg-violet-600 hover:bg-violet-500 text-white font-medium rounded-xl py-2.5 text-sm transition-colors">
              Launch Poll
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CtrlBtn({ children, onClick, title, active, activeClass, inactiveClass }: {
  children: React.ReactNode; onClick: () => void; title: string;
  active: boolean; activeClass: string; inactiveClass: string;
}) {
  return (
    <button onClick={onClick} title={title}
      className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${active ? activeClass : inactiveClass}`}>
      {children}
    </button>
  );
}

// ─── STUDENT VIEW ─────────────────────────────────────────────────────────────

function BroadcastVideo({ stream, fitMode, volumeGain = 1.0 }: { stream: MediaStream; fitMode: "contain" | "cover"; volumeGain?: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!ref.current || !stream) return;
    const video = ref.current;
    video.volume = 1;
    audioCtxRef.current?.close().catch(() => {});

    if (volumeGain <= 1.0 || stream.getAudioTracks().length === 0) {
      video.srcObject = stream;
      return;
    }

    try {
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      audioCtx.resume().catch(() => {});
      const source = audioCtx.createMediaStreamSource(stream);
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = volumeGain;
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(gainNode);
      gainNode.connect(dest);
      video.srcObject = new MediaStream([
        ...stream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);
    } catch {
      video.srcObject = stream;
    }

    return () => { audioCtxRef.current?.close().catch(() => {}); };
  }, [stream, volumeGain]);

  return <video ref={ref} autoPlay playsInline className={`w-full h-full bg-black transition-all ${fitMode === "cover" ? "object-cover" : "object-contain"}`} />;
}

function StudentView({ sessionId, userId, userName }: { sessionId: string; userId: string; userName: string }) {
  const [, navigate] = useLocation();
  const hideHeader = new URLSearchParams(window.location.search).get("hideHeader") === "1";
  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const broadcasterIdRef = useRef<string>("");

  const [broadcasterStream, setBroadcasterStream] = useState<MediaStream | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [msgText, setMsgText] = useState("");
  const [chatOpen, setChatOpen] = useState(true);
  const [handRaised, setHandRaised] = useState(false);
  const [poll, setPoll] = useState<PollState | null>(null);
  const [pinnedMessage, setPinnedMessage] = useState<ChatMsg | null>(null);
  const [connected, setConnected] = useState(false);
  const [broadcasterOnline, setBroadcasterOnline] = useState(false);
  const [sessionTitle, setSessionTitle] = useState("Live Class");
  const [kicked, setKicked] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [connectingTooLong, setConnectingTooLong] = useState(false);
  const [fitMode, setFitMode] = useState<"contain" | "cover">("contain");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(() => window.innerWidth > window.innerHeight);
  const [showVideoControls, setShowVideoControls] = useState(false);
  const [volumeGain, setVolumeGain] = useState(1.0);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const showOverlay = isFullscreen || isLandscape;

  const getRNWebView = () =>
    (window as unknown as { ReactNativeWebView?: { postMessage(s: string): void } }).ReactNativeWebView ?? null;

  const toggleFullscreen = () => {
    const rnwv = getRNWebView();
    if (rnwv) {
      // Running inside a React Native WebView — rotate the native screen
      if (!isFullscreen) {
        rnwv.postMessage(JSON.stringify({ type: "orientation", lock: "landscape" }));
        setIsFullscreen(true);
      } else {
        rnwv.postMessage(JSON.stringify({ type: "orientation", lock: "portrait" }));
        setIsFullscreen(false);
      }
      return;
    }
    // Regular browser — fullscreen the whole document so all UI rotates together
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!getRNWebView()) setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const update = () => setIsLandscape(window.innerWidth > window.innerHeight);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  useEffect(() => {
    fetch(`/api/live-sessions/${sessionId}`)
      .then(r => r.json())
      .then((d: { title?: string }) => { if (d.title) setSessionTitle(d.title); })
      .catch(() => {});
    fetch("/api/settings")
      .then(r => r.ok ? r.json() : null)
      .then((d: { liveStreamVolumeGain?: number } | null) => { if (d?.liveStreamVolumeGain) setVolumeGain(d.liveStreamVolumeGain); })
      .catch(() => {});
  }, [sessionId]);

  const handleSignal = useCallback((signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }, from: string) => {
    broadcasterIdRef.current = from;
    if (signal.type === "offer" && signal.sdp) {
      const existing = peerRef.current;
      if (existing && existing.signalingState !== "closed") existing.close();
      const pc = new RTCPeerConnection(ICE_CONFIG);
      peerRef.current = pc;
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socketRef.current?.emit("signal", { to: from, signal: { type: "candidate", candidate: e.candidate.toJSON() } });
        }
      };
      pc.ontrack = (e) => {
        if (e.streams[0]) { setBroadcasterStream(e.streams[0]); setStreamError(null); }
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          setStreamError("Connection failed. Retrying when broadcaster reconnects…");
          peerRef.current = null;
          setBroadcasterStream(null);
        } else if (pc.connectionState === "disconnected") {
          setBroadcasterStream(null);
        }
      };
      pc.setRemoteDescription(new RTCSessionDescription(signal.sdp))
        .then(() => pc.createAnswer())
        .then(answer => pc.setLocalDescription(answer))
        .then(() => {
          socketRef.current?.emit("signal", { to: from, signal: { type: "answer", sdp: pc.localDescription } });
        })
        .catch(err => {
          console.warn("WebRTC offer error:", err);
          setStreamError("Failed to connect to stream.");
        });
    } else if (signal.type === "candidate" && signal.candidate) {
      const pc = peerRef.current;
      if (pc && pc.signalingState !== "closed") {
        pc.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    const socket = io(window.location.origin, { path: SOCKET_PATH, transports: ["websocket", "polling"] });
    socketRef.current = socket;
    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join-room", { sessionId, userId, userName, role: "viewer" });
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("broadcaster-ready", () => setBroadcasterOnline(true));
    socket.on("signal", ({ from, signal }: { from: string; signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit } }) => handleSignal(signal, from));
    socket.on("chat-message", (msg: ChatMsg) => {
      setMessages(prev => [...prev, msg]);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    });
    socket.on("message-pinned", (msg: ChatMsg) => setPinnedMessage(msg));
    socket.on("message-unpinned", () => setPinnedMessage(null));
    socket.on("poll", (d: { question: string; options: string[] }) => setPoll({ question: d.question, options: d.options }));
    socket.on("poll-results", (d: { results: Record<string, number>; total: number }) => {
      setPoll(prev => prev ? { ...prev, results: d.results, total: d.total } : null);
    });
    socket.on("poll-ended", () => {
      setPoll(prev => prev ? { ...prev, ended: true } : null);
      setTimeout(() => setPoll(null), 4000);
    });
    socket.on("kicked", () => setKicked(true));
    socket.on("session-ended", () => { setBroadcasterStream(null); setBroadcasterOnline(false); setSessionEnded(true); });
    return () => { peerRef.current?.close(); socket.disconnect(); };
  }, [sessionId, userId, userName, handleSignal]);

  const requestOffer = useCallback(() => {
    setConnectingTooLong(false);
    socketRef.current?.emit("request-offer");
  }, []);

  useEffect(() => {
    if (!broadcasterOnline || broadcasterStream) {
      setConnectingTooLong(false);
      return;
    }
    const t = setTimeout(() => setConnectingTooLong(true), 12000);
    return () => clearTimeout(t);
  }, [broadcasterOnline, broadcasterStream]);

  const sendMessage = () => {
    if (!msgText.trim()) return;
    socketRef.current?.emit("chat-message", { message: msgText.trim(), userName, isHost: false });
    setMsgText("");
  };

  const toggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    socketRef.current?.emit("raise-hand", { raised: next });
  };

  const votePoll = (option: string) => {
    if (poll?.voted) return;
    setPoll(prev => prev ? { ...prev, voted: option } : null);
    socketRef.current?.emit("poll-vote", { option });
  };

  const goHome = () => {
    const rnwv = getRNWebView();
    if (rnwv) {
      rnwv.postMessage(JSON.stringify({ type: "navigate", route: "home" }));
    } else {
      navigate("/");
    }
  };

  if (kicked) {
    return (
      <div className="fixed inset-0 bg-zinc-950 text-white flex flex-col items-center justify-center gap-4 p-4 text-center">
        <div className="text-5xl">🚫</div>
        <h2 className="text-xl font-bold">You were removed from the class</h2>
        <p className="text-zinc-400 text-sm">The educator removed you from this session.</p>
        <button onClick={goHome} className="bg-zinc-700 hover:bg-zinc-600 px-6 py-2.5 rounded-xl font-medium">Go Home</button>
      </div>
    );
  }

  if (sessionEnded) {
    return (
      <div className="fixed inset-0 bg-zinc-950 text-white flex flex-col items-center justify-center gap-4 p-4 text-center">
        <Radio className="w-12 h-12 text-zinc-600" />
        <h2 className="text-xl font-bold">Class has ended</h2>
        <p className="text-zinc-400 text-sm">The educator ended this live session.</p>
        <button onClick={goHome} className="bg-zinc-700 hover:bg-zinc-600 px-6 py-2.5 rounded-xl font-medium">Go Home</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-zinc-950 text-white flex flex-col overflow-hidden">
      {!hideHeader && !showOverlay && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 shrink-0">
          <button onClick={() => navigate("/")} className="text-zinc-400 hover:text-white"><ArrowLeft className="w-5 h-5" /></button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="flex items-center gap-1.5 bg-red-500 px-2 py-0.5 rounded-full text-xs font-bold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE
            </div>
            <span className="font-semibold text-sm truncate">{sessionTitle}</span>
          </div>
          {!connected && <span className="text-yellow-400 text-xs ml-auto shrink-0">Connecting…</span>}
        </div>
      )}

      <div className={`flex flex-1 overflow-hidden ${showOverlay ? "relative" : ""}`}>
        <div className="flex-1 flex flex-col overflow-hidden">
          <div
            ref={videoContainerRef}
            className="min-h-0 flex-1 relative bg-black flex items-center justify-center overflow-hidden"
            onMouseEnter={() => setShowVideoControls(true)}
            onMouseLeave={() => setShowVideoControls(false)}
            onTouchStart={() => setShowVideoControls(v => !v)}
          >
            {broadcasterStream ? (
              <BroadcastVideo stream={broadcasterStream} fitMode={fitMode} volumeGain={volumeGain} />
            ) : (
              <div className="flex flex-col items-center gap-4 text-zinc-500 p-6 text-center">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center ${streamError ? "bg-red-900/40" : "bg-zinc-800"}`}>
                  <Radio className={`w-8 h-8 ${streamError ? "text-red-400" : "text-zinc-600"}`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-400">
                    {streamError
                      ? streamError
                      : connected
                        ? broadcasterOnline
                          ? "Connecting to the stream…"
                          : "Waiting for the educator to start…"
                        : "Connecting to class…"}
                  </p>
                  {streamError && (
                    <p className="text-xs text-zinc-500 mt-1">The connection will retry automatically when a new signal arrives.</p>
                  )}
                  {!broadcasterOnline && connected && !streamError && (
                    <p className="text-xs text-zinc-600 mt-1">The stream will begin automatically when the educator goes live</p>
                  )}
                  {connectingTooLong && broadcasterOnline && !streamError && (
                    <div className="mt-3 flex flex-col items-center gap-2">
                      <p className="text-xs text-zinc-500">Taking too long? Try reconnecting.</p>
                      <button
                        onClick={requestOffer}
                        className="px-4 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        Reconnect to Stream
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Video overlay controls — always visible on mobile, hover-reveal on desktop */}
            {broadcasterStream && (
              <div className={`absolute right-3 z-30 flex items-center gap-1.5 transition-opacity duration-200 ${showOverlay ? "bottom-16" : "bottom-3"} ${showVideoControls || showOverlay ? "opacity-100" : "md:opacity-0 md:pointer-events-none"}`}>
                <button
                  onClick={() => setFitMode(m => m === "contain" ? "cover" : "contain")}
                  title={fitMode === "contain" ? "Fill screen" : "Fit screen"}
                  className="flex items-center gap-1 bg-black/60 hover:bg-black/80 text-white text-xs font-medium px-2 py-1.5 rounded-lg backdrop-blur-sm transition-colors"
                >
                  {fitMode === "contain"
                    ? <><Scan className="w-3.5 h-3.5" /><span className="hidden md:inline ml-1">Fill</span></>
                    : <><ScanLine className="w-3.5 h-3.5" /><span className="hidden md:inline ml-1">Fit</span></>}
                </button>
                {!showOverlay && (
                  <button
                    onClick={toggleFullscreen}
                    title="Fullscreen"
                    className="flex items-center gap-1 bg-black/60 hover:bg-black/80 text-white text-xs font-medium px-2 py-1.5 rounded-lg backdrop-blur-sm transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" /><span className="hidden md:inline ml-1">Fullscreen</span>
                  </button>
                )}
              </div>
            )}

            {poll && !poll.ended && (
              <div className="absolute top-4 left-4 right-4 max-w-sm bg-zinc-900/95 border border-zinc-700 rounded-2xl p-4 backdrop-blur-sm">
                <p className="font-semibold text-sm mb-3">📊 {poll.question}</p>
                <div className="space-y-2">
                  {poll.options.map(opt => {
                    const votes = poll.results?.[opt] ?? 0;
                    const total = poll.total ?? 1;
                    const pct = poll.voted && total > 0 ? Math.round((votes / total) * 100) : null;
                    return (
                      <button key={opt} onClick={() => votePoll(opt)} disabled={!!poll.voted}
                        className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${poll.voted === opt ? "bg-violet-600 text-white" : "bg-zinc-700 hover:bg-zinc-600"} ${poll.voted && poll.voted !== opt ? "opacity-60" : ""}`}>
                        <div className="flex justify-between items-center">
                          <span>{opt}</span>
                          {pct !== null && <span className="text-xs font-semibold">{pct}%</span>}
                        </div>
                        {pct !== null && (
                          <div className="h-1 bg-zinc-600 rounded-full mt-1.5">
                            <div className="h-1 bg-violet-400 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {poll.voted && <p className="text-xs text-zinc-400 mt-2 text-center">Vote submitted!</p>}
              </div>
            )}
          </div>

          {!showOverlay && (
            <div className="bg-zinc-900 border-t border-zinc-800 px-4 pt-3 flex items-center justify-center gap-3 shrink-0" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
              <button onClick={toggleHand}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-medium text-sm transition-all ${handRaised ? "bg-yellow-500 hover:bg-yellow-600 text-white" : "bg-zinc-700 hover:bg-zinc-600 text-zinc-200"}`}>
                <Hand className="w-4 h-4" /> {handRaised ? "Lower hand" : "Raise hand"}
              </button>
              <button onClick={() => setChatOpen(!chatOpen)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-medium text-sm transition-all relative ${chatOpen ? "bg-violet-600 hover:bg-violet-500" : "bg-zinc-700 hover:bg-zinc-600"}`}>
                <MessageSquare className="w-4 h-4" /> Chat
                {!chatOpen && messages.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center">
                    {messages.length > 9 ? "9+" : messages.length}
                  </span>
                )}
              </button>
              <button onClick={goHome}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-zinc-700 hover:bg-zinc-600 text-zinc-200 font-medium text-sm">
                <X className="w-4 h-4" /> Leave
              </button>
            </div>
          )}
        </div>

        {/* Fullscreen/landscape overlay: controls bar at bottom + chat panel on right */}
        {showOverlay && (
          <div className="absolute bottom-0 left-0 right-0 z-20 flex items-end">
            <div className="flex-1 bg-gradient-to-t from-black/80 to-transparent px-4 pt-3 flex items-center justify-center gap-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
              <button onClick={toggleHand}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-medium text-sm transition-all ${handRaised ? "bg-yellow-500 hover:bg-yellow-600 text-white" : "bg-black/60 hover:bg-black/80 text-zinc-200"}`}>
                <Hand className="w-4 h-4" /> {handRaised ? "Lower hand" : "Raise hand"}
              </button>
              <button onClick={() => setChatOpen(!chatOpen)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-medium text-sm transition-all relative ${chatOpen ? "bg-violet-600 hover:bg-violet-500" : "bg-black/60 hover:bg-black/80 text-zinc-200"}`}>
                <MessageSquare className="w-4 h-4" /> Chat
                {!chatOpen && messages.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center">
                    {messages.length > 9 ? "9+" : messages.length}
                  </span>
                )}
              </button>
              <button onClick={toggleFullscreen}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/60 hover:bg-black/80 text-zinc-200 font-medium text-sm">
                <Minimize2 className="w-4 h-4" /> Exit
              </button>
              <button onClick={goHome}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-red-700/80 hover:bg-red-600 text-white font-medium text-sm">
                <X className="w-4 h-4" /> Leave
              </button>
            </div>
          </div>
        )}

        {chatOpen && !showOverlay && (
          <div className="w-72 bg-zinc-900 border-l border-zinc-800 flex flex-col shrink-0">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 shrink-0">
              <span className="font-semibold text-sm flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Live Chat</span>
              <button onClick={() => setChatOpen(false)} className="text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            {pinnedMessage && (
              <div className="mx-3 mt-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-2.5 shrink-0">
                <div className="flex items-center gap-1 mb-1">
                  <Pin className="w-2.5 h-2.5 text-yellow-400" />
                  <span className="text-[10px] font-semibold text-yellow-400">Pinned by educator</span>
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{pinnedMessage.message}</p>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.length === 0 && <p className="text-zinc-500 text-xs text-center py-6">No messages yet. Be the first!</p>}
              {messages.map((m, i) => (
                <div key={m.id ?? i} className={`flex flex-col ${m.userId === userId ? "items-end" : "items-start"}`}>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {m.isHost && <span className="text-[10px] bg-violet-600/30 text-violet-300 px-1.5 rounded">Educator</span>}
                    <span className="text-[10px] text-zinc-400">{m.isHost ? m.userName : m.userId === userId ? "You" : m.userName}</span>
                  </div>
                  <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${m.isHost ? "bg-violet-600/30 border border-violet-500/30 text-violet-100" : m.userId === userId ? "bg-zinc-600 text-white" : "bg-zinc-700 text-zinc-100"}`}>
                    {m.message}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t border-zinc-800 flex gap-2 shrink-0">
              <input className="flex-1 bg-zinc-800 text-white text-xs rounded-xl px-3 py-2 placeholder:text-zinc-500 focus:outline-none border border-zinc-700 focus:border-violet-500"
                placeholder="Ask a question…" value={msgText}
                onChange={e => setMsgText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()} />
              <button onClick={sendMessage} className="w-8 h-8 rounded-xl bg-violet-600 hover:bg-violet-500 flex items-center justify-center shrink-0">
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Landscape/fullscreen chat overlay — slides in from the right */}
        {chatOpen && showOverlay && (
          <div className="absolute top-0 right-0 bottom-16 z-30 w-64 bg-zinc-900/95 border-l border-zinc-700 flex flex-col">
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-800 shrink-0">
              <span className="font-semibold text-xs flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> Live Chat</span>
              <button onClick={() => setChatOpen(false)} className="text-zinc-400 hover:text-white"><X className="w-3.5 h-3.5" /></button>
            </div>
            {pinnedMessage && (
              <div className="mx-2 mt-2 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-2 shrink-0">
                <div className="flex items-center gap-1 mb-1">
                  <Pin className="w-2.5 h-2.5 text-yellow-400" />
                  <span className="text-[10px] font-semibold text-yellow-400">Pinned</span>
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{pinnedMessage.message}</p>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {messages.length === 0 && <p className="text-zinc-500 text-[11px] text-center py-6">No messages yet. Be the first!</p>}
              {messages.map((m, i) => (
                <div key={m.id ?? i} className={`flex flex-col ${m.userId === userId ? "items-end" : "items-start"}`}>
                  <span className="text-[10px] text-zinc-400 mb-0.5">{m.isHost ? m.userName : m.userId === userId ? "You" : m.userName}</span>
                  <div className={`max-w-[90%] px-2.5 py-1.5 rounded-2xl text-[11px] leading-relaxed ${m.isHost ? "bg-violet-600/30 border border-violet-500/30 text-violet-100" : m.userId === userId ? "bg-zinc-600 text-white" : "bg-zinc-700 text-zinc-100"}`}>
                    {m.message}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-2 border-t border-zinc-800 flex gap-1.5 shrink-0">
              <input className="flex-1 bg-zinc-800 text-white text-[11px] rounded-xl px-2.5 py-1.5 placeholder:text-zinc-500 focus:outline-none border border-zinc-700 focus:border-violet-500"
                placeholder="Ask a question…" value={msgText}
                onChange={e => setMsgText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()} />
              <button onClick={sendMessage} className="w-7 h-7 rounded-xl bg-violet-600 hover:bg-violet-500 flex items-center justify-center shrink-0">
                <Send className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
