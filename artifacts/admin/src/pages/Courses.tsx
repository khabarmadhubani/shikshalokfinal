import { useState, useRef } from "react";
import { useListCourses, useCreateCourse, useUpdateCourse, useDeleteCourse } from "@workspace/api-client-react";
import { getListCoursesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Pencil, Trash2, X, Star, FolderOpen, Image as ImageIcon, Upload, Loader2 as Loader2Icon, Film } from "lucide-react";
import type { Course, CreateCourseBody, UpdateCourseBody, CourseStatus } from "@workspace/api-client-react";
import { useAuth, ROLE_CAN_MANAGE } from "@/context/AuthContext";
import CourseContent from "./CourseContent";

const ADMIN_API_BASE = window.location.origin;

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-green-500/10 text-green-500",
    draft: "bg-muted text-muted-foreground",
    pending: "bg-yellow-500/10 text-yellow-500",
    rejected: "bg-red-500/10 text-red-500",
  };
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[status] ?? "bg-muted text-muted-foreground"}`}>{status}</span>;
}

function CourseModal({ course, onClose }: { course?: Course; onClose: () => void }) {
  const qc = useQueryClient();
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const thumbRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(
    (course as (Course & { thumbnailUrl?: string | null }) | undefined)?.thumbnailUrl ?? ""
  );
  const [introVideoUrl, setIntroVideoUrl] = useState<string>(
    (course as (Course & { introVideoUrl?: string | null }) | undefined)?.introVideoUrl ?? ""
  );
  const [thumbUploading, setThumbUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [form, setForm] = useState({
    title: course?.title ?? "",
    instructor: course?.instructor ?? "",
    category: course?.category ?? "Mathematics",
    description: course?.description ?? "",
    price: String(course?.price ?? 0),
    discountedPrice: String((course as (Course & { discountedPrice?: number | null }) | undefined)?.discountedPrice ?? ""),
    isFree: course?.isFree ?? false,
    isPremium: course?.isPremium ?? false,
    status: course?.status ?? "draft",
    tags: (course?.tags ?? []).join(", "),
  });

  const isEdit = !!course;

  const uploadThumbnail = async (file: File) => {
    setThumbUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${ADMIN_API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setThumbnailUrl(url);
      }
    } finally {
      setThumbUploading(false);
    }
  };

  const uploadVideo = async (file: File) => {
    setVideoUploading(true);
    try {
      const fd = new FormData();
      fd.append("video", file);
      const res = await fetch(`${ADMIN_API_BASE}/api/upload/video`, { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setIntroVideoUrl(url);
      }
    } finally {
      setVideoUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = form.tags.split(",").map(t => t.trim()).filter(Boolean);
    const discountedPrice = form.discountedPrice !== "" ? Number(form.discountedPrice) : null;
    const extraData = { thumbnailUrl: thumbnailUrl || null, introVideoUrl: introVideoUrl || null, discountedPrice };
    if (isEdit) {
      await updateCourse.mutateAsync({ id: course.id, data: { ...form, price: Number(form.price), tags, status: form.status, ...extraData } as UpdateCourseBody });
    } else {
      await createCourse.mutateAsync({ data: { ...form, price: Number(form.price), tags, ...extraData } as CreateCourseBody });
    }
    await qc.invalidateQueries({ queryKey: getListCoursesQueryKey() });
    onClose();
  };

  const categories = ["Mathematics", "Physics", "Chemistry", "Biology", "CS", "English"];
  const statuses = ["draft", "published", "pending", "rejected"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-card-border flex-shrink-0">
          <h2 className="text-base font-bold text-foreground">{isEdit ? "Edit Course" : "Create Course"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>
        <form id="admin-course-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Thumbnail Upload */}
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">Course Thumbnail</label>
            <div
              className="relative w-full h-36 rounded-xl border-2 border-dashed border-card-border overflow-hidden cursor-pointer hover:border-primary/50 transition-colors group"
              onClick={() => thumbRef.current?.click()}
            >
              {thumbnailUrl ? (
                <>
                  <img src={thumbnailUrl} alt="Course thumbnail" className="w-full h-full object-cover" />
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
                    <Loader2Icon className="w-6 h-6 text-primary animate-spin" />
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

          {/* Short Reel Video Upload */}
          <div>
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-primary" /> Short Reel Video
              <span className="font-normal text-muted-foreground/60 ml-1">(shown in student reels feed)</span>
            </label>
            {introVideoUrl ? (
              <div className="mt-1.5 rounded-xl border border-input overflow-hidden bg-black/5">
                <video src={introVideoUrl} controls className="w-full max-h-36 object-contain bg-black" />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs text-muted-foreground">Video linked ✓</span>
                  <button type="button" onClick={() => setIntroVideoUrl("")} className="text-xs text-destructive hover:underline flex items-center gap-1">
                    <X className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="mt-1.5 w-full h-20 rounded-xl border-2 border-dashed border-input flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => videoRef.current?.click()}
              >
                {videoUploading ? (
                  <><Loader2Icon className="w-5 h-5 text-primary animate-spin" /><p className="text-xs text-muted-foreground">Uploading video...</p></>
                ) : (
                  <>
                    <Film className="w-5 h-5 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">Click to upload short reel video (MP4, WebM)</p>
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

          <div>
            <label className="text-xs font-medium text-muted-foreground">Course Title</label>
            <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Instructor Name</label>
            <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.instructor} onChange={e => setForm(f => ({ ...f, instructor: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Category</label>
              <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as CourseStatus }))}>
                {statuses.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <textarea className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Price (₹)</label>
              <input type="number" min={0} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} disabled={form.isFree} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Discounted Price (₹)</label>
              <input type="number" min={0} placeholder="Leave blank for no discount" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground/50" value={form.discountedPrice} onChange={e => setForm(f => ({ ...f, discountedPrice: e.target.value }))} disabled={form.isFree} />
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isFree} onChange={e => setForm(f => ({ ...f, isFree: e.target.checked }))} className="rounded" />
              <span className="text-sm text-foreground">Free course</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPremium} onChange={e => setForm(f => ({ ...f, isPremium: e.target.checked }))} className="rounded" />
              <span className="text-sm text-foreground">Premium</span>
            </label>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Tags (comma separated)</label>
            <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="JEE, Mathematics, Calculus" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
          </div>
        </form>
        <div className="flex gap-3 px-6 py-4 border-t border-card-border flex-shrink-0">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2 text-sm font-medium border border-border rounded-lg text-foreground hover:bg-muted transition-colors">Cancel</button>
          <button type="submit" form="admin-course-form" disabled={createCourse.isPending || updateCourse.isPending || thumbUploading} className="flex-1 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {(createCourse.isPending || updateCourse.isPending) && <Loader2Icon className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Course"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Courses() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState<{ open: boolean; course?: Course }>({ open: false });
  const [contentCourse, setContentCourse] = useState<Course | null>(null);
  const qc = useQueryClient();
  const deleteCourse = useDeleteCourse();
  const { user } = useAuth();
  const canManage = ROLE_CAN_MANAGE[user?.role ?? "moderator"];

  const { data, isLoading } = useListCourses({ search: search || undefined, category: category || undefined, status: status || undefined, limit: 50 });

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this course?")) return;
    await deleteCourse.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListCoursesQueryKey() });
  };

  const categories = ["Mathematics", "Physics", "Chemistry", "Biology", "CS", "English"];

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Courses</h1>
          <p className="text-sm text-muted-foreground mt-1">{data?.total ?? 0} total courses</p>
        </div>
        {canManage && (
          <button onClick={() => setModal({ open: true })} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors">
            <Plus className="w-4 h-4" />
            Add Course
          </button>
        )}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="Search courses..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 bg-card border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 bg-card border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Course</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Category</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Students</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Rating</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Price</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Revenue</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}><td colSpan={8} className="px-4 py-3"><div className="h-8 bg-muted rounded animate-pulse" /></td></tr>
                ))
              ) : data?.courses.map(course => (
                <tr key={course.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-7 rounded overflow-hidden bg-muted flex-shrink-0">
                        {(course as Course & { thumbnailUrl?: string | null }).thumbnailUrl ? (
                          <img src={(course as Course & { thumbnailUrl?: string | null }).thumbnailUrl!} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-foreground max-w-44 truncate">{course.title}</p>
                        <p className="text-xs text-muted-foreground">{course.instructor} · {course.lessonsCount} lessons</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{course.category}</span></td>
                  <td className="px-4 py-3"><StatusBadge status={course.status} /></td>
                  <td className="px-4 py-3 text-foreground">{course.studentsCount.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    {course.rating > 0 ? (
                      <span className="flex items-center gap-1 text-yellow-500 font-medium text-xs">
                        <Star className="w-3 h-3 fill-yellow-500" />{course.rating.toFixed(1)}
                      </span>
                    ) : <span className="text-muted-foreground text-xs">-</span>}
                  </td>
                  <td className="px-4 py-3">
                    {course.isFree ? (
                      <span className="text-green-500 text-xs font-medium">Free</span>
                    ) : (course as Course & { discountedPrice?: number | null }).discountedPrice ? (
                      <span className="flex flex-col">
                        <span className="text-foreground text-xs font-medium">₹{(course as Course & { discountedPrice?: number | null }).discountedPrice!.toLocaleString()}</span>
                        <span className="text-muted-foreground text-xs line-through">₹{course.price.toLocaleString()}</span>
                      </span>
                    ) : (
                      <span className="text-foreground">₹{course.price.toLocaleString()}</span>
                    )}
                    {course.isPremium && <span className="ml-1 text-xs bg-yellow-500/10 text-yellow-500 px-1.5 py-0.5 rounded font-medium">PRO</span>}
                  </td>
                  <td className="px-4 py-3 text-foreground">₹{course.revenue.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setContentCourse(course)}
                        title="Manage Content"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                      </button>
                      {canManage && (
                        <>
                          <button onClick={() => setModal({ open: true, course })} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleDelete(course.id)} className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal.open && <CourseModal course={modal.course} onClose={() => setModal({ open: false })} />}
      {contentCourse && <CourseContent course={contentCourse} onClose={() => setContentCourse(null)} />}
    </div>
  );
}
