import { useState, useEffect, useRef } from "react";
import { useRoute, Link } from "wouter";
import { API_BASE, apiFetch } from "@/lib/api";
import { useFeatures } from "@/context/FeaturesContext";
import {
  ChevronLeft, Video, FileText, ClipboardList, Plus, Trash2,
  Loader2, AlertCircle, X, Play, Upload, BookOpen,
  CloudUpload, CheckCircle2, Image as ImageIcon,
} from "lucide-react";

type LessonType = "video" | "pdf" | "quiz";
type ContentTab = "videos" | "pdfs" | "quizzes";
type ActiveModal = "video" | "pdf" | "quiz" | null;

interface ApiLesson {
  id: string;
  courseId: string;
  title: string;
  type: LessonType;
  videoUrl?: string;
  pdfUrl?: string;
  duration: string;
  orderIndex: number;
  content?: unknown;
  createdAt: string;
}

interface Course {
  id: string;
  title: string;
  introVideoUrl?: string | null;
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function fetchLessons(courseId: string): Promise<ApiLesson[]> {
  const data = await apiFetch<{ lessons: ApiLesson[] }>(`/api/courses/${courseId}/lessons`);
  return data.lessons ?? [];
}

async function createLesson(courseId: string, payload: {
  title: string; type: LessonType; videoUrl?: string; pdfUrl?: string; duration: string; content?: unknown; thumbnailUrl?: string | null;
}): Promise<ApiLesson> {
  return apiFetch<ApiLesson>(`/api/courses/${courseId}/lessons`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

async function deleteLesson(courseId: string, lessonId: string): Promise<void> {
  await apiFetch(`/api/courses/${courseId}/lessons/${lessonId}`, { method: "DELETE" });
}

/* ── Add Video Modal ── */
function AddVideoModal({ onAdd, onClose }: {
  onAdd: (title: string, videoUrl: string, duration: string, thumbnailUrl?: string) => Promise<void>;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"upload" | "url">("upload");
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState("");
  const [eta, setEta] = useState("");
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [urlSaving, setUrlSaving] = useState(false);
  const [urlDone, setUrlDone] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [thumbUploading, setThumbUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const thumbRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const uploadStartRef = useRef<number>(0);

  const uploadThumbnail = async (f: File) => {
    setThumbUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", f);
      const res = await fetch(`${API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setThumbnailUrl(url);
      }
    } finally {
      setThumbUploading(false);
    }
  };

  const uploading = phase === "uploading" || phase === "saving";

  const pickFile = (f: File) => {
    setFile(f);
    setError("");
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("video/")) pickFile(f);
    else setError("Please drop a valid video file (MP4, WebM, MOV...)");
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) pickFile(f);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !file) return;
    setError("");
    setProgress(0);
    setUploadSpeed("");
    setEta("");
    setPhase("uploading");
    uploadStartRef.current = Date.now();

    const fd = new FormData();
    fd.append("video", file);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;

    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable) return;
      const pct = Math.round((ev.loaded / ev.total) * 90);
      setProgress(pct);
      const elapsed = (Date.now() - uploadStartRef.current) / 1000;
      if (elapsed > 0.5) {
        const bps = ev.loaded / elapsed;
        const mbps = bps / (1024 * 1024);
        setUploadSpeed(mbps >= 1 ? `${mbps.toFixed(1)} MB/s` : `${(bps / 1024).toFixed(0)} KB/s`);
        const remaining = ev.total - ev.loaded;
        const etaSec = remaining / bps;
        if (etaSec < 60) setEta(`~${Math.ceil(etaSec)}s left`);
        else setEta(`~${Math.ceil(etaSec / 60)}m left`);
      }
    };

    xhr.onload = async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const { url } = JSON.parse(xhr.responseText) as { url: string };
          setProgress(95);
          setUploadSpeed("");
          setEta("Saving...");
          setPhase("saving");
          await onAdd(title, url, duration, thumbnailUrl || undefined);
          setProgress(100);
          setEta("");
          setPhase("done");
          setTimeout(onClose, 800);
        } catch {
          setError("Failed to save lesson. Please try again.");
          setPhase("idle");
        }
      } else {
        setError(`Upload failed (${xhr.status}). Please try again.`);
        setPhase("idle");
      }
    };

    xhr.onerror = () => {
      setError("Network error during upload. Please try again.");
      setPhase("idle");
    };

    xhr.open("POST", `${API_BASE}/api/upload/video`);
    xhr.send(fd);
  };

  const submitUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !videoUrl) return;
    setError("");
    setUrlSaving(true);
    try {
      await onAdd(title, videoUrl, duration, thumbnailUrl || undefined);
      setUrlDone(true);
      setTimeout(onClose, 700);
    } catch {
      setError("Failed to save lesson. Please try again.");
    } finally {
      setUrlSaving(false);
    }
  };

  useEffect(() => () => { xhrRef.current?.abort(); }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={uploading || urlSaving ? undefined : onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-card-border">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <Video className="w-4 h-4 text-primary" /> Add Video Lesson
          </h3>
          {!uploading && !urlSaving && (
            <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>
          )}
        </div>

        <div className="flex border-b border-card-border">
          {(["upload", "url"] as const).map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(""); }}
              disabled={uploading}
              className={cn(
                "flex-1 py-2.5 text-sm font-semibold transition-colors",
                tab === t ? "text-primary border-b-2 border-primary bg-primary/5" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t === "upload" ? "Upload File" : (
                <span className="flex items-center justify-center gap-1.5">
                  Paste URL
                  <span className="text-[10px] font-bold bg-green-500/20 text-green-500 px-1.5 py-0.5 rounded-full">Fast</span>
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-6">
          <div className="mb-4">
            <label className="text-xs font-medium text-muted-foreground">Lesson Title *</label>
            <input
              className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Introduction to Calculus"
              required disabled={uploading || urlSaving}
            />
          </div>

          {/* Thumbnail Upload */}
          <div className="mb-4">
            <label className="text-xs font-medium text-muted-foreground">Lesson Thumbnail (optional)</label>
            <div
              className="mt-1 relative w-full h-24 rounded-xl border-2 border-dashed border-card-border overflow-hidden cursor-pointer hover:border-primary/50 transition-colors group"
              onClick={() => !uploading && !urlSaving && thumbRef.current?.click()}
            >
              {thumbnailUrl ? (
                <>
                  <img src={thumbnailUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <p className="text-white text-xs font-semibold">Change</p>
                  </div>
                  <button
                    type="button"
                    className="absolute top-1.5 right-1.5 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-colors"
                    onClick={e => { e.stopPropagation(); setThumbnailUrl(""); }}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center gap-2 text-muted-foreground">
                  {thumbUploading ? (
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4" />
                      <span className="text-xs">Click to upload thumbnail</span>
                    </>
                  )}
                </div>
              )}
            </div>
            <input
              ref={thumbRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadThumbnail(f); }}
            />
            <p className="mt-1.5 text-xs text-muted-foreground/70 flex items-center gap-1">
              <span>📐</span>
              Recommended: <strong className="text-muted-foreground">1280 × 720 px</strong> (16:9 ratio) — JPG or PNG, max 10 MB. Shown in lesson list cards.
            </p>
          </div>

          {tab === "upload" ? (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Video File * (MP4, WebM, MOV)</label>
                {!file ? (
                  <div
                    className={cn(
                      "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors",
                      dragOver ? "border-primary bg-primary/5" : "border-card-border hover:border-primary/50 hover:bg-muted/30",
                      uploading && "pointer-events-none opacity-50"
                    )}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                  >
                    <CloudUpload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">Drop video here or click to browse</p>
                    <p className="text-xs text-muted-foreground mt-1">MP4, WebM, MOV, AVI supported</p>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3 bg-primary/10 border border-primary/30 rounded-xl">
                    <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Video className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                    </div>
                    {!uploading && (
                      <button type="button" onClick={() => { setFile(null); setProgress(0); setUploadSpeed(""); setEta(""); }}>
                        <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                      </button>
                    )}
                  </div>
                )}
                <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={handleFile} />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Duration (optional)</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={duration} onChange={e => setDuration(e.target.value)}
                  placeholder="e.g. 12:34" disabled={uploading}
                />
              </div>

              {(uploading || phase === "done") && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin text-primary" />
                      {phase === "uploading" ? "Uploading video..." : phase === "saving" ? "Saving lesson..." : "Done!"}
                    </span>
                    <span className="font-semibold text-primary">{progress}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                  {(uploadSpeed || eta) && (
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{uploadSpeed}</span><span>{eta}</span>
                    </div>
                  )}
                </div>
              )}

              {phase === "done" && (
                <div className="flex items-center gap-2 text-sm text-green-500 font-medium">
                  <CheckCircle2 className="w-4 h-4" /> Video uploaded and lesson saved!
                </div>
              )}

              {error && <div className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="w-4 h-4 flex-shrink-0" />{error}</div>}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={onClose} disabled={uploading}
                  className="flex-1 py-2 text-sm font-medium border border-card-border rounded-lg hover:bg-muted transition-colors disabled:opacity-40">
                  Cancel
                </button>
                <button type="submit" disabled={uploading || phase === "done" || !file || !title}
                  className="flex-1 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                  {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {uploading ? (phase === "uploading" ? "Uploading..." : "Saving...") : "Upload & Add"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={submitUrl} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Video URL *</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  value={videoUrl} onChange={e => setVideoUrl(e.target.value)}
                  placeholder="https://example.com/video.mp4"
                  required disabled={urlSaving}
                />
                <p className="text-xs text-muted-foreground mt-1.5">
                  Paste a direct MP4 link, CDN URL, or any publicly accessible video URL.
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Duration (optional)</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={duration} onChange={e => setDuration(e.target.value)}
                  placeholder="e.g. 12:34" disabled={urlSaving}
                />
              </div>

              <div className="rounded-lg bg-muted/50 border border-card-border p-3 space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground">Supported sources</p>
                {["Direct MP4/WebM/MOV links", "Cloudflare Stream, Bunny CDN URLs", "Google Drive direct download links", "Any publicly accessible video URL"].map(tip => (
                  <p key={tip} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="text-primary mt-0.5">•</span> {tip}
                  </p>
                ))}
              </div>

              {urlDone && <div className="flex items-center gap-2 text-sm text-green-500 font-medium"><CheckCircle2 className="w-4 h-4" /> Lesson saved instantly!</div>}
              {error && <div className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="w-4 h-4 flex-shrink-0" />{error}</div>}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={onClose} disabled={urlSaving}
                  className="flex-1 py-2 text-sm font-medium border border-card-border rounded-lg hover:bg-muted transition-colors disabled:opacity-40">
                  Cancel
                </button>
                <button type="submit" disabled={urlSaving || urlDone || !videoUrl || !title}
                  className="flex-1 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                  {urlSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {urlSaving ? "Saving..." : "Add Lesson"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Add PDF Modal ── */
function AddPDFModal({ onAdd, onClose }: {
  onAdd: (title: string, pdfUrl: string, duration: string) => Promise<void>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [pages, setPages] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const uploading = phase === "uploading" || phase === "saving";

  const pickFile = (f: File) => {
    setFile(f);
    setError("");
    if (!title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " "));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type === "application/pdf") pickFile(f);
    else setError("Please drop a valid PDF file.");
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) pickFile(f);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !file) return;
    setError("");
    setProgress(0);
    setPhase("uploading");

    const fd = new FormData();
    fd.append("pdf", file);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 90));
    };

    xhr.onload = async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const { url } = JSON.parse(xhr.responseText) as { url: string };
          setProgress(95);
          setPhase("saving");
          const dur = pages ? `${pages} pages` : "";
          await onAdd(title, url, dur);
          setProgress(100);
          setPhase("done");
          setTimeout(onClose, 700);
        } catch {
          setError("Failed to save lesson. Please try again.");
          setPhase("idle");
        }
      } else {
        setError(`Upload failed (${xhr.status}). Please try again.`);
        setPhase("idle");
      }
    };

    xhr.onerror = () => {
      setError("Network error during upload. Please try again.");
      setPhase("idle");
    };

    xhr.open("POST", `${API_BASE}/api/upload/pdf`);
    xhr.send(fd);
  };

  useEffect(() => () => { xhrRef.current?.abort(); }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={uploading ? undefined : onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-orange-500" /> Upload PDF Resource
          </h3>
          {!uploading && <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Document Title *</label>
            <input
              className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Chapter 1 — Formula Sheet"
              required disabled={uploading}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">PDF File * (up to 100 MB)</label>
            {!file ? (
              <div
                className={cn(
                  "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors",
                  dragOver ? "border-orange-500 bg-orange-500/5" : "border-card-border hover:border-orange-500/50 hover:bg-muted/30",
                  uploading && "pointer-events-none opacity-50"
                )}
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <CloudUpload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Drop PDF here or click to browse</p>
                <p className="text-xs text-muted-foreground mt-1">PDF files only, up to 100 MB</p>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-orange-500/10 border border-orange-500/30 rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-orange-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                </div>
                {!uploading && (
                  <button type="button" onClick={() => { setFile(null); setProgress(0); }}>
                    <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                  </button>
                )}
              </div>
            )}
            <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={handleFile} />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Number of Pages (optional)</label>
            <input
              type="number" min={1}
              className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              value={pages} onChange={e => setPages(e.target.value)}
              placeholder="e.g. 24" disabled={uploading}
            />
          </div>

          {(uploading || phase === "done") && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin text-orange-500" />
                  {phase === "uploading" ? "Uploading PDF..." : phase === "saving" ? "Saving lesson..." : "Done!"}
                </span>
                <span className="font-semibold text-orange-500">{progress}%</span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-orange-500 rounded-full transition-all duration-200" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {phase === "done" && <div className="flex items-center gap-2 text-sm text-green-500 font-medium"><CheckCircle2 className="w-4 h-4" /> PDF uploaded and lesson saved!</div>}
          {error && <div className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="w-4 h-4 flex-shrink-0" />{error}</div>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={uploading}
              className="flex-1 py-2 text-sm font-medium border border-card-border rounded-lg hover:bg-muted transition-colors disabled:opacity-40">
              Cancel
            </button>
            <button type="submit" disabled={uploading || phase === "done" || !file}
              className="flex-1 py-2 text-sm font-semibold bg-orange-500 text-white rounded-lg hover:bg-orange-500/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              {uploading ? (phase === "uploading" ? "Uploading..." : "Saving...") : "Upload & Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Quiz Builder ── */
type QuizQuestion = {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
};

function blankQuestion(): QuizQuestion {
  return { id: Math.random().toString(36).slice(2), text: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" };
}

function AddQuizModal({ onAdd, onClose }: {
  onAdd: (title: string, duration: string, questions: QuizQuestion[]) => Promise<void>;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"info" | "questions">("info");
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([blankQuestion()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addQuestion = () => setQuestions(prev => [...prev, blankQuestion()]);
  const removeQuestion = (id: string) =>
    setQuestions(prev => prev.length > 1 ? prev.filter(q => q.id !== id) : prev);
  const updateQuestion = (id: string, patch: Partial<QuizQuestion>) =>
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, ...patch } : q));
  const updateOption = (qId: string, idx: number, val: string) =>
    setQuestions(prev => prev.map(q => {
      if (q.id !== qId) return q;
      const opts = [...q.options] as [string, string, string, string];
      opts[idx] = val;
      return { ...q, options: opts };
    }));

  const validate = () => {
    for (const q of questions) {
      if (!q.text.trim()) return "All questions must have question text.";
      if (q.options.some(o => !o.trim())) return "All 4 options must be filled in.";
    }
    return "";
  };

  const submit = async () => {
    const err = validate();
    if (err) { setError(err); return; }
    setSaving(true);
    try {
      await onAdd(title, duration, questions);
      onClose();
    } catch {
      setError("Failed to save quiz. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const OPTION_LABELS = ["A", "B", "C", "D"];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={saving ? undefined : onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-card-border flex-shrink-0">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-violet-500" />
            {step === "info" ? "Create Quiz" : `Add Questions (${questions.length})`}
          </h3>
          {!saving && <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>}
        </div>

        <div className="flex px-6 pt-4 gap-2 flex-shrink-0">
          {(["info", "questions"] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                step === s ? "bg-violet-600 text-white" :
                (s === "info" && step === "questions") ? "bg-violet-600/20 text-violet-500" : "bg-muted text-muted-foreground"
              )}>{i + 1}</div>
              <span className={cn("text-xs font-medium capitalize", step === s ? "text-violet-500" : "text-muted-foreground")}>
                {s === "info" ? "Quiz Info" : "Questions"}
              </span>
              {i === 0 && <div className="w-8 h-px bg-card-border mx-1" />}
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === "info" ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Quiz Title *</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={title} onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 1 — Kinematics Quiz"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Duration</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={duration} onChange={e => setDuration(e.target.value)}
                  placeholder="e.g. 30 minutes"
                />
              </div>
              <div className="pt-2 p-4 rounded-xl bg-violet-500/5 border border-violet-500/20 text-sm text-muted-foreground">
                You can add as many MCQ questions as needed in the next step. Each question has 4 options and a correct answer.
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {questions.map((q, qi) => (
                <div key={q.id} className="border border-card-border rounded-xl p-4 bg-background space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-full">
                      Q{qi + 1}
                    </span>
                    {questions.length > 1 && (
                      <button onClick={() => removeQuestion(q.id)}
                        className="text-xs text-muted-foreground hover:text-red-500 transition-colors flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Question *</label>
                    <textarea
                      rows={2}
                      className="mt-1 w-full bg-card border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                      value={q.text}
                      onChange={e => updateQuestion(q.id, { text: e.target.value })}
                      placeholder={`Question ${qi + 1} text...`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className={cn(
                        "flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors",
                        q.correctIndex === oi ? "border-green-500/40 bg-green-500/5" : "border-card-border bg-card"
                      )}>
                        <button
                          type="button"
                          onClick={() => updateQuestion(q.id, { correctIndex: oi })}
                          className={cn(
                            "w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center text-[10px] font-bold transition-colors",
                            q.correctIndex === oi ? "border-green-500 bg-green-500 text-white" : "border-muted-foreground/40 text-muted-foreground hover:border-green-500"
                          )}
                        >{OPTION_LABELS[oi]}</button>
                        <input
                          className="flex-1 bg-transparent text-xs text-foreground focus:outline-none placeholder:text-muted-foreground/50"
                          value={opt}
                          onChange={e => updateOption(q.id, oi, e.target.value)}
                          placeholder={`Option ${OPTION_LABELS[oi]}...`}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground">Click a letter to mark as correct answer</p>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Explanation (optional)</label>
                    <input
                      className="mt-1 w-full bg-card border border-input rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      value={q.explanation}
                      onChange={e => updateQuestion(q.id, { explanation: e.target.value })}
                      placeholder="Why is this answer correct?"
                    />
                  </div>
                </div>
              ))}

              <button
                onClick={addQuestion}
                className="w-full py-2.5 border-2 border-dashed border-violet-500/30 rounded-xl text-sm text-violet-500 hover:bg-violet-500/5 transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Add Another Question
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive mt-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-card-border flex-shrink-0">
          {step === "info" ? (
            <>
              <button onClick={onClose}
                className="flex-1 py-2 text-sm font-medium border border-card-border rounded-lg hover:bg-muted transition-colors">
                Cancel
              </button>
              <button
                onClick={() => { if (!title.trim()) { setError("Quiz title is required."); return; } setError(""); setStep("questions"); }}
                className="flex-1 py-2 text-sm font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-600/90 transition-colors"
              >
                Next: Add Questions
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { setError(""); setStep("info"); }}
                className="flex-1 py-2 text-sm font-medium border border-card-border rounded-lg hover:bg-muted transition-colors">
                Back
              </button>
              <button onClick={submit} disabled={saving}
                className="flex-1 py-2 text-sm font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-600/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? "Saving..." : `Save Quiz (${questions.length} Q)`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Intro Video Section ── */
function IntroVideoSection({ courseId, initialUrl, canManage }: {
  courseId: string;
  initialUrl?: string | null;
  canManage: boolean;
}) {
  const [mode, setMode] = useState<"url" | "upload">("url");
  const [urlInput, setUrlInput] = useState(initialUrl ?? "");
  const [currentUrl, setCurrentUrl] = useState(initialUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "done">("idle");
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveUrl = async (url: string) => {
    setSaving(true); setSaved(false);
    try {
      const r = await fetch(`${API_BASE}/api/courses/${courseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ introVideoUrl: url || null }),
      });
      if (r.ok) { setCurrentUrl(url); setSaved(true); setTimeout(() => setSaved(false), 3000); }
    } finally { setSaving(false); }
  };

  const uploadFile = (file: File) => {
    setUploadPhase("uploading"); setUploadError(""); setProgress(0);
    const fd = new FormData();
    fd.append("video", file);
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 90)); };
    xhr.onload = async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const { url } = JSON.parse(xhr.responseText) as { url: string };
        setProgress(100); setUploadPhase("done"); setUrlInput(url);
        await saveUrl(url);
      } else {
        setUploadError(`Upload failed (${xhr.status})`); setUploadPhase("idle");
      }
    };
    xhr.onerror = () => { setUploadError("Network error. Try again."); setUploadPhase("idle"); };
    xhr.open("POST", `${API_BASE}/api/upload/video`);
    xhr.send(fd);
  };

  return (
    <div className="mx-6 my-4 p-4 rounded-xl border border-card-border bg-card space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Play className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Course Intro Video</span>
          {currentUrl && (
            <span className="text-xs bg-green-500/15 text-green-600 px-2 py-0.5 rounded-full font-medium">✓ Set</span>
          )}
        </div>
        {currentUrl && (
          <a href={currentUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs text-primary hover:underline flex items-center gap-1">
            <Play className="w-3 h-3" /> Preview
          </a>
        )}
      </div>
      {!currentUrl && (
        <p className="text-xs text-muted-foreground">
          Add a short intro video students see before enrolling. It appears at the top of the course page in the app.
        </p>
      )}
      {canManage && (
        <>
          <div className="flex gap-2">
            <button onClick={() => setMode("url")}
              className={cn("px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors",
                mode === "url" ? "bg-primary text-white border-primary" : "border-card-border text-muted-foreground hover:text-foreground")}>
              Paste URL
            </button>
            <button onClick={() => setMode("upload")}
              className={cn("px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors",
                mode === "upload" ? "bg-primary text-white border-primary" : "border-card-border text-muted-foreground hover:text-foreground")}>
              Upload File
            </button>
          </div>
          {mode === "url" ? (
            <div className="flex gap-2">
              <input
                className="flex-1 bg-background border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="Paste MP4 or video URL..."
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
              />
              <button
                onClick={() => saveUrl(urlInput.trim())}
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-60 flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : saved ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                {saved ? "Saved!" : "Save"}
              </button>
              {currentUrl && (
                <button
                  onClick={() => { setUrlInput(""); saveUrl(""); }}
                  className="px-3 py-2 text-xs text-red-500 hover:bg-red-500/10 rounded-lg border border-card-border"
                >Remove</button>
              )}
            </div>
          ) : (
            <div>
              <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadFile(f); }} />
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) uploadFile(f); }}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors",
                  dragOver ? "border-primary bg-primary/5" : "border-card-border hover:border-primary/50"
                )}
              >
                <CloudUpload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Drop intro video here or click to browse</p>
                <p className="text-xs text-muted-foreground/60 mt-1">MP4, WebM, MOV supported</p>
              </div>
              {uploadPhase === "uploading" && (
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground"><span>Uploading…</span><span>{progress}%</span></div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} /></div>
                </div>
              )}
              {uploadError && <p className="text-xs text-red-500 mt-2">{uploadError}</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ── Main Course Content Page ── */
export default function CourseLessons() {
  const [, params] = useRoute("/courses/:id/lessons");
  const courseId = params?.id ?? "";
  const { features } = useFeatures();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<ApiLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ContentTab>("videos");
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiFetch<Course>(`/api/courses/${courseId}`),
      fetchLessons(courseId),
    ])
      .then(([c, l]) => { setCourse(c); setLessons(l); })
      .catch(() => setError("Failed to load course content."))
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (courseId) load(); }, [courseId]);

  const videoLessons = lessons.filter(l => l.type === "video");
  const pdfLessons   = lessons.filter(l => l.type === "pdf");
  const quizLessons  = lessons.filter(l => l.type === "quiz");

  const TABS: { key: ContentTab; label: string; icon: React.ElementType; color: string; count: number }[] = [
    { key: "videos",   label: "Videos",  icon: Video,         color: "text-primary",    count: videoLessons.length },
    { key: "pdfs",     label: "PDFs",    icon: FileText,      color: "text-orange-500", count: pdfLessons.length },
    { key: "quizzes",  label: "Quizzes", icon: ClipboardList, color: "text-violet-500", count: quizLessons.length },
  ];

  const handleAddVideo = async (title: string, videoUrl: string, duration: string, thumbnailUrl?: string) => {
    const lesson = await createLesson(courseId, { title, type: "video", videoUrl, duration, thumbnailUrl: thumbnailUrl ?? null });
    setLessons(prev => [...prev, lesson]);
  };

  const handleAddPDF = async (title: string, pdfUrl: string, duration: string) => {
    const lesson = await createLesson(courseId, { title, type: "pdf", pdfUrl, duration });
    setLessons(prev => [...prev, lesson]);
  };

  const handleAddQuiz = async (title: string, duration: string, questions: QuizQuestion[]) => {
    const lesson = await createLesson(courseId, { title, type: "quiz", duration, content: questions });
    setLessons(prev => [...prev, lesson]);
  };

  const handleDelete = async (lessonId: string) => {
    if (!confirm("Remove this lesson?")) return;
    setDeleting(lessonId);
    try {
      await deleteLesson(courseId, lessonId);
      setLessons(prev => prev.filter(l => l.id !== lessonId));
    } finally {
      setDeleting(null);
    }
  };

  const currentLessons = tab === "videos" ? videoLessons : tab === "pdfs" ? pdfLessons : quizLessons;
  const canManage = features.canManageLessons;

  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-card-border bg-card flex-shrink-0">
        <Link href="/courses">
          <button className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </Link>
        <BookOpen className="w-5 h-5 text-primary flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-foreground truncate">{course?.title ?? "Course Content"}</h1>
          <p className="text-xs text-muted-foreground">
            {lessons.length} lesson{lessons.length !== 1 ? "s" : ""} total
          </p>
        </div>
        {!canManage && (
          <span className="flex items-center gap-1 text-xs text-amber-500 bg-amber-500/10 px-2 py-1 rounded-full flex-shrink-0">
            <AlertCircle className="w-3 h-3" /> View only
          </span>
        )}
      </div>

      {/* Intro Video */}
      <IntroVideoSection
        courseId={courseId}
        initialUrl={course?.introVideoUrl}
        canManage={canManage}
      />

      {/* Tab bar */}
      <div className="flex items-center gap-1 px-6 pt-3 border-b border-card-border bg-background flex-shrink-0">
        {TABS.map(({ key, label, icon: Icon, color, count }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
              tab === key ? `border-current ${color}` : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
            <span className={cn("text-xs px-1.5 py-0.5 rounded-full", tab === key ? "bg-current/10" : "bg-muted text-muted-foreground")}>
              {count}
            </span>
          </button>
        ))}
        {canManage && (
          <button
            onClick={() => setActiveModal(tab === "videos" ? "video" : tab === "pdfs" ? "pdf" : "quiz")}
            className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors mb-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {tab === "videos" ? "Video" : tab === "pdfs" ? "PDF" : "Quiz"}
          </button>
        )}
      </div>

      {/* Lesson List */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
            <AlertCircle className="w-10 h-10 text-destructive opacity-60" />
            <p className="text-sm">{error}</p>
            <button onClick={load} className="text-xs text-primary underline">Retry</button>
          </div>
        ) : currentLessons.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {tab === "videos" && <Video className="w-14 h-14 mb-4 text-muted-foreground/20" />}
            {tab === "pdfs" && <FileText className="w-14 h-14 mb-4 text-muted-foreground/20" />}
            {tab === "quizzes" && <ClipboardList className="w-14 h-14 mb-4 text-muted-foreground/20" />}
            <p className="font-semibold text-muted-foreground">No {tab} in this course yet</p>
            {canManage && (
              <>
                <p className="text-sm text-muted-foreground mt-1 opacity-70">
                  Click "Add {tab === "videos" ? "Video" : tab === "pdfs" ? "PDF" : "Quiz"}" above to get started
                </p>
                <button
                  onClick={() => setActiveModal(tab === "videos" ? "video" : tab === "pdfs" ? "pdf" : "quiz")}
                  className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add {tab === "videos" ? "Video" : tab === "pdfs" ? "PDF" : "Quiz"}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {currentLessons.map((lesson, idx) => (
              <div key={lesson.id} className="flex items-center gap-3 p-4 rounded-xl border border-card-border bg-card hover:bg-card/80 transition-colors">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                  tab === "videos" ? "bg-primary/10" : tab === "pdfs" ? "bg-orange-500/10" : "bg-violet-500/10"
                )}>
                  {tab === "videos" && <Play className="w-4 h-4 text-primary" />}
                  {tab === "pdfs" && <FileText className="w-4 h-4 text-orange-500" />}
                  {tab === "quizzes" && <ClipboardList className="w-4 h-4 text-violet-500" />}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {idx + 1}. {lesson.title}
                  </p>
                  {lesson.duration && (
                    <p className="text-xs text-muted-foreground mt-0.5">{lesson.duration}</p>
                  )}
                  {tab === "videos" && lesson.videoUrl && (
                    <p className="text-xs text-primary/70 truncate mt-0.5">{lesson.videoUrl}</p>
                  )}
                  {tab === "pdfs" && lesson.pdfUrl && (
                    <p className="text-xs text-orange-500/70 truncate mt-0.5">{lesson.pdfUrl}</p>
                  )}
                </div>

                {tab === "videos" && lesson.videoUrl && (
                  <a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-primary hover:underline px-3 py-1.5 rounded-lg hover:bg-primary/10 transition-colors flex-shrink-0">
                    <Play className="w-3 h-3" /> Preview
                  </a>
                )}
                {tab === "pdfs" && lesson.pdfUrl && (
                  <a href={lesson.pdfUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-orange-500 hover:underline px-3 py-1.5 rounded-lg hover:bg-orange-500/10 transition-colors flex-shrink-0">
                    <Upload className="w-3 h-3" /> Open
                  </a>
                )}
                {tab === "quizzes" && (
                  <span className="text-xs text-violet-500 bg-violet-500/10 px-2.5 py-1 rounded-full font-medium flex-shrink-0">
                    {Array.isArray(lesson.content) ? `${(lesson.content as unknown[]).length} questions` : "Quiz"}
                  </span>
                )}

                {canManage && (
                  <button
                    onClick={() => handleDelete(lesson.id)}
                    disabled={deleting === lesson.id}
                    className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40 flex-shrink-0"
                  >
                    {deleting === lesson.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div className="px-6 py-3 border-t border-card-border bg-card/50 flex items-center gap-6 text-xs text-muted-foreground flex-shrink-0">
        <span className="flex items-center gap-1.5"><Video className="w-3.5 h-3.5 text-primary" />{videoLessons.length} videos</span>
        <span className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-orange-500" />{pdfLessons.length} PDFs</span>
        <span className="flex items-center gap-1.5"><ClipboardList className="w-3.5 h-3.5 text-violet-500" />{quizLessons.length} quizzes</span>
        <button onClick={load} className="ml-auto text-primary hover:underline text-xs flex items-center gap-1">
          <Loader2 className="w-3 h-3" /> Refresh
        </button>
      </div>

      {/* Modals */}
      {activeModal === "video" && (
        <AddVideoModal onAdd={handleAddVideo} onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "pdf" && (
        <AddPDFModal onAdd={handleAddPDF} onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "quiz" && (
        <AddQuizModal onAdd={handleAddQuiz} onClose={() => setActiveModal(null)} />
      )}
    </div>
  );
}
