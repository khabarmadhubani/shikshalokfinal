import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, ChevronRight, User, BookOpen, Clock, CheckCircle, Send, X } from "lucide-react";
import { useState } from "react";

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

interface Doubt {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  title: string;
  status: string;
  createdAt: string;
}

interface DoubtMessage {
  id: string;
  doubtId: string;
  senderName: string;
  senderType: string;
  message: string;
  createdAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  open: "bg-yellow-500/10 text-yellow-500",
  answered: "bg-green-500/10 text-green-500",
  closed: "bg-muted text-muted-foreground",
};

function ChatPanel({ doubt, onClose }: { doubt: Doubt; onClose: () => void }) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState("");

  const { data: messages = [], isLoading } = useQuery<DoubtMessage[]>({
    queryKey: ["doubt-messages", doubt.id],
    queryFn: () => apiFetch(`/api/doubts/${doubt.id}/messages`),
    refetchInterval: 5_000,
  });

  const send = useMutation({
    mutationFn: () => apiPost(`/api/doubts/${doubt.id}/messages`, {
      senderName: "Admin",
      senderType: "admin",
      message: msg.trim(),
    }),
    onSuccess: () => {
      setMsg("");
      qc.invalidateQueries({ queryKey: ["doubt-messages", doubt.id] });
      qc.invalidateQueries({ queryKey: ["admin-doubts"] });
    },
  });

  const closeDoubt = useMutation({
    mutationFn: () => apiPatch(`/api/doubts/${doubt.id}`, { status: "closed" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-doubts"] }),
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-card-border flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{doubt.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
            <User className="w-3 h-3" /> {doubt.userName}
            <span className="mx-1">·</span>
            <BookOpen className="w-3 h-3" /> {doubt.courseTitle || `Course #${doubt.courseId}`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {doubt.status !== "closed" && (
            <button
              onClick={() => closeDoubt.mutate()}
              className="text-xs px-3 py-1.5 rounded-lg border border-card-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            >
              Close Doubt
            </button>
          )}
          <button onClick={onClose} className="p-1 hover:bg-muted rounded-lg transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center">Loading...</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center">No messages yet</p>
        ) : (
          messages.map((m) => {
            const isAdmin = m.senderType !== "student";
            return (
              <div key={m.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] ${isAdmin ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  <p className={`text-xs text-muted-foreground ${isAdmin ? "text-right" : ""}`}>
                    {m.senderName} · {m.senderType}
                  </p>
                  <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isAdmin ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm"}`}>
                    {m.message}
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      {doubt.status !== "closed" && (
        <div className="p-4 border-t border-card-border flex gap-3">
          <input
            type="text"
            placeholder="Type your response..."
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && msg.trim()) send.mutate(); }}
            className="flex-1 bg-muted border border-card-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            onClick={() => send.mutate()}
            disabled={!msg.trim() || send.isPending}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50 transition-opacity hover:opacity-90"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function Doubts() {
  const [activeDoubt, setActiveDoubt] = useState<Doubt | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: doubts = [], isLoading } = useQuery<Doubt[]>({
    queryKey: ["admin-doubts"],
    queryFn: () => apiFetch("/api/doubts"),
    refetchInterval: 10_000,
  });

  const filtered = doubts.filter((d) => {
    if (statusFilter !== "all" && d.status !== statusFilter) return false;
    if (search && !d.title.toLowerCase().includes(search.toLowerCase()) && !d.userName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const open = doubts.filter((d) => d.status === "open").length;
  const answered = doubts.filter((d) => d.status === "answered").length;

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden">
      {/* Left Panel */}
      <div className={`flex flex-col border-r border-card-border ${activeDoubt ? "w-full md:w-96" : "w-full"} overflow-hidden`}>
        <div className="p-5 border-b border-card-border">
          <h1 className="text-xl font-bold mb-1">Student Doubts</h1>
          <div className="flex gap-3 text-xs mt-2">
            <span className="bg-yellow-500/10 text-yellow-500 px-2 py-1 rounded-full font-semibold">{open} Open</span>
            <span className="bg-green-500/10 text-green-500 px-2 py-1 rounded-full font-semibold">{answered} Answered</span>
            <span className="bg-muted text-muted-foreground px-2 py-1 rounded-full font-semibold">{doubts.length} Total</span>
          </div>
        </div>

        {/* Filters */}
        <div className="p-3 border-b border-card-border space-y-2">
          <input
            type="text"
            placeholder="Search doubts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-muted border border-card-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
          />
          <div className="flex gap-2">
            {["all", "open", "answered", "closed"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`text-xs px-3 py-1.5 rounded-lg transition-colors capitalize font-medium ${statusFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Doubt List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <MessageSquare className="w-8 h-8 text-muted-foreground/40 mb-2" />
              <p className="text-muted-foreground text-sm">No doubts found</p>
            </div>
          ) : (
            filtered.map((d) => (
              <button
                key={d.id}
                onClick={() => setActiveDoubt(d)}
                className={`w-full text-left p-4 border-b border-card-border hover:bg-muted/50 transition-colors ${activeDoubt?.id === d.id ? "bg-muted" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{d.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <User className="w-3 h-3" /> {d.userName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <BookOpen className="w-3 h-3" /> {d.courseTitle || `Course #${d.courseId}`}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_STYLES[d.status] ?? "bg-muted text-muted-foreground"}`}>
                      {d.status}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(d.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Panel — Chat */}
      {activeDoubt && (
        <div className="flex-1 flex flex-col overflow-hidden bg-background">
          <ChatPanel
            doubt={activeDoubt}
            onClose={() => setActiveDoubt(null)}
            key={activeDoubt.id}
          />
        </div>
      )}

      {!activeDoubt && (
        <div className="hidden md:flex flex-1 flex-col items-center justify-center text-center">
          <MessageSquare className="w-12 h-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground font-medium">Select a doubt to respond</p>
          <p className="text-sm text-muted-foreground/60 mt-1">Click any doubt from the list</p>
        </div>
      )}
    </div>
  );
}
