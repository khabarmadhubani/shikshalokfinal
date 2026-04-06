import { useEffect, useState } from "react";
import { Video, Trash2, Eye, Clock, Search, Play } from "lucide-react";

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
  try { return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch { return ""; }
}

export default function Recordings() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    fetch(`${API}/api/recordings`)
      .then(r => r.json())
      .then(data => setRecordings(Array.isArray(data) ? data : []))
      .catch(() => setRecordings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const deleteRecording = async (id: string) => {
    if (!confirm("Delete this recording? This cannot be undone.")) return;
    setDeleting(id);
    try {
      await fetch(`${API}/api/recordings/${id}`, { method: "DELETE" });
      setRecordings(prev => prev.filter(r => r.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  const filtered = recordings.filter(r =>
    r.title.toLowerCase().includes(search.toLowerCase()) ||
    r.educatorName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Recordings</h1>
          <p className="text-muted-foreground text-sm">Manage all recorded live sessions</p>
        </div>
        <span className="text-sm text-muted-foreground">{recordings.length} total</span>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search recordings…"
          className="w-full pl-9 pr-3 py-2 bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {previewId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setPreviewId(null)}>
          <div className="w-full max-w-3xl bg-zinc-900 rounded-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <span className="font-semibold text-white">Preview</span>
              <button onClick={() => setPreviewId(null)} className="text-zinc-400 hover:text-white text-sm px-3 py-1 rounded-lg hover:bg-zinc-800">Close</button>
            </div>
            <video
              src={`${API}/api/recordings/${previewId}/stream`}
              controls
              autoPlay
              className="w-full aspect-video"
            />
          </div>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16">
          <Video className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">{search ? "No recordings match your search." : "No recordings yet."}</p>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map(rec => (
          <div key={rec.id} className="flex items-center gap-4 bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5 text-violet-500" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm truncate">{rec.title || "Live Class Recording"}</h3>
              <p className="text-xs text-muted-foreground">{rec.educatorName} · Session #{rec.liveSessionId}</p>
              <p className="text-xs text-muted-foreground">{formatDate(rec.createdAt)}</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0">
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatDuration(rec.duration)}</span>
              <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{rec.viewCount} views</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setPreviewId(rec.id)}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-violet-500/10 text-violet-600 rounded-lg hover:bg-violet-500/20 transition-colors"
              >
                <Play className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                onClick={() => deleteRecording(rec.id)}
                disabled={deleting === rec.id}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" /> {deleting === rec.id ? "…" : "Delete"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
