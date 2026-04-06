import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";
import { apiFetch, API_BASE } from "@/lib/api";
import {
  BookOpen, Plus, Search, Users, Star, Clock, Pencil, Trash2,
  Video, ChevronRight, X, Loader2, AlertCircle, DollarSign,
  Image as ImageIcon, Upload, Heart, Play, Film, Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface Course {
  id: string;
  title: string;
  instructor: string;
  category: string;
  status: string;
  rating: number;
  studentsCount: number;
  lessonsCount: number;
  duration: string;
  price: number;
  discountedPrice?: number | null;
  isFree: boolean;
  isPremium: boolean;
  description: string;
  revenue: number;
  tags: string[];
  thumbnailUrl?: string | null;
  introVideoUrl?: string | null;
  reelsViewCount?: number;
  likesCount?: number;
}

const CATEGORIES = ["Mathematics", "Science", "History", "English", "Physics", "Chemistry", "Biology", "Computer Science", "Economics", "Other"];
const STATUSES = ["draft", "published", "archived"];

function CourseForm({
  initial,
  onSubmit,
  onClose,
  loading,
}: {
  initial?: Partial<Course>;
  onSubmit: (data: Record<string, unknown>) => void;
  onClose: () => void;
  loading: boolean;
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    category: initial?.category ?? CATEGORIES[0],
    description: initial?.description ?? "",
    price: String(initial?.price ?? 0),
    discountedPrice: String((initial as (Partial<Course> & { discountedPrice?: number | null }) | undefined)?.discountedPrice ?? ""),
    isFree: initial?.isFree ?? true,
    isPremium: initial?.isPremium ?? false,
    status: initial?.status ?? "draft",
    duration: initial?.duration ?? "",
    tags: initial?.tags?.join(", ") ?? "",
  });
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(initial?.thumbnailUrl ?? "");
  const [thumbUploading, setThumbUploading] = useState(false);
  const thumbRef = useRef<HTMLInputElement>(null);
  const [introVideoUrl, setIntroVideoUrl] = useState<string>(initial?.introVideoUrl ?? "");
  const [videoUploading, setVideoUploading] = useState(false);
  const videoRef = useRef<HTMLInputElement>(null);

  const uploadVideo = async (file: File) => {
    setVideoUploading(true);
    try {
      const fd = new FormData();
      fd.append("video", file);
      const res = await fetch(`${API_BASE}/api/upload/video`, { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setIntroVideoUrl(url);
      }
    } finally {
      setVideoUploading(false);
    }
  };

  function handleChange(field: string, value: unknown) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  const uploadThumbnail = async (file: File) => {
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

  const FORM_ID = "course-form-modal";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      title: form.title,
      category: form.category,
      description: form.description,
      price: Number(form.price) || 0,
      discountedPrice: form.discountedPrice !== "" ? Number(form.discountedPrice) : null,
      isFree: form.isFree,
      isPremium: form.isPremium,
      status: form.status,
      duration: form.duration,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      thumbnailUrl: thumbnailUrl || null,
      introVideoUrl: introVideoUrl || null,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card border border-card-border rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-card-border flex-shrink-0">
          <h2 className="font-semibold text-foreground">{initial?.id ? "Edit Course" : "Create New Course"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form id={FORM_ID} onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Thumbnail Upload */}
          <div className="space-y-1.5">
            <Label>Course Thumbnail</Label>
            <div
              className="relative w-full h-36 rounded-xl border-2 border-dashed border-card-border overflow-hidden cursor-pointer hover:border-primary/50 transition-colors group"
              onClick={() => thumbRef.current?.click()}
            >
              {thumbnailUrl ? (
                <>
                  <img src={thumbnailUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <p className="text-white text-xs font-semibold flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Change Thumbnail
                    </p>
                  </div>
                  <button
                    type="button"
                    className="absolute top-2 right-2 w-6 h-6 bg-black/60 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-colors"
                    onClick={e => { e.stopPropagation(); setThumbnailUrl(""); }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                  {thumbUploading ? (
                    <Loader2 className="w-6 h-6 text-primary animate-spin" />
                  ) : (
                    <>
                      <ImageIcon className="w-8 h-8 text-muted-foreground/40" />
                      <p className="text-xs text-muted-foreground">Click to upload thumbnail</p>
                      <p className="text-xs text-muted-foreground/60">JPG, PNG, WebP (max 10 MB)</p>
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
              Recommended: <strong className="text-muted-foreground">1280 × 720 px</strong> (16:9 ratio) — JPG or PNG, max 10 MB. Images outside this ratio will be cropped in cards.
            </p>
          </div>

          {/* Short Video / Reel Upload */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-primary" /> Short Reel Video
              <span className="text-xs text-muted-foreground font-normal ml-1">(shown in student reels feed)</span>
            </Label>
            {introVideoUrl ? (
              <div className="rounded-xl border border-card-border overflow-hidden bg-black/5">
                <video src={introVideoUrl} controls className="w-full max-h-40 object-contain bg-black" />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs text-muted-foreground truncate flex-1 mr-2">Video linked ✓</span>
                  <button
                    type="button"
                    className="text-xs text-destructive hover:underline flex items-center gap-1"
                    onClick={() => setIntroVideoUrl("")}
                  >
                    <X className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="w-full h-24 rounded-xl border-2 border-dashed border-card-border flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => videoRef.current?.click()}
              >
                {videoUploading ? (
                  <><Loader2 className="w-5 h-5 text-primary animate-spin" /><p className="text-xs text-muted-foreground">Uploading video...</p></>
                ) : (
                  <>
                    <Film className="w-6 h-6 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">Click to upload short reel video</p>
                    <p className="text-xs text-muted-foreground/60">MP4, WebM (max 200 MB)</p>
                  </>
                )}
              </div>
            )}
            <input
              ref={videoRef}
              type="file"
              accept="video/mp4,video/webm,video/ogg,video/quicktime"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadVideo(f); }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title">Course Title *</Label>
            <Input id="title" value={form.title} onChange={e => handleChange("title", e.target.value)} placeholder="e.g. Complete Mathematics for JEE" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={form.category}
                onChange={e => handleChange("category", e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                value={form.status}
                onChange={e => handleChange("status", e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              value={form.description}
              onChange={e => handleChange("description", e.target.value)}
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
              placeholder="Describe what students will learn..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price">Price (₹)</Label>
              <Input
                id="price"
                type="number"
                value={form.price}
                onChange={e => handleChange("price", e.target.value)}
                min={0}
                placeholder="0"
                disabled={form.isFree}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="discountedPrice">Discounted Price (₹)</Label>
              <Input
                id="discountedPrice"
                type="number"
                value={form.discountedPrice}
                onChange={e => handleChange("discountedPrice", e.target.value)}
                min={0}
                placeholder="Leave blank if none"
                disabled={form.isFree}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="duration">Duration</Label>
            <Input id="duration" value={form.duration} onChange={e => handleChange("duration", e.target.value)} placeholder="e.g. 20h 30m" />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFree}
                onChange={e => handleChange("isFree", e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm">Free Course</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPremium}
                onChange={e => handleChange("isPremium", e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm">Premium</span>
            </label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input id="tags" value={form.tags} onChange={e => handleChange("tags", e.target.value)} placeholder="JEE, Mathematics, Calculus" />
          </div>
        </form>
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-card-border flex-shrink-0">
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button type="submit" form="course-form-modal" disabled={loading || thumbUploading} className="gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {initial?.id ? "Save Changes" : "Create Course"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function MyCourses() {
  const { user } = useAuth();
  const { features } = useFeatures();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const eduId = user?.educatorId ?? user?.id;

  const { data, isLoading } = useQuery({
    queryKey: ["educator-courses", eduId],
    queryFn: () => apiFetch<{ courses: Course[]; total: number }>(`/api/educator/courses?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
  });

  const courses = data?.courses ?? [];
  const filtered = courses.filter(c =>
    search === "" ||
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  const createMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch(`/api/educator/courses`, {
        method: "POST",
        body: JSON.stringify({ ...body, educatorId: Number(eduId), instructor: `${user?.name} ${user?.lastName}`.trim() }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["educator-courses"] });
      setShowCreate(false);
      toast({ title: "Course created", description: "Your new course is now in draft." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      apiFetch(`/api/courses/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["educator-courses"] });
      setEditCourse(null);
      toast({ title: "Course updated" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/courses/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["educator-courses"] });
      setDeleteId(null);
      toast({ title: "Course deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Courses</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create, edit and manage your course catalog.</p>
        </div>
        {features.canCreateCourses && (
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            New Course
          </Button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search courses..."
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <BookOpen className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="font-medium text-muted-foreground">
            {search ? "No courses match your search" : "No courses yet"}
          </p>
          {!search && features.canCreateCourses && (
            <Button onClick={() => setShowCreate(true)} size="sm" className="mt-4 gap-2">
              <Plus className="w-4 h-4" /> Create your first course
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(c => (
            <div key={c.id} className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <div className="relative h-28 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center overflow-hidden">
                {c.thumbnailUrl ? (
                  <img src={c.thumbnailUrl} alt={c.title} className="w-full h-full object-cover" />
                ) : (
                  <Video className="w-10 h-10 text-primary/50" />
                )}
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-foreground line-clamp-2">{c.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{c.category}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                    c.status === "published" ? "bg-emerald-100 text-emerald-700" :
                    c.status === "draft" ? "bg-amber-100 text-amber-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {c.status}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" />{c.studentsCount}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{c.lessonsCount} lessons</span>
                  {c.rating > 0 && (
                    <span className="flex items-center gap-1 text-amber-600">
                      <Star className="w-3 h-3 fill-amber-500 stroke-none" />{c.rating.toFixed(1)}
                    </span>
                  )}
                  <span className="ml-auto flex items-center gap-1">
                    {c.isFree ? (
                      <span className="text-emerald-600 font-medium">Free</span>
                    ) : c.discountedPrice ? (
                      <>
                        <span className="text-primary font-medium">₹{c.discountedPrice.toLocaleString()}</span>
                        <span className="text-muted-foreground/60 line-through">₹{c.price.toLocaleString()}</span>
                      </>
                    ) : (
                      <span className="text-foreground font-medium">₹{c.price.toLocaleString()}</span>
                    )}
                  </span>
                </div>

                {/* Reel analytics row */}
                <div className="flex items-center gap-3 text-xs">
                  {c.introVideoUrl ? (
                    <span className="flex items-center gap-1 text-primary font-medium">
                      <Film className="w-3 h-3" /> Reel linked
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-muted-foreground/60">
                      <Film className="w-3 h-3" /> No reel
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Play className="w-3 h-3" />{(c.reelsViewCount ?? 0).toLocaleString()} views
                  </span>
                  <span className="flex items-center gap-1 text-rose-500">
                    <Heart className="w-3 h-3" />{(c.likesCount ?? 0).toLocaleString()} likes
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-card-border">
                  <Link href={`/courses/${c.id}/lessons`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                      <Video className="w-3 h-3" /> Lessons
                      <ChevronRight className="w-3 h-3 ml-auto" />
                    </Button>
                  </Link>
                  {features.canEditCourses && (
                    <Button variant="outline" size="icon" className="w-8 h-8 flex-shrink-0" onClick={() => setEditCourse(c)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {features.canDeleteCourses && (
                    <Button variant="outline" size="icon" className="w-8 h-8 flex-shrink-0 text-destructive hover:text-destructive" onClick={() => setDeleteId(c.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CourseForm
          onSubmit={data => createMutation.mutate(data)}
          onClose={() => setShowCreate(false)}
          loading={createMutation.isPending}
        />
      )}

      {editCourse && (
        <CourseForm
          initial={editCourse}
          onSubmit={data => updateMutation.mutate({ id: editCourse.id, body: data })}
          onClose={() => setEditCourse(null)}
          loading={updateMutation.isPending}
        />
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-card-border rounded-xl w-full max-w-sm shadow-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Delete Course?</p>
                <p className="text-sm text-muted-foreground">This cannot be undone. All lessons will be removed.</p>
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <Button variant="outline" onClick={() => setDeleteId(null)} disabled={deleteMutation.isPending}>Cancel</Button>
              <Button variant="destructive" onClick={() => deleteMutation.mutate(deleteId!)} disabled={deleteMutation.isPending} className="gap-2">
                {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
