import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import {
  Radio, Plus, Pencil, Trash2, Play, Square, Upload, Loader2,
  Calendar, Users, MessageSquare, Eye, Clock, Search, ExternalLink, MonitorPlay,
} from "lucide-react";

const API = window.location.origin;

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
  createdAt: string;
  endedAt: string | null;
}

interface Educator { id: string; name: string; lastName: string; }

const EMPTY: Omit<LiveSession, "id" | "createdAt" | "endedAt" | "viewerCount"> = {
  title: "",
  description: "",
  thumbnail: "",
  educatorId: 0,
  educatorName: "",
  subject: "",
  scheduledAt: null,
  status: "scheduled",
  chatEnabled: true,
  isPaid: false,
  price: 0,
};

const STATUS_COLORS: Record<string, string> = {
  live: "bg-red-500/15 text-red-400 border border-red-500/30",
  scheduled: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  ended: "bg-muted text-muted-foreground border border-border",
};

const SUBJECTS = ["", "Mathematics", "Physics", "Chemistry", "Biology", "English", "Computer Science", "History", "Geography", "Economics"];

async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("image", file);
  const res = await fetch(`${API}/api/upload/image`, { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json() as { url: string };
  return data.url;
}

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

export default function LiveSessions() {
  const [, navigate] = useLocation();
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [educators, setEducators] = useState<Educator[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "live" | "scheduled" | "ended">("all");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<LiveSession | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [chatSession, setChatSession] = useState<LiveSession | null>(null);
  const [chatMessages, setChatMessages] = useState<{ id: string; userName: string; message: string; isHost: boolean; createdAt: string }[]>([]);
  const [chatMsg, setChatMsg] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const chatPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const [sessRes, eduRes] = await Promise.all([
      fetch(`${API}/api/live-sessions?status=live,scheduled,ended`),
      fetch(`${API}/api/educators`),
    ]);
    const sessData = await sessRes.json() as LiveSession[];
    const eduData = await eduRes.json() as { educators: Educator[] } | Educator[];
    setSessions(sessData);
    setEducators(Array.isArray(eduData) ? eduData : (eduData.educators ?? []));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY });
    setShowModal(true);
  };

  const openEdit = (s: LiveSession) => {
    setEditing(s);
    setForm({
      title: s.title,
      description: s.description,
      thumbnail: s.thumbnail,
      educatorId: s.educatorId,
      educatorName: s.educatorName,
      subject: s.subject,
      scheduledAt: s.scheduledAt,
      status: s.status,
      chatEnabled: s.chatEnabled,
      isPaid: s.isPaid ?? false,
      price: s.price ?? 0,
    });
    setShowModal(true);
  };

  const handleEducatorChange = (id: string) => {
    const edu = educators.find(e => String(e.id) === id);
    setForm(f => ({
      ...f,
      educatorId: Number(id),
      educatorName: edu ? `${edu.name} ${edu.lastName}`.trim() : "",
    }));
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setForm(f => ({ ...f, thumbnail: url }));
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
        educatorId: form.educatorId || 0,
      };
      if (editing) {
        const res = await fetch(`${API}/api/live-sessions/${editing.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const updated = await res.json() as LiveSession;
        setSessions(prev => prev.map(s => s.id === editing.id ? updated : s));
      } else {
        const res = await fetch(`${API}/api/live-sessions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const created = await res.json() as LiveSession;
        setSessions(prev => [created, ...prev]);
      }
      setShowModal(false);
    } finally { setSaving(false); }
  };

  const handleGoLive = async (id: string) => {
    navigate(`/live/${id}`);
  };

  const handleEnd = async (id: string) => {
    const res = await fetch(`${API}/api/live-sessions/${id}/end`, { method: "PATCH" });
    const updated = await res.json() as LiveSession;
    setSessions(prev => prev.map(s => s.id === id ? updated : s));
  };

  const handleDelete = async (id: string) => {
    await fetch(`${API}/api/live-sessions/${id}`, { method: "DELETE" });
    setSessions(prev => prev.filter(s => s.id !== id));
    setConfirmDelete(null);
  };

  const openChat = async (session: LiveSession) => {
    setChatSession(session);
    const res = await fetch(`${API}/api/live-sessions/${session.id}/chat`);
    const msgs = await res.json() as typeof chatMessages;
    setChatMessages(msgs);
    if (chatPollRef.current) clearInterval(chatPollRef.current);
    chatPollRef.current = setInterval(async () => {
      const r = await fetch(`${API}/api/live-sessions/${session.id}/chat`);
      const m = await r.json() as typeof chatMessages;
      setChatMessages(m);
    }, 3000);
  };

  const closeChat = () => {
    setChatSession(null);
    setChatMessages([]);
    if (chatPollRef.current) clearInterval(chatPollRef.current);
  };

  const sendChat = async () => {
    if (!chatMsg.trim() || !chatSession) return;
    setSendingChat(true);
    try {
      const res = await fetch(`${API}/api/live-sessions/${chatSession.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: "Admin", message: chatMsg, isHost: true }),
      });
      const msg = await res.json() as { id: string; userName: string; message: string; isHost: boolean; createdAt: string };
      setChatMessages(prev => [...prev, msg]);
      setChatMsg("");
    } finally { setSendingChat(false); }
  };

  const filtered = sessions.filter(s => {
    const matchStatus = filterStatus === "all" || s.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q || s.title.toLowerCase().includes(q) || s.educatorName.toLowerCase().includes(q) || s.subject.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="p-6 max-w-7xl">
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
              {st === "all" ? "All" : st === "live" ? "🔴 Live" : st === "scheduled" ? "Scheduled" : "Ended"}
            </button>
          ))}
        </div>
      </div>

      {/* Sessions list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-card border border-card-border rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Radio className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">No sessions found</p>
          <p className="text-sm text-muted-foreground mt-1">Create your first live session to get started.</p>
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
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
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
                      {s.educatorName && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users className="w-3 h-3" />{s.educatorName}
                        </span>
                      )}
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
                    {s.status === "live" && (
                      <a
                        href={`${window.location.origin}/admin/live/${s.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white text-xs font-semibold rounded-lg hover:bg-violet-700 transition-colors"
                        title="Open broadcast room"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />View Room
                      </a>
                    )}
                    {s.status === "live" && (
                      <button
                        onClick={() => handleGoLive(s.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                        title="Go to broadcast studio"
                      >
                        <Radio className="w-3.5 h-3.5" />Go to Studio
                      </button>
                    )}
                    {s.status === "scheduled" && (
                      <button onClick={() => handleGoLive(s.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white text-xs font-semibold rounded-lg hover:bg-red-600 transition-colors">
                        <Play className="w-3.5 h-3.5 fill-white" />Go Live
                      </button>
                    )}
                    {s.status === "live" && (
                      <button onClick={() => handleEnd(s.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-muted text-foreground text-xs font-semibold rounded-lg hover:bg-muted/80 transition-colors border border-border">
                        <Square className="w-3.5 h-3.5 fill-foreground" />End
                      </button>
                    )}
                    <button onClick={() => openEdit(s)}
                      className="p-2 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground transition-colors">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => setConfirmDelete(s.id)}
                      className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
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
                    value={form.thumbnail} onChange={e => setForm(f => ({ ...f, thumbnail: e.target.value }))} placeholder="or paste URL…" />
                </div>
                {form.thumbnail && <img src={form.thumbnail} alt="" className="mt-2 h-24 w-full object-cover rounded-lg border border-border" onError={e => (e.currentTarget.style.display = "none")} />}
                <p className="mt-1.5 text-xs text-muted-foreground/70 flex items-center gap-1">
                  <span>📐</span>
                  Recommended: <strong className="text-muted-foreground">1280 × 720 px</strong> (16:9 ratio) — shown in the Live Now cards on website and mobile.
                </p>
              </div>

              {/* Title */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Title *</label>
                <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Calculus Master Class - Live Q&A" />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Description</label>
                <textarea className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What will students learn in this session?" />
              </div>

              {/* Educator + Subject row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Educator</label>
                  <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    value={String(form.educatorId)} onChange={e => handleEducatorChange(e.target.value)}>
                    <option value="0">None / Platform</option>
                    {educators.map(e => <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Subject</label>
                  <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}>
                    {SUBJECTS.map(s => <option key={s} value={s}>{s || "Select subject…"}</option>)}
                  </select>
                </div>
              </div>

              {/* Scheduled At */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">Scheduled Date & Time</label>
                <input type="datetime-local" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={toDatetimeLocal(form.scheduledAt)} onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value || null }))} />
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

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.title.trim()}
                className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Session"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl">
            <Trash2 className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h3 className="font-semibold text-foreground mb-1">Delete Live Session?</h3>
            <p className="text-sm text-muted-foreground mb-5">This will permanently delete the session and all its chat messages.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 rounded-lg border border-border text-sm text-foreground hover:bg-muted">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete)} className="flex-1 px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-600">Delete</button>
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
                placeholder="Send a message as Admin…"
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
