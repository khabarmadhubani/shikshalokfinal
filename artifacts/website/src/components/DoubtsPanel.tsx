import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, ArrowLeft, Send, Plus, CheckCircle, Clock, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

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

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  courseId?: string;
  courseTitle?: string;
}

const STATUS_BADGE: Record<string, string> = {
  open: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  answered: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  closed: "bg-muted text-muted-foreground",
};

function TimeAgo({ dateStr }: { dateStr: string }) {
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return <span>{diff}s ago</span>;
  if (diff < 3600) return <span>{Math.floor(diff / 60)}m ago</span>;
  if (diff < 86400) return <span>{Math.floor(diff / 3600)}h ago</span>;
  return <span>{d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>;
}

export function DoubtsPanel({ open, onClose, userId, userName, courseId, courseTitle }: Props) {
  const qc = useQueryClient();
  const [view, setView] = useState<"list" | "new" | "chat">("list");
  const [activeDoubt, setActiveDoubt] = useState<Doubt | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newMsg, setNewMsg] = useState("");
  const [chatMsg, setChatMsg] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Reset when opening
  useEffect(() => {
    if (open) { setView("list"); setActiveDoubt(null); setNewTitle(""); setNewMsg(""); setChatMsg(""); }
  }, [open]);

  // Fetch doubts for this user (and optionally course)
  const { data: doubts = [] } = useQuery<Doubt[]>({
    queryKey: ["web-doubts", userId, courseId],
    enabled: open && !!userId,
    queryFn: async () => {
      const url = courseId ? `/api/doubts/course/${courseId}` : `/api/doubts`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const all: Doubt[] = await res.json();
      return all.filter((d) => d.userId === userId);
    },
    refetchInterval: open ? 10_000 : false,
  });

  // Fetch messages for active doubt
  const loadMessages = useCallback(async (doubtId: string) => {
    const res = await fetch(`/api/doubts/${doubtId}/messages`);
    if (!res.ok) return [];
    return res.json() as Promise<DoubtMessage[]>;
  }, []);

  const { data: messages = [] } = useQuery<DoubtMessage[]>({
    queryKey: ["web-doubt-messages", activeDoubt?.id],
    enabled: view === "chat" && !!activeDoubt,
    queryFn: () => loadMessages(activeDoubt!.id),
    refetchInterval: view === "chat" ? 5_000 : false,
  });

  // Scroll to bottom on new messages
  useEffect(() => {
    if (view === "chat") {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [messages, view]);

  const createDoubt = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          userName,
          courseId: courseId ?? "",
          courseTitle: courseTitle ?? "",
          title: newTitle.trim(),
          initialMessage: newMsg.trim() || newTitle.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<Doubt>;
    },
    onSuccess: (doubt) => {
      qc.invalidateQueries({ queryKey: ["web-doubts", userId, courseId] });
      setNewTitle("");
      setNewMsg("");
      setActiveDoubt(doubt);
      setView("chat");
    },
  });

  const sendMessage = useMutation({
    mutationFn: async () => {
      if (!activeDoubt || !chatMsg.trim()) return;
      const res = await fetch(`/api/doubts/${activeDoubt.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName: userName, senderType: "student", message: chatMsg.trim() }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setChatMsg("");
      qc.invalidateQueries({ queryKey: ["web-doubt-messages", activeDoubt?.id] });
    },
  });

  const openDoubt = (doubt: Doubt) => {
    setActiveDoubt(doubt);
    setView("chat");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg h-[90vh] sm:h-[600px] flex flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b shrink-0">
          <DialogTitle className="flex items-center gap-3">
            {view !== "list" && (
              <button onClick={() => setView("list")} className="text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <MessageSquare className="h-4 w-4 text-primary" />
            {view === "list" ? "My Doubts" : view === "new" ? "Ask a Doubt" : (activeDoubt?.title ?? "Doubt Thread")}
          </DialogTitle>
          {view === "list" && courseTitle && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <BookOpen className="h-3 w-3" /> {courseTitle}
            </p>
          )}
        </DialogHeader>

        {/* LIST VIEW */}
        {view === "list" && (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto">
              {doubts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-6">
                  <MessageSquare className="h-12 w-12 text-muted-foreground/30" />
                  <p className="font-medium text-muted-foreground">No doubts yet</p>
                  <p className="text-sm text-muted-foreground/70">
                    Click "Ask a Doubt" to post your first question — an educator will respond soon.
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {doubts.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => openDoubt(d)}
                      className="w-full text-left px-5 py-4 hover:bg-muted/50 transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{d.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" />
                          <TimeAgo dateStr={d.createdAt} />
                        </p>
                      </div>
                      <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full capitalize shrink-0", STATUS_BADGE[d.status] ?? STATUS_BADGE.closed)}>
                        {d.status === "answered" ? <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />{d.status}</span> : d.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t shrink-0">
              <Button className="w-full gap-2" onClick={() => setView("new")}>
                <Plus className="h-4 w-4" /> Ask a Doubt
              </Button>
            </div>
          </div>
        )}

        {/* NEW DOUBT VIEW */}
        {view === "new" && (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <p className="text-sm text-muted-foreground">
                Describe your doubt clearly so the educator can give you the best answer.
              </p>
              <div className="space-y-2">
                <label className="text-sm font-medium">Your Question *</label>
                <Textarea
                  placeholder="e.g. How does recursion work in Python? I don't understand the base case..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  rows={3}
                  className="resize-none"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Additional Details <span className="text-muted-foreground font-normal">(optional)</span></label>
                <Textarea
                  placeholder="Add more context, what you've tried so far, etc..."
                  value={newMsg}
                  onChange={(e) => setNewMsg(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t flex gap-3 shrink-0">
              <Button variant="outline" className="flex-1" onClick={() => setView("list")}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={() => createDoubt.mutate()}
                disabled={!newTitle.trim() || createDoubt.isPending}
              >
                {createDoubt.isPending ? "Posting..." : "Submit Doubt"}
              </Button>
            </div>
          </div>
        )}

        {/* CHAT VIEW */}
        {view === "chat" && activeDoubt && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Status bar */}
            <div className="px-5 py-2.5 border-b bg-muted/30 flex items-center justify-between shrink-0">
              <p className="text-xs text-muted-foreground">
                {messages.length} {messages.length === 1 ? "message" : "messages"} in this thread
              </p>
              <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full capitalize", STATUS_BADGE[activeDoubt.status] ?? STATUS_BADGE.closed)}>
                {activeDoubt.status}
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center gap-2">
                  <MessageSquare className="h-8 w-8 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">No messages yet. Your doubt has been posted!</p>
                  <p className="text-xs text-muted-foreground/70">An educator will reply soon.</p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderType === "student";
                  return (
                    <div key={m.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                      <div className={cn("max-w-[80%] flex flex-col gap-1", isMe ? "items-end" : "items-start")}>
                        <p className={cn("text-xs text-muted-foreground", isMe ? "text-right" : "")}>
                          {isMe ? "You" : `${m.senderName} · ${m.senderType}`}
                        </p>
                        <div className={cn(
                          "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                          isMe
                            ? "bg-primary text-primary-foreground rounded-br-sm"
                            : "bg-muted rounded-bl-sm"
                        )}>
                          {m.message}
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          <TimeAgo dateStr={m.createdAt} />
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            {activeDoubt.status !== "closed" && (
              <div className="p-3 border-t flex items-end gap-2 shrink-0">
                <Textarea
                  value={chatMsg}
                  onChange={(e) => setChatMsg(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (chatMsg.trim()) sendMessage.mutate();
                    }
                  }}
                  placeholder="Type your message... (Enter to send)"
                  rows={2}
                  className="resize-none flex-1"
                />
                <Button
                  size="icon"
                  onClick={() => sendMessage.mutate()}
                  disabled={!chatMsg.trim() || sendMessage.isPending}
                  className="shrink-0 h-10 w-10"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            )}
            {activeDoubt.status === "closed" && (
              <div className="px-5 py-3 border-t bg-muted/50 text-center shrink-0">
                <p className="text-xs text-muted-foreground">This doubt has been closed.</p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
