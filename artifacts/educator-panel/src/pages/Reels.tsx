import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Film, Plus, Trash2, Eye, Heart, Upload, Loader2, X, VideoIcon, Calendar, TrendingUp, AlertCircle } from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

type Reel = {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  educatorName: string;
  educatorId: number | null;
  viewsCount: number;
  likesCount: number;
  status: string;
  createdAt: string;
};

function UploadModal({ onClose, educatorId, educatorName, remaining }: {
  onClose: () => void;
  educatorId: number;
  educatorName: string;
  remaining: number;
}) {
  const qc = useQueryClient();
  const videoRef = useRef<HTMLInputElement>(null);
  const thumbRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ title: "", description: "" });
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [videoUploading, setVideoUploading] = useState(false);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const uploadVideo = async (file: File) => {
    setVideoUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("video", file);
      const res = await fetch(`${API_BASE}/api/upload/video`, { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setVideoUrl(url);
      } else {
        setError("Video upload failed");
      }
    } catch {
      setError("Video upload failed");
    } finally {
      setVideoUploading(false);
    }
  };

  const uploadThumb = async (file: File) => {
    setThumbUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setThumbnailUrl(url);
      }
    } finally {
      setThumbUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl) { setError("Please upload a video first"); return; }
    if (!form.title.trim()) { setError("Title is required"); return; }
    setSubmitting(true);
    setError("");
    try {
      await apiFetch("/api/reels", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          videoUrl,
          thumbnailUrl: thumbnailUrl || null,
          educatorName,
          educatorId,
        }),
      });
      await qc.invalidateQueries({ queryKey: ["reels", educatorId] });
      await qc.invalidateQueries({ queryKey: ["reels-daily", educatorId] });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish reel");
    } finally {
      setSubmitting(false);
    }
  };

  if (remaining === 0) {
    return (
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl p-6 text-center">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold mb-2">Daily Limit Reached</h2>
          <p className="text-sm text-muted-foreground mb-4">You've uploaded 10 reels today. Come back tomorrow to upload more!</p>
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">Got it</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">Upload Short Reel</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
              {remaining} of 10 left today
            </span>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Reel Video *</label>
            {!videoUrl ? (
              <button type="button" onClick={() => videoRef.current?.click()} disabled={videoUploading}
                className="w-full border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center gap-2 hover:border-primary/50 hover:bg-primary/5 transition-colors">
                {videoUploading
                  ? <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  : <VideoIcon className="w-8 h-8 text-muted-foreground" />}
                <span className="text-sm text-muted-foreground">
                  {videoUploading ? "Uploading..." : "Click to upload MP4 / WebM (max 200MB)"}
                </span>
              </button>
            ) : (
              <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
                <video src={videoUrl} controls className="w-full h-full object-contain" />
                <button type="button" onClick={() => setVideoUrl("")}
                  className="absolute top-2 right-2 bg-black/70 rounded-full p-1 hover:bg-black">
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
            <input ref={videoRef} type="file" className="hidden" accept="video/mp4,video/webm"
              onChange={e => { if (e.target.files?.[0]) uploadVideo(e.target.files[0]); }} />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Thumbnail (optional)</label>
            {thumbnailUrl ? (
              <div className="relative rounded-xl overflow-hidden h-24 w-40">
                <img src={thumbnailUrl} className="w-full h-full object-cover" alt="" />
                <button type="button" onClick={() => setThumbnailUrl("")}
                  className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5">
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => thumbRef.current?.click()} disabled={thumbUploading}
                className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors">
                {thumbUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {thumbUploading ? "Uploading..." : "Upload thumbnail"}
              </button>
            )}
            <input ref={thumbRef} type="file" className="hidden" accept="image/*"
              onChange={e => { if (e.target.files?.[0]) uploadThumb(e.target.files[0]); }} />
            <p className="mt-1.5 text-xs text-muted-foreground/70 flex items-center gap-1">
              <span>📐</span>
              Recommended: <strong className="text-muted-foreground">720 × 1280 px</strong> (9:16 vertical ratio) — matches the reel/short video card display.
            </p>
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Title *</label>
            <input type="text" value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Enter reel title..." maxLength={100}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Description (optional)</label>
            <textarea value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3} placeholder="What is this reel about?" maxLength={500}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none" />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded-lg">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-muted transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={submitting || videoUploading}
              className="flex-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
              {submitting ? "Publishing..." : "Publish Reel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ReelCard({ reel, onDelete }: { reel: Reel; onDelete: (id: string) => void }) {
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/reels/${id}`, { method: "DELETE" }),
    onSuccess: (_, id) => onDelete(id),
  });

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-shadow">
      <div className="aspect-video bg-black relative">
        {reel.thumbnailUrl ? (
          <img src={reel.thumbnailUrl} className="w-full h-full object-cover" alt={reel.title} />
        ) : (
          <video src={reel.videoUrl} className="w-full h-full object-contain" preload="metadata" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
        <span className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full font-medium ${
          reel.status === "active" ? "bg-green-500/90 text-white" : "bg-muted text-muted-foreground"
        }`}>
          {reel.status}
        </span>
      </div>

      <div className="p-3">
        <h3 className="font-medium text-sm truncate mb-1">{reel.title}</h3>
        {reel.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{reel.description}</p>
        )}

        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
          <span className="flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            {reel.viewsCount.toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <Heart className="w-3.5 h-3.5" />
            {reel.likesCount.toLocaleString()}
          </span>
          <span className="flex items-center gap-1 ml-auto">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(reel.createdAt).toLocaleDateString()}
          </span>
        </div>

        <div className="flex gap-2">
          <a href={reel.videoUrl} target="_blank" rel="noopener noreferrer"
            className="flex-1 py-1.5 text-xs text-center rounded-lg border border-border hover:bg-muted transition-colors">
            Preview
          </a>
          <button onClick={() => {
            if (confirm(`Delete "${reel.title}"?`)) deleteMutation.mutate(reel.id);
          }} disabled={deleteMutation.isPending}
            className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-colors disabled:opacity-50">
            {deleteMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Reels() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showUpload, setShowUpload] = useState(false);

  const educatorId = Number(user?.educatorId ?? user?.id ?? 0);
  const educatorName = user?.name || "Educator";

  const { data, isLoading } = useQuery({
    queryKey: ["reels", educatorId],
    queryFn: () => apiFetch<{ reels: Reel[]; total: number }>(`/api/reels?educatorId=${educatorId}&status=active&limit=100`),
    enabled: !!user,
  });

  const { data: dailyStats } = useQuery({
    queryKey: ["reels-daily", educatorId],
    queryFn: () => apiFetch<{ count: number; remaining: number }>(`/api/reels/daily-count?educatorId=${educatorId}`),
    enabled: !!user,
    refetchInterval: 30_000,
  });

  const reels = data?.reels ?? [];
  const totalViews = reels.reduce((s, r) => s + r.viewsCount, 0);
  const totalLikes = reels.reduce((s, r) => s + r.likesCount, 0);

  const handleDelete = (id: string) => {
    qc.invalidateQueries({ queryKey: ["reels", educatorId] });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Film className="w-6 h-6 text-primary" />
            My Short Reels
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Upload up to 10 short video reels per day</p>
        </div>
        <button onClick={() => setShowUpload(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />
          Upload Reel
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Film className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">My Reels</p>
              <p className="text-2xl font-bold">{reels.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Eye className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Views</p>
              <p className="text-2xl font-bold">{totalViews.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
              <Heart className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Likes</p>
              <p className="text-2xl font-bold">{totalLikes.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {dailyStats !== undefined && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm border ${
          dailyStats.remaining === 0
            ? "bg-red-500/10 border-red-500/20"
            : "bg-amber-500/10 border-amber-500/20"
        }`}>
          <TrendingUp className={`w-4 h-4 flex-shrink-0 ${dailyStats.remaining === 0 ? "text-red-500" : "text-amber-500"}`} />
          <span className={dailyStats.remaining === 0 ? "text-red-700 dark:text-red-400" : "text-amber-700 dark:text-amber-400"}>
            {dailyStats.remaining === 0
              ? "You've reached the daily limit of 10 reels. Try again tomorrow."
              : <>
                <strong>{dailyStats.count}</strong> of 10 reels uploaded today —{" "}
                <strong>{dailyStats.remaining}</strong> remaining
              </>}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : reels.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Film className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No reels yet</p>
          <p className="text-sm mt-1">Upload your first short reel to engage students</p>
          <button onClick={() => setShowUpload(true)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">
            <Plus className="w-4 h-4" />
            Upload Your First Reel
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reels.map(reel => (
            <ReelCard key={reel.id} reel={reel} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          educatorId={educatorId}
          educatorName={educatorName}
          remaining={dailyStats?.remaining ?? 10}
        />
      )}
    </div>
  );
}
