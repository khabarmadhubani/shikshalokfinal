import { useEffect, useState, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { Play, Clock, Video, ChevronLeft, Gauge, Lock, LogIn } from "lucide-react";
import { getStudentUser } from "@/lib/session";

const API = window.location.origin;

interface Recording {
  id: string;
  liveSessionId: string;
  educatorName: string;
  title: string;
  duration: number;
  viewCount: number;
  mimeType: string;
  createdAt: string;
}

function formatDuration(secs: number): string {
  if (!secs) return "—";
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  catch { return ""; }
}

interface PlayerProps {
  recording: Recording;
  onClose: () => void;
}

function VideoPlayer({ recording, onClose }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [speed, setSpeed] = useState(1);
  const speeds = [0.5, 1, 1.25, 1.5, 2];
  const streamUrl = `${API}/api/recordings/${recording.id}/stream`;

  const setPlaybackSpeed = (s: number) => {
    setSpeed(s);
    if (videoRef.current) videoRef.current.playbackRate = s;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-sm text-white truncate">{recording.title || "Recorded Session"}</h2>
          <p className="text-xs text-zinc-400">{recording.educatorName} · {formatDate(recording.createdAt)}</p>
        </div>
        <div className="flex items-center gap-1 bg-zinc-800 rounded-lg px-1 py-0.5">
          <Gauge className="w-3.5 h-3.5 text-zinc-400" />
          {speeds.map(s => (
            <button
              key={s}
              onClick={() => setPlaybackSpeed(s)}
              className={`text-xs px-2 py-1 rounded transition-colors ${speed === s ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"}`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center bg-black">
        <video
          ref={videoRef}
          src={streamUrl}
          controls
          autoPlay
          className="max-w-full max-h-full w-full"
          style={{ maxHeight: "calc(100vh - 56px)" }}
        />
      </div>
    </div>
  );
}

export default function Recordings() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Recording | null>(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [, navigate] = useLocation();
  const search = useSearch();
  const isLoggedIn = !!getStudentUser();

  useEffect(() => {
    fetch(`${API}/api/recordings`)
      .then(r => r.json())
      .then((data: Recording[]) => {
        const list = Array.isArray(data) ? data : [];
        setRecordings(list);
        const params = new URLSearchParams(search);
        const id = params.get("id");
        if (id) {
          const match = list.find(r => r.id === id);
          if (match) setSelected(match);
        }
      })
      .catch(() => setRecordings([]))
      .finally(() => setLoading(false));
  }, []);

  if (selected) {
    if (!isLoggedIn) {
      return (
        <div className="fixed inset-0 z-50 bg-zinc-950 flex items-center justify-center px-4">
          <div className="w-full max-w-sm text-center">
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
              <Lock className="h-10 w-10 text-white/60" />
            </div>
            <h2 className="text-white text-lg font-bold mb-2">Login Required</h2>
            <p className="text-zinc-400 text-sm mb-6">Please log in to watch this recorded lecture.</p>
            <button
              onClick={() => {
                sessionStorage.setItem("auth_redirect", `/recordings?id=${selected.id}`);
                navigate("/auth");
              }}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-semibold py-3 rounded-xl hover:bg-primary/90 transition-colors mb-3"
            >
              <LogIn className="h-4 w-4" /> Log In to Watch
            </button>
            <button
              onClick={() => setSelected(null)}
              className="w-full text-sm text-zinc-500 py-2 hover:text-zinc-300 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      );
    }
    return <VideoPlayer recording={selected} onClose={() => setSelected(null)} />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">Recorded Lectures</h1>
            <p className="text-muted-foreground text-sm">Watch past live sessions anytime</p>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && recordings.length === 0 && (
          <div className="text-center py-20">
            <Video className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">No recordings yet</h2>
            <p className="text-muted-foreground text-sm">Recorded live sessions will appear here.</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {recordings.map(rec => (
            <button
              key={rec.id}
              onClick={() => isLoggedIn ? setSelected(rec) : setShowLoginPrompt(true)}
              className="group text-left bg-card border border-border rounded-2xl overflow-hidden hover:border-violet-500/50 hover:shadow-lg hover:shadow-violet-500/10 transition-all"
            >
              <div className="aspect-video bg-zinc-900 flex items-center justify-center relative">
                <Video className="w-10 h-10 text-zinc-600 group-hover:text-violet-400 transition-colors" />
                {isLoggedIn ? (
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                    <div className="w-14 h-14 rounded-full bg-violet-600 flex items-center justify-center">
                      <Play className="w-6 h-6 text-white ml-1" />
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
                    <div className="w-12 h-12 rounded-full bg-black/60 border border-white/20 flex items-center justify-center">
                      <Lock className="w-5 h-5 text-white" />
                    </div>
                  </div>
                )}
                {rec.duration > 0 && (
                  <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDuration(rec.duration)}
                  </div>
                )}
                <div className="absolute top-2 left-2 bg-violet-600 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                  🎥 Recorded
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-sm line-clamp-2 mb-1">{rec.title || "Live Class Recording"}</h3>
                <p className="text-xs text-muted-foreground">{rec.educatorName}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{formatDate(rec.createdAt)}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Login Required Modal */}
      {showLoginPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          onClick={() => setShowLoginPrompt(false)}
        >
          <div
            className="bg-card border border-border rounded-2xl p-6 max-w-xs w-full text-center shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-2">Login First</h3>
            <p className="text-sm text-muted-foreground mb-5">
              Please log in to your student account to watch recorded lectures.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  sessionStorage.setItem("auth_redirect", "/recordings");
                  navigate("/auth");
                }}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
              >
                <LogIn className="h-4 w-4" /> Log In
              </button>
              <button
                onClick={() => setShowLoginPrompt(false)}
                className="w-full text-sm text-muted-foreground py-2 hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
