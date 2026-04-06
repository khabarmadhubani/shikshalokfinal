import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import {
  Radio, Plus, Pencil, Trash2, Play, Square, Upload, Loader2,
  Calendar, Users, MessageSquare, Eye, Clock, Search, Send,
  EyeOff, ChevronLeft, StopCircle, Link as LinkIcon, MonitorPlay,
} from "lucide-react";
import { API_BASE } from "@/context/AuthContext";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";

interface LiveSession {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  educatorId: number;
  educatorName: string;
  subject: string;
  scheduledAt: string | null;
  status: "scheduled" | "live" | "ended";
  chatEnabled: boolean;
  isPaid: boolean;
  price: number;
  viewerCount: number;
  streamUrl: string;
  createdAt: string;
  endedAt: string | null;
}

const SUBJECTS = ["", "Mathematics", "Physics", "Chemistry", "Biology", "English", "Computer Science", "History", "Geography", "Economics"];

const STATUS_COLORS: Record<string, string> = {
  live: "bg-red-500/15 text-red-400 border border-red-500/30",
  scheduled: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  ended: "bg-muted text-muted-foreground border border-border",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[status] ?? STATUS_COLORS.ended}`}>
      {status === "live" && <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />}
      {status === "live" ? "LIVE" : status === "scheduled" ? "Scheduled" : "Ended"}
    </span>
  );
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function BroadcastView({
  session,
  onEnd,
  onBack,
}: {
  session: LiveSession;
  onEnd: () => void;
  onBack: () => void;
}) {
  const { user } = useAuth();
  const [chat, setChat] = useState<{ id: string; userName: string; message: string; isHost: boolean; createdAt: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => {
      fetch(`${API_BASE}/api/live-sessions/${session.id}/chat`)
        .then(r => r.json())
        .then(d => setChat(Array.isArray(d) ? d : []))
        .catch(() => null);
    };
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [session.id]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    setSending(true);
    await fetch(`${API_BASE}/api/live-sessions/${session.id}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userName: `${user?.name ?? "Host"} (Host)`, message: msg.trim(), isHost: true, userId: user?.id ?? "" }),
    });
    setMsg("");
    setSending(false);
    const d = await fetch(`${API_BASE}/api/live-sessions/${session.id}/chat`).then(r => r.json());
    setChat(Array.isArray(d) ? d : []);
  };

  const handleEnd = async () => {
    if (!confirm("End this live session? Students will no longer be able to join.")) return;
    setEnding(true);
    await fetch(`${API_BASE}/api/live-sessions/${session.id}/end`, { method: "PATCH" });
    onEnd();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 text-red-400 text-sm font-semibold border border-red-500/20">
          <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
          YOU ARE LIVE
        </span>
        <h1 className="text-lg font-bold text-foreground flex-1">{session.title}</h1>
        <button
          onClick={handleEnd}
          disabled={ending}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {ending ? <Loader2 className="w-4 h-4 animate-spin" /> : <StopCircle className="w-4 h-4" />}
          End Live
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          {session.streamUrl ? (
            <div className="bg-card border border-card-border rounded-2xl p-5 space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5" /> Stream Link
              </p>
              <a href={session.streamUrl} target="_blank" rel="noopener noreferrer"
                className="text-sm text-primary hover:underline break-all">{session.streamUrl}</a>
              <p className="text-xs text-muted-foreground">Share this link so students can join your broadcast.</p>
            </div>
          ) : (
            <div className="bg-card border border-card-border rounded-2xl p-5">
              <div className="aspect-video bg-black/80 rounded-xl flex items-center justify-center">
                <div className="text-center text-white space-y-2">
                  <Radio className="w-10 h-10 mx-auto opacity-50" />
                  <p className="text-sm font-medium opacity-70">No stream URL configured</p>
                  <p className="text-xs opacity-50">Edit the session to add a stream link</p>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 bg-card border border-card-border rounded-2xl p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{session.viewerCount ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Live Viewers</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{chat.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Chat Messages</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-2xl flex flex-col overflow-hidden" style={{ height: 420 }}>
          <div className="px-4 py-3 border-b border-card-border flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">Live Chat</p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {chat.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">No messages yet</p>}
            {chat.map(m => (
              <div key={m.id} className={`text-xs ${m.isHost ? "text-primary" : "text-foreground"}`}>
                <span className="font-semibold">{m.userName}: </span>
                <span className="text-muted-foreground">{m.message}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={sendMsg} className="p-2 border-t border-card-border flex gap-2">
            <input
              className="flex-1 bg-background border border-input rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              value={msg} onChange={e => setMsg(e.target.value)} placeholder="Send a message..."
            />
            <button type="submit" disabled={sending || !msg.trim()} className="p-1.5 rounded-lg bg-primary text-primary-foreground disabled:opacity-50">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LiveSessions() {
  const { features } = useFeatures();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "live" | "scheduled" | "ended">("all");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<LiveSession | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", thumbnail: "", subject: "",
    scheduledAt: null as string | null, streamUrl: "", chatEnabled: true,
    isPaid: false, price: 0,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [goingLive, setGoingLive] = useState<string | null>(null);
  const [broadcastSession, setBroadcastSession] = useState<LiveSession | null>(null);
  const [chatSession, setChatSession] = useState<LiveSession | null>(null);
  const [chatMessages, setChatMessages] = useState<{ id: string; userName: string; message: string; isHost: boolean; createdAt: string }[]>([]);
  const [chatMsg, setChatMsg] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const chatPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const load = () => {
    const params = user?.educatorId ? `?educatorId=${user.educatorId}&status=live,scheduled,ended` : "?status=live,scheduled,ended";
    fetch(`${API_BASE}/api/live-sessions${params}`)
      .then(r => r.json())
      .then(data => { setSessions(Array.isArray(data) ? data : (data.sessions ?? [])); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user?.educatorId]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", description: "", thumbnail: "", subject: "", scheduledAt: null, streamUrl: "", chatEnabled: true, isPaid: false, price: 0 });
    setShowModal(true);
  };

  const openEdit = (s: LiveSession) => {
    setEditing(s);
    setForm({ title: s.title, description: s.description, thumbnail: s.thumbnail, subject: s.subject, scheduledAt: s.scheduledAt, streamUrl: s.streamUrl ?? "", chatEnabled: s.chatEnabled, isPaid: s.isPaid ?? false, price: s.price ?? 0 });
    setShowModal(true);
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json() as { url: string };
        setForm(f => ({ ...f, thumbnail: data.url }));
      }
    } catch { /* ignore */ }
    finally { setUploading(false); if (imgInputRef.current) imgInputRef.current.value = ""; }
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        educatorId: user?.educatorId ? Number(user.educatorId) : 0,
        educatorName: `${user?.name ?? ""} ${user?.lastName ?? ""}`.trim(),
      };
      if (editing) {
        await fetch(`${API_BASE}/api/live-sessions/${editing.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
      } else {
        await fetch(`${API_BASE}/api/live-sessions`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
      }
      setShowModal(false);
      load();
    } finally { setSaving(false); }
  };

  const handleGoLive = async (session: LiveSession) => {
    setGoingLive(session.id);
    await fetch(`${API_BASE}/api/live-sessions/${session.id}/go-live`, { method: "PATCH" });
    setGoingLive(null);
    setBroadcastSession({ ...session, status: "live" });
    load();
  };

  const handleEnd = async (id: string) => {
    await fetch(`${API_BASE}/api/live-sessions/${id}/end`, { method: "PATCH" });
    setBroadcastSession(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this session? This cannot be undone.")) return;
    setDeleting(id);
    await fetch(`${API_BASE}/api/live-sessions/${id}`, { method: "DELETE" });
    setDeleting(null);
    load();
  };

  const openChat = async (session: LiveSession) => {
    setChatSession(session);
    const res = await fetch(`${API_BASE}/api/live-sessions/${session.id}/chat`);
    const msgs = await res.json() as typeof chatMessages;
    setChatMessages(Array.isArray(msgs) ? msgs : []);
    if (chatPollRef.current) clearInterval(chatPollRef.current);
    chatPollRef.current = setInterval(async () => {
      const r = await fetch(`${API_BASE}/api/live-sessions/${session.id}/chat`);
      const m = await r.json() as typeof chatMessages;
      setChatMessages(Array.isArray(m) ? m : []);
    }, 3000);
  };

  const closeChat = () => {
    setChatSession(null);
    setChatMessages([]);
    setChatMsg("");
    if (chatPollRef.current) clearInterval(chatPollRef.current);
  };

  const sendChat = async () => {
    if (!chatMsg.trim() || !chatSession) return;
    setSendingChat(true);
    try {
      const res = await fetch(`${API_BASE}/api/live-sessions/${chatSession.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: `${user?.name ?? "Educator"} (Host)`, message: chatMsg.trim(), isHost: true, userId: user?.id ?? "" }),
      });
      const msg = await res.json() as { id: string; userName: string; message: string; isHost: boolean; createdAt: string };
      setChatMessages(prev => [...prev, msg]);
      setChatMsg("");
    } finally { setSendingChat(false); }
  };

  if (!features.canAccessLiveSessions) {
    return (
      <div className="p-6 max-w-3xl mx-auto flex flex-col items-center justify-center py-24 text-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
          <EyeOff className="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Live Sessions Disabled</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Access to Live Sessions has been disabled by your administrator.
          </p>
        </div>
      </div>
    );
  }

  if (broadcastSession) {
    return (
      <BroadcastView
        session={broadcastSession}
        onEnd={() => { handleEnd(broadcastSession.id); }}
        onBack={() => setBroadcastSession(null)}
      />
    );
  }

  const filtered = sessions.filter(s => {
    const matchStatus = filterStatus === "all" || s.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q || s.title.toLowerCase().includes(q) || s.subject.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="p-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Radio className="w-5 h-5 text-red-500" />
            Live Sessions
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create and manage live classes for your students</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Live Session
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "Live Now", count: sessions.filter(s => s.status === "live").length, color: "text-red-400" },
          { label: "Scheduled", count: sessions.filter(s => s.status === "scheduled").length, color: "text-blue-400" },
          { label: "Ended", count: sessions.filter(s => s.status === "ended").length, color: "text-muted-foreground" },
        ].map(stat => (
          <div key={stat.label} className="bg-card border border-card-border rounded-xl px-4 py-3 flex items-center gap-3">
            <span className={`text-2xl font-black ${stat.color}`}>{stat.count}</span>
            <span className="text-sm text-muted-foreground">{stat.label}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Search sessions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5">
          {(["all", "live", "scheduled", "ended"] as const).map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${filterStatus === st ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
            >
              {st === "live" ? "🔴 Live" : st === "all" ? "All" : st === "scheduled" ? "Scheduled" : "Ended"}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-28 bg-card border border-card-border rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-card border border-card-border rounded-xl">
          <Radio className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">No sessions found</p>
          <p className="text-sm text-muted-foreground mt-1">
            {sessions.length === 0 ? 'Click "New Live Session" to schedule your first class.' : "Try a different filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(s => (
            <div key={s.id} className={`bg-card border rounded-xl overflow-hidden flex gap-0 transition-all ${s.status === "live" ? "border-red-500/30 shadow-lg shadow-red-500/5" : "border-card-border"}`}>
              {/* Thumbnail */}
              <div className="w-36 flex-shrink-0 relative">
                {s.thumbnail ? (
                  <img src={s.thumbnail} alt={s.title} className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full min-h-[100px] flex items-center justify-center ${s.status === "live" ? "bg-red-500/10" : "bg-muted"}`}>
                    <Radio className={`w-8 h-8 ${s.status === "live" ? "text-red-400" : "text-muted-foreground/40"}`} />
                  </div>
                )}
                {s.status === "live" && (
                  <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />LIVE
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="flex-1 p-4 min-w-0">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={s.status} />
                      {s.subject && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{s.subject}</span>}
                      {s.isPaid
                        ? <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">₹{s.price}</span>
                        : <span className="text-xs font-medium text-green-500 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">Free</span>
                      }
                    </div>
                    <h3 className="font-semibold text-foreground mt-1.5 text-sm leading-snug">{s.title}</h3>
                    {s.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{s.description}</p>}
                    <div className="flex items-center gap-4 mt-2 flex-wrap">
                      {s.scheduledAt && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />{fmtDate(s.scheduledAt)}
                        </span>
                      )}
                      {s.status === "ended" && s.endedAt && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />Ended {fmtDate(s.endedAt)}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Eye className="w-3 h-3" />{s.viewerCount} viewers
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MessageSquare className="w-3 h-3" />{s.chatEnabled ? "Chat on" : "Chat off"}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
                    <button onClick={() => openChat(s)}
                      className="p-2 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground transition-colors" title="View chat">
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    {s.status === "scheduled" && (
                      <button
                        onClick={() => handleGoLive(s)}
                        disabled={goingLive === s.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white text-xs font-semibold rounded-lg hover:bg-red-600 transition-colors disabled:opacity-60"
                      >
                        {goingLive === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                        Go Live
                      </button>
                    )}
                    {s.status === "live" && (
                      <>
                        <button
                          onClick={() => navigate(`/live/${s.id}`)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white text-xs font-semibold rounded-lg hover:bg-violet-700 transition-colors"
                          title="Open broadcast room"
                        >
                          <MonitorPlay className="w-3.5 h-3.5" />View Room
                        </button>
                        <button
                          onClick={() => setBroadcastSession(s)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                        >
                          <Radio className="w-3.5 h-3.5" />Go to Studio
                        </button>
                        <button
                          onClick={() => handleEnd(s.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-muted text-foreground text-xs font-semibold rounded-lg hover:bg-muted/80 transition-colors border border-border"
                        >
                          <Square className="w-3.5 h-3.5 fill-foreground" />End
                        </button>
                      </>
                    )}
                    {s.status !== "ended" && (
                      <button onClick={() => openEdit(s)}
                        className="p-2 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground transition-colors" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => handleDelete(s.id)}
                      disabled={deleting === s.id}
                      className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors disabled:opacity-50" title="Delete">
                      {deleting === s.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl w-full max-w-xl shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">{editing ? "Edit Live Session" : "New Live Session"}</h2>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground text-xl leading-none">×</button>
            </div>

            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
              {/* Thumbnail */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Thumbnail</label>
                <div className="mt-1.5 flex gap-2">
                  <input type="file" accept="image/*" className="hidden" ref={imgInputRef} onChange={handleThumbnailUpload} />
                  <button type="button" onClick={() => imgInputRef.current?.click()} disabled={uploading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-medium transition-colors disabled:opacity-60">
                    {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    {uploading ? "Uploading…" : "Upload"}
                  </button>
                  <input className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    value={form.thumbnail} onChange={e => setForm(f => ({ ...f, thumbnail: e.target.value }))} placeholder="or paste image URL…" />
                </div>
                {form.thumbnail && (
                  <img src={form.thumbnail} alt="" className="mt-2 h-24 w-full object-cover rounded-lg border border-border"
                    onError={e => (e.currentTarget.style.display = "none")} />
                )}
              </div>

              {/* Title */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Title *</label>
                <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Class 10 Physics — Newton's Laws Live Q&A" />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Description</label>
                <textarea className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What will students learn in this session?" />
              </div>

              {/* Subject + Scheduled */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Subject</label>
                  <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}>
                    {SUBJECTS.map(s => <option key={s} value={s}>{s || "Select subject…"}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Scheduled Date & Time</label>
                  <input type="datetime-local" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    value={toDatetimeLocal(form.scheduledAt)} onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value || null }))} />
                </div>
              </div>

              {/* Stream URL */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Stream URL (optional)</label>
                <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={form.streamUrl} onChange={e => setForm(f => ({ ...f, streamUrl: e.target.value }))} placeholder="YouTube / Zoom / Jio Meet link" />
              </div>

              {/* Free / Paid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">Paid Session</p>
                    <p className="text-xs text-muted-foreground">Students must pay to join this live session</p>
                  </div>
                  <button type="button" onClick={() => setForm(f => ({ ...f, isPaid: !f.isPaid, price: f.isPaid ? 0 : f.price }))}
                    className={`w-11 h-6 rounded-full transition-colors relative ${form.isPaid ? "bg-primary" : "bg-muted"}`}>
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.isPaid ? "translate-x-5" : "translate-x-0.5"}`} />
                  </button>
                </div>
                {form.isPaid && (
                  <div className="flex items-center gap-2 pl-3">
                    <span className="text-sm font-medium text-foreground">₹</span>
                    <input
                      type="number"
                      min={1}
                      className="w-36 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      value={form.price || ""}
                      onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) || 0 }))}
                      placeholder="Price in ₹"
                    />
                    <span className="text-xs text-muted-foreground">per student</span>
                  </div>
                )}
              </div>

              {/* Chat toggle */}
              <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Enable Live Chat</p>
                  <p className="text-xs text-muted-foreground">Students can send messages during the session</p>
                </div>
                <button type="button" onClick={() => setForm(f => ({ ...f, chatEnabled: !f.chatEnabled }))}
                  className={`w-11 h-6 rounded-full transition-colors relative ${form.chatEnabled ? "bg-primary" : "bg-muted"}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.chatEnabled ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm font-medium border border-border rounded-lg text-foreground hover:bg-muted transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving || !form.title.trim()}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {saving ? "Saving…" : editing ? "Save Changes" : "Create Session"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Panel */}
      {chatSession && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl w-full max-w-md shadow-2xl flex flex-col h-[80vh]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={chatSession.status} />
                  <span className="text-sm font-semibold text-foreground truncate max-w-[200px]">{chatSession.title}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">Live Chat — {chatMessages.length} messages</p>
              </div>
              <button onClick={closeChat} className="text-muted-foreground hover:text-foreground text-xl leading-none">×</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {chatMessages.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">No messages yet</div>
              ) : chatMessages.map(m => (
                <div key={m.id} className={`flex gap-2 ${m.isHost ? "flex-row-reverse" : ""}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${m.isHost ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                    {!m.isHost && <p className="text-[10px] font-bold mb-0.5 opacity-60">{m.userName}</p>}
                    <p className="text-sm">{m.message}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-border flex gap-2">
              <input
                className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Send a message as Host…"
                value={chatMsg}
                onChange={e => setChatMsg(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendChat()}
              />
              <button onClick={sendChat} disabled={sendingChat || !chatMsg.trim()}
                className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {sendingChat ? "…" : "Send"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
