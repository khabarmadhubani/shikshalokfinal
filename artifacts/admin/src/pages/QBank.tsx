import { useState, useEffect, useRef } from "react";
import {
  BookMarked, Plus, Pencil, Trash2, X, Search, Upload, ChevronDown,
  BarChart3, BookOpen, ClipboardCheck, CheckCircle2, AlertCircle,
  HelpCircle, RefreshCw, FolderTree, ImageIcon,
} from "lucide-react";
import { useAuth, ROLE_CAN_MANAGE } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const API = "/api/qbank";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Subject {
  id: string; name: string; icon: string; description?: string;
  color: string; totalQuestions: number; status: string;
}

interface SubCategory {
  id: string; subjectId: string; name: string; icon: string;
  description?: string; color: string; totalQuestions: number; status: string;
}

interface Question {
  id: string; subjectId: string; subCategoryId?: string | null; questionText: string;
  options: string[]; correctIndex: number; explanation?: string;
  difficulty: string; isDaily: boolean; imageUrl?: string | null;
  attemptCount: number; correctCount: number;
}

interface Quiz {
  id: string; subjectId: string; title: string;
  questionIds: number[]; questionCount: number; timer: number;
  difficulty: string; status: string; attemptCount: number;
}

interface Analytics {
  totalSubjects: number; totalQuestions: number; totalAttempts: number; avgScore: number;
  subjectStats: { id: string; name: string; totalQuestions: number; attempts: number; avgScore: number }[];
  hardestQuestions: { id: string; questionText: string; attemptCount: number; correctCount: number; accuracy: number }[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function DiffBadge({ d }: { d: string }) {
  const map: Record<string, string> = { easy: "bg-green-500/15 text-green-600", medium: "bg-yellow-500/15 text-yellow-600", hard: "bg-red-500/15 text-red-600", mixed: "bg-purple-500/15 text-purple-600" };
  return <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", map[d] ?? "bg-muted text-muted-foreground")}>{d}</span>;
}

function StatusBadge({ s }: { s: string }) {
  return <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", s === "active" ? "bg-green-500/15 text-green-600" : "bg-muted text-muted-foreground")}>{s}</span>;
}

async function apiFetch<T>(url: string, opts?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...opts, headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) } });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

// ── Subject Dialog ─────────────────────────────────────────────────────────────

function SubjectDialog({ subject, subjects: _s, onSave, onClose }: { subject?: Subject | null; subjects: Subject[]; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: subject?.name ?? "", icon: subject?.icon ?? "📚", description: subject?.description ?? "", color: subject?.color ?? "#6366f1" });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }));
  const save = async () => {
    if (!form.name) return;
    setSaving(true);
    try {
      if (subject) await apiFetch(`${API}/subjects/${subject.id}`, { method: "PUT", body: JSON.stringify(form) });
      else await apiFetch(`${API}/subjects`, { method: "POST", body: JSON.stringify(form) });
      onSave();
    } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold">{subject ? "Edit Subject" : "New Subject"}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground">Name *</label>
              <input value={form.name} onChange={set("name")} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="e.g. Mathematics" />
            </div>
            <div className="w-24">
              <label className="text-xs font-medium text-muted-foreground">Icon</label>
              <input value={form.icon} onChange={set("icon")} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background text-center" placeholder="📚" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Color</label>
            <div className="mt-1 flex gap-2 items-center">
              <input type="color" value={form.color} onChange={set("color")} className="h-9 w-12 rounded border cursor-pointer" />
              <input value={form.color} onChange={set("color")} className="flex-1 px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <textarea value={form.description} onChange={set("description")} rows={2} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background resize-none" placeholder="Short description..." />
          </div>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border hover:bg-muted">Cancel</button>
          <button onClick={save} disabled={saving || !form.name} className="px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

// ── Sub-Category Dialog ────────────────────────────────────────────────────────

function SubCategoryDialog({ subCat, subjects, onSave, onClose }: { subCat?: SubCategory | null; subjects: Subject[]; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState({
    subjectId: subCat?.subjectId ?? (subjects[0]?.id ?? ""),
    name: subCat?.name ?? "",
    icon: subCat?.icon ?? "📁",
    description: subCat?.description ?? "",
    color: subCat?.color ?? "#6366f1",
  });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));
  const save = async () => {
    if (!form.subjectId || !form.name) return;
    setSaving(true);
    try {
      if (subCat) await apiFetch(`${API}/sub-categories/${subCat.id}`, { method: "PUT", body: JSON.stringify(form) });
      else await apiFetch(`${API}/sub-categories`, { method: "POST", body: JSON.stringify(form) });
      onSave();
    } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold">{subCat ? "Edit Sub-Category" : "New Sub-Category"}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Parent Subject *</label>
            <select value={form.subjectId} onChange={set("subjectId")} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background">
              {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
            </select>
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground">Name *</label>
              <input value={form.name} onChange={set("name")} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="e.g. Algebra" />
            </div>
            <div className="w-24">
              <label className="text-xs font-medium text-muted-foreground">Icon</label>
              <input value={form.icon} onChange={set("icon")} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background text-center" placeholder="📁" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Color</label>
            <div className="mt-1 flex gap-2 items-center">
              <input type="color" value={form.color} onChange={set("color")} className="h-9 w-12 rounded border cursor-pointer" />
              <input value={form.color} onChange={set("color")} className="flex-1 px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <textarea value={form.description} onChange={set("description")} rows={2} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background resize-none" placeholder="Short description…" />
          </div>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border hover:bg-muted">Cancel</button>
          <button onClick={save} disabled={saving || !form.name} className="px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

// ── Question Dialog ────────────────────────────────────────────────────────────

function QuestionDialog({ question, subjects, subCategories, onSave, onClose }: { question?: Question | null; subjects: Subject[]; subCategories: SubCategory[]; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState({
    subjectId:    question?.subjectId    ?? (subjects[0]?.id ?? ""),
    subCategoryId: question?.subCategoryId ?? "",
    questionText: question?.questionText ?? "",
    options:      question?.options?.length ? question.options : ["", "", "", ""],
    correctIndex: question?.correctIndex ?? 0,
    explanation:  question?.explanation  ?? "",
    difficulty:   question?.difficulty   ?? "medium",
    isDaily:      question?.isDaily      ?? false,
    imageUrl:     question?.imageUrl     ?? null as string | null,
  });
  const [saving,        setSaving]        = useState(false);
  const [imgUploading,  setImgUploading]  = useState(false);
  const [imgError,      setImgError]      = useState("");
  const imgInputRef = useRef<HTMLInputElement>(null);

  const filteredSubCats = subCategories.filter(sc => sc.subjectId === form.subjectId);

  const setOpt = (i: number, v: string) =>
    setForm(f => { const opts = [...f.options]; opts[i] = v; return { ...f, options: opts }; });

  const addOption = () => {
    if (form.options.length >= 6) return;
    setForm(f => ({ ...f, options: [...f.options, ""] }));
  };

  const removeOption = (i: number) => {
    if (form.options.length <= 2) return;
    setForm(f => {
      const opts = f.options.filter((_, idx) => idx !== i);
      const ci = f.correctIndex >= opts.length ? opts.length - 1 : f.correctIndex === i ? 0 : f.correctIndex > i ? f.correctIndex - 1 : f.correctIndex;
      return { ...f, options: opts, correctIndex: ci };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgError("");
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setImgError("Only JPG, PNG, WebP, or GIF images are allowed."); return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setImgError("Image must be smaller than 2 MB."); return;
    }
    setImgUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/upload/image", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      const data: { url: string } = await res.json();
      setForm(f => ({ ...f, imageUrl: data.url }));
    } catch {
      setImgError("Upload failed. Please try again.");
    } finally {
      setImgUploading(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  };

  const isFormValid = !!(
    form.subjectId && form.subCategoryId && form.questionText.trim() &&
    form.options.length >= 2 && form.options.every(o => o.trim()) &&
    form.explanation.trim()
  );

  const save = async () => {
    if (!isFormValid) return;
    setSaving(true);
    try {
      const payload = { ...form, subCategoryId: form.subCategoryId || null };
      if (question) await apiFetch(`${API}/questions/${question.id}`, { method: "PUT", body: JSON.stringify(payload) });
      else          await apiFetch(`${API}/questions`,                { method: "POST", body: JSON.stringify(payload) });
      onSave();
    } finally { setSaving(false); }
  };

  const Section = ({ title }: { title: string }) => (
    <div className="flex items-center gap-2 pt-1">
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{title}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b shrink-0">
          <h2 className="font-semibold text-base">{question ? "Edit Question" : "New Question"}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-4 space-y-4">

          {/* ── Classification ── */}
          <Section title="Classification" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Subject *</label>
              <select value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: e.target.value, subCategoryId: "" }))} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background">
                {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Sub-Category *</label>
              <select value={form.subCategoryId} onChange={e => setForm(f => ({ ...f, subCategoryId: e.target.value }))} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background" disabled={filteredSubCats.length === 0}>
                <option value="">— None —</option>
                {filteredSubCats.map(sc => <option key={sc.id} value={sc.id}>{sc.icon} {sc.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Difficulty *</label>
              <select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background">
                {["easy", "medium", "hard"].map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-3 cursor-pointer px-3 py-2 mt-1 border rounded-lg hover:bg-muted/50 select-none">
                <div onClick={() => setForm(f => ({ ...f, isDaily: !f.isDaily }))} className={cn("w-9 h-5 rounded-full transition-colors shrink-0", form.isDaily ? "bg-primary" : "bg-muted-foreground/30")}>
                  <div className={cn("w-4 h-4 bg-white rounded-full mt-0.5 shadow transition-transform", form.isDaily ? "translate-x-4" : "translate-x-0.5")} />
                </div>
                <span className="text-sm font-medium">Daily Question</span>
              </label>
            </div>
          </div>

          {/* ── Question Text ── */}
          <Section title="Question *" />
          <div>
            <textarea value={form.questionText} onChange={e => setForm(f => ({ ...f, questionText: e.target.value }))} rows={3} className="w-full px-3 py-2 text-sm border rounded-lg bg-background resize-none" placeholder="Enter question text…" />
          </div>

          {/* ── Options ── */}
          <Section title="Answer Options *" />
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Click the circle to mark the correct answer. Min 2, max 6 options.</p>
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <button onClick={() => setForm(f => ({ ...f, correctIndex: i }))} className={cn("w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors", form.correctIndex === i ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground hover:border-primary")}>
                  {form.correctIndex === i && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
                <span className={cn("text-xs font-bold w-5 shrink-0 text-center", form.correctIndex === i ? "text-primary" : "text-muted-foreground")}>
                  {String.fromCharCode(65 + i)}
                </span>
                <input value={opt} onChange={e => setOpt(i, e.target.value)} className={cn("flex-1 px-3 py-2 text-sm border rounded-lg bg-background transition-colors", form.correctIndex === i && "border-primary/50 bg-primary/5")} placeholder={`Option ${String.fromCharCode(65 + i)}`} />
                {form.options.length > 2 && (
                  <button onClick={() => removeOption(i)} className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {form.options.length < 6 && (
              <button onClick={addOption} className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 mt-1 px-1">
                <Plus className="h-3.5 w-3.5" /> Add Option
              </button>
            )}
          </div>

          {/* ── Explanation ── */}
          <Section title="Explanation *" />
          <textarea value={form.explanation} onChange={e => setForm(f => ({ ...f, explanation: e.target.value }))} rows={2} className="w-full px-3 py-2 text-sm border rounded-lg bg-background resize-none" placeholder="Explain the correct answer (shown after attempt)…" />

          {/* ── Question Image ── */}
          <Section title="Question Image" />
          <div className="space-y-2">
            <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground flex items-center gap-1.5"><ImageIcon className="h-3.5 w-3.5" /> Image Guidelines</p>
              <ul className="list-disc list-inside space-y-0.5 pl-1">
                <li><strong>Formats:</strong> JPG, PNG, WebP, GIF</li>
                <li><strong>Max size:</strong> 2 MB</li>
                <li><strong>Recommended:</strong> 800 × 600 px or smaller</li>
                <li><strong>Aspect ratio:</strong> 4:3 or 16:9 works best</li>
              </ul>
            </div>

            {form.imageUrl ? (
              <div className="relative group rounded-lg overflow-hidden border bg-muted/20">
                <img src={form.imageUrl?.startsWith("http") ? form.imageUrl : `/api/storage${form.imageUrl}`} alt="Question" className="w-full max-h-48 object-contain" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-3">
                  <button onClick={() => imgInputRef.current?.click()} className="px-3 py-1.5 bg-white text-xs font-medium rounded-lg hover:bg-gray-100">Replace</button>
                  <button onClick={() => setForm(f => ({ ...f, imageUrl: null }))} className="px-3 py-1.5 bg-red-500 text-white text-xs font-medium rounded-lg hover:bg-red-600">Remove</button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => imgInputRef.current?.click()}
                disabled={imgUploading}
                className="w-full border-2 border-dashed rounded-lg p-6 flex flex-col items-center gap-2 hover:bg-muted/50 hover:border-primary/40 transition disabled:opacity-60"
              >
                {imgUploading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-muted-foreground">Uploading…</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Click to upload image</span>
                    <span className="text-xs text-muted-foreground/70">JPG, PNG, WebP, GIF · Max 2 MB</span>
                  </>
                )}
              </button>
            )}
            <input ref={imgInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleImageUpload} />
            {imgError && <p className="text-xs text-red-500 flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{imgError}</p>}
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 p-4 border-t shrink-0 bg-card">
          <p className="text-xs text-muted-foreground">* Required fields</p>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border hover:bg-muted">Cancel</button>
            <button onClick={save} disabled={saving || !isFormValid} className="px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {saving ? "Saving…" : question ? "Update Question" : "Add Question"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Quiz Dialog ────────────────────────────────────────────────────────────────

function QuizDialog({ quiz, subjects, defaultSubjectId, onSave, onClose }: { quiz?: Quiz | null; subjects: Subject[]; defaultSubjectId?: string; onSave: () => void; onClose: () => void }) {
  const lockedSubject = defaultSubjectId && !quiz;
  const [form, setForm] = useState({ subjectId: quiz?.subjectId ?? defaultSubjectId ?? (subjects[0]?.id ?? ""), title: quiz?.title ?? "", questionCount: quiz?.questionCount ?? 10, timer: quiz?.timer ?? 30, difficulty: quiz?.difficulty ?? "mixed" });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!form.subjectId || !form.title) return;
    setSaving(true);
    try {
      if (quiz) await apiFetch(`${API}/quizzes/${quiz.id}`, { method: "PUT", body: JSON.stringify(form) });
      else await apiFetch(`${API}/quizzes`, { method: "POST", body: JSON.stringify(form) });
      onSave();
    } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold">{quiz ? "Edit Quiz" : "New Quiz Set"}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Subject *</label>
            {lockedSubject ? (
              <div className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-muted text-muted-foreground">
                {subjects.find(s => s.id === form.subjectId)?.icon} {subjects.find(s => s.id === form.subjectId)?.name}
              </div>
            ) : (
              <select value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background">
                {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
              </select>
            )}
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Quiz Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="e.g. Daily Math Challenge" />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground">Questions</label>
              <input type="number" value={form.questionCount} onChange={e => setForm(f => ({ ...f, questionCount: Number(e.target.value) }))} min={1} max={100} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground">Timer (mins)</label>
              <input type="number" value={form.timer} onChange={e => setForm(f => ({ ...f, timer: Number(e.target.value) }))} min={1} max={180} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Difficulty</label>
            <select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background">
              {["easy", "medium", "hard", "mixed"].map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border hover:bg-muted">Cancel</button>
          <button onClick={save} disabled={saving || !form.title} className="px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

// ── Bulk Upload Dialog ─────────────────────────────────────────────────────────

function BulkUploadDialog({ subjects, onSave, onClose }: { subjects: Subject[]; onSave: () => void; onClose: () => void }) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [csv, setCsv] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCsv(ev.target?.result as string ?? "");
    reader.readAsText(file);
  };

  const upload = async () => {
    setError("");
    if (!csv || !subjectId) { setError("Select a subject and provide CSV data."); return; }
    const lines = csv.trim().split("\n").filter(l => l.trim());
    const isHeader = lines[0]?.toLowerCase().includes("question") || lines[0]?.toLowerCase().includes("option");
    const dataLines = isHeader ? lines.slice(1) : lines;
    const questions = dataLines.map(line => {
      const cols = line.split(",").map(c => c.trim().replace(/^"|"$/g, ""));
      return { subjectId, questionText: cols[0] ?? "", options: [cols[1] ?? "", cols[2] ?? "", cols[3] ?? "", cols[4] ?? ""], correctIndex: Number(cols[5] ?? 0), explanation: cols[6] ?? "", difficulty: cols[7] ?? "medium" };
    }).filter(q => q.questionText && q.options.every(o => o));
    if (!questions.length) { setError("No valid questions found. Format: Question,A,B,C,D,CorrectIndex(0-3),Explanation,Difficulty"); return; }
    setSaving(true);
    try {
      await apiFetch(`${API}/questions/bulk`, { method: "POST", body: JSON.stringify({ questions }) });
      onSave();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold flex items-center gap-2"><Upload className="h-4 w-4" /> Bulk Upload Questions</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Subject</label>
            <select value={subjectId} onChange={e => setSubjectId(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background">
              {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
            </select>
          </div>
          <div className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:bg-muted/50 transition" onClick={() => fileRef.current?.click()}>
            <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Click to upload CSV / Excel file</p>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls,.txt" className="hidden" onChange={handleFile} />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Or paste CSV directly</label>
            <textarea value={csv} onChange={e => setCsv(e.target.value)} rows={5} className="mt-1 w-full px-3 py-2 text-sm border rounded-lg bg-background font-mono resize-none" placeholder={"Question,OptionA,OptionB,OptionC,OptionD,CorrectIndex,Explanation,Difficulty\nWhat is 2+2?,3,4,5,6,1,Two plus two equals four,easy"} />
          </div>
          {error && <p className="text-xs text-red-500 flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
          <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <strong>CSV Format:</strong> Question, Option A, Option B, Option C, Option D, Correct Index (0-3), Explanation, Difficulty (easy/medium/hard)
          </div>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border hover:bg-muted">Cancel</button>
          <button onClick={upload} disabled={saving || !csv} className="px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{saving ? "Uploading…" : "Upload"}</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function QBank() {
  const { user } = useAuth();
  const canManage = user && ROLE_CAN_MANAGE[user.role];

  // ── Navigation state ────────────────────────────────────────────────────────
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedSubCat,  setSelectedSubCat]  = useState<SubCategory | null>(null);
  const [innerTab, setInnerTab] = useState<"subcategories" | "questions" | "analytics">("subcategories");

  // ── Data ────────────────────────────────────────────────────────────────────
  const [subjects,      setSubjects]      = useState<Subject[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [questions,     setQuestions]     = useState<Question[]>([]);
  const [analytics,     setAnalytics]     = useState<Analytics | null>(null);
  const [loading,       setLoading]       = useState(false);

  // ── Filters ─────────────────────────────────────────────────────────────────
  const [search,           setSearch]           = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("");

  // ── Dialogs ─────────────────────────────────────────────────────────────────
  const [editSubject,  setEditSubject]  = useState<Subject | null | undefined>(undefined);
  const [editSubCat,   setEditSubCat]   = useState<SubCategory | null | undefined>(undefined);
  const [editQuestion, setEditQuestion] = useState<Question | null | undefined>(undefined);
  const [editQuiz,     setEditQuiz]     = useState<Quiz | null | undefined>(undefined);
  const [showBulk,     setShowBulk]     = useState(false);

  // ── Loaders ─────────────────────────────────────────────────────────────────
  const loadSubjects = async () => {
    try { const d = await apiFetch<{ subjects: Subject[] }>(`${API}/subjects`); setSubjects(d.subjects); }
    catch { /* ignore */ }
  };

  const loadSubCategories = async (subjectId: string) => {
    setLoading(true);
    try {
      const d = await apiFetch<{ subCategories: SubCategory[] }>(`${API}/sub-categories?subjectId=${subjectId}`);
      setSubCategories(d.subCategories);
    } catch { /* ignore */ } finally { setLoading(false); }
  };

  const loadQuestions = async (subjectId: string, subCatId?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ subjectId });
      if (subCatId) params.set("subCategoryId", subCatId);
      if (filterDifficulty) params.set("difficulty", filterDifficulty);
      const d = await apiFetch<{ questions: Question[] }>(`${API}/questions?${params}`);
      setQuestions(d.questions);
    } catch { /* ignore */ } finally { setLoading(false); }
  };

  const loadAnalytics = async () => {
    setLoading(true);
    try { const d = await apiFetch<Analytics>(`${API}/analytics`); setAnalytics(d); }
    catch { /* ignore */ } finally { setLoading(false); }
  };

  // ── On mount: load subjects ─────────────────────────────────────────────────
  useEffect(() => { loadSubjects(); }, []);

  // ── When entering a subject, reload scoped data ─────────────────────────────
  useEffect(() => {
    if (!selectedSubject) return;
    setSubCategories([]); setQuestions([]); setAnalytics(null);
    setSelectedSubCat(null);
    setInnerTab("subcategories");
    loadSubCategories(selectedSubject.id);
  }, [selectedSubject?.id]);

  // ── Inner tab changes ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedSubject) return;
    if (innerTab === "subcategories") loadSubCategories(selectedSubject.id);
    if (innerTab === "questions")     loadQuestions(selectedSubject.id, selectedSubCat?.id);
    if (innerTab === "analytics")     loadAnalytics();
  }, [innerTab, filterDifficulty]);

  // ── When sub-cat is selected, switch to questions and reload ────────────────
  const drillIntoSubCat = (sc: SubCategory) => {
    setSelectedSubCat(sc);
    setInnerTab("questions");
    if (selectedSubject) loadQuestions(selectedSubject.id, sc.id);
  };

  const clearSubCat = () => {
    setSelectedSubCat(null);
    if (selectedSubject) loadQuestions(selectedSubject.id);
  };

  // ── Back navigation ─────────────────────────────────────────────────────────
  const goBack = () => {
    if (selectedSubCat) { clearSubCat(); setInnerTab("questions"); return; }
    setSelectedSubject(null);
    setSubCategories([]); setQuestions([]); setAnalytics(null);
  };

  // ── Delete helpers ──────────────────────────────────────────────────────────
  const deleteSubject = async (id: string) => {
    if (!confirm("Delete this subject and all its questions?")) return;
    await apiFetch(`${API}/subjects/${id}`, { method: "DELETE" });
    loadSubjects();
  };
  const deleteSubCatItem = async (id: string) => {
    if (!confirm("Delete this sub-category?")) return;
    await apiFetch(`${API}/sub-categories/${id}`, { method: "DELETE" });
    if (selectedSubject) loadSubCategories(selectedSubject.id);
  };
  const deleteQuestion = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    await apiFetch(`${API}/questions/${id}`, { method: "DELETE" });
    if (selectedSubject) { loadQuestions(selectedSubject.id, selectedSubCat?.id); loadSubjects(); }
  };
  // ── Derived ─────────────────────────────────────────────────────────────────
  const filteredQuestions = questions.filter(q =>
    !search || q.questionText.toLowerCase().includes(search.toLowerCase())
  );

  const subCatName = (id: string | null | undefined) =>
    id ? (subCategories.find(sc => sc.id === id)?.name ?? null) : null;

  const subjectAnalytics = selectedSubject && analytics
    ? analytics.subjectStats.find(s => s.id === selectedSubject.id)
    : null;

  const innerTabs = [
    { id: "subcategories", label: "Sub-Categories", icon: FolderTree },
    { id: "questions",     label: "Questions",      icon: HelpCircle },
    { id: "analytics",     label: "Analytics",      icon: BarChart3 },
  ] as const;

  // ────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ────────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1">
            <button
              onClick={() => { setSelectedSubject(null); setSelectedSubCat(null); }}
              className={cn("hover:text-foreground transition", !selectedSubject && "text-foreground font-semibold pointer-events-none")}
            >
              <BookMarked className="h-4 w-4 inline mr-1" />QBank
            </button>
            {selectedSubject && (
              <>
                <span>/</span>
                <button
                  onClick={() => { setSelectedSubCat(null); setInnerTab("subcategories"); }}
                  className={cn("hover:text-foreground transition", !selectedSubCat && "text-foreground font-semibold pointer-events-none")}
                >
                  {selectedSubject.icon} {selectedSubject.name}
                </button>
              </>
            )}
            {selectedSubCat && (
              <>
                <span>/</span>
                <span className="text-foreground font-semibold">📁 {selectedSubCat.name}</span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            {!selectedSubject && "Question Bank"}
            {selectedSubject && !selectedSubCat && `${selectedSubject.icon} ${selectedSubject.name}`}
            {selectedSubCat && `📁 ${selectedSubCat.name}`}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {!selectedSubject && "Select a subject to manage its content"}
            {selectedSubject && !selectedSubCat && "Sub-Categories · Questions · Quiz Sets · Analytics"}
            {selectedSubCat && `Questions in "${selectedSubCat.name}" · ${selectedSubject?.name}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedSubject && (
            <button onClick={goBack} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm hover:bg-muted">
              ← Back
            </button>
          )}
          {canManage && (
            <>
              {!selectedSubject && (
                <button onClick={() => setEditSubject(null)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90">
                  <Plus className="h-4 w-4" /> Add Subject
                </button>
              )}
              {selectedSubject && innerTab === "subcategories" && (
                <button onClick={() => setEditSubCat(null)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90">
                  <Plus className="h-4 w-4" /> Add Sub-Category
                </button>
              )}
              {selectedSubject && innerTab === "questions" && (
                <>
                  <button onClick={() => setShowBulk(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm hover:bg-muted">
                    <Upload className="h-4 w-4" /> Bulk Upload
                  </button>
                  <button onClick={() => setEditQuestion(null)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90">
                    <Plus className="h-4 w-4" /> Add Question
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── ROOT: Subjects grid ───────────────────────────────────────────────── */}
      {!selectedSubject && (
        <div>
          {subjects.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No subjects yet</p>
              <p className="text-sm">Add your first subject to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {subjects.map(s => (
                <div
                  key={s.id}
                  className="bg-card border rounded-xl p-4 hover:shadow-md hover:border-primary/40 transition cursor-pointer group"
                  onClick={() => setSelectedSubject(s)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 group-hover:scale-110 transition-transform" style={{ background: s.color + "20" }}>{s.icon}</div>
                      <div>
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">{s.name}</p>
                      </div>
                    </div>
                    <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      {canManage && <>
                        <button onClick={() => setEditSubject(s)} className="p-1.5 rounded hover:bg-muted opacity-0 group-hover:opacity-100 transition"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => deleteSubject(s.id)} className="p-1.5 rounded hover:bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 className="h-3.5 w-3.5" /></button>
                      </>}
                    </div>
                  </div>
                  {s.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{s.description}</p>}
                  <div className="mt-3 flex items-center justify-between">
                    <StatusBadge s={s.status} />
                    <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition">Open →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── SUBJECT CONTEXT: inner tab bar ───────────────────────────────────── */}
      {selectedSubject && (
        <>
          <div className="flex gap-1 border-b overflow-x-auto">
            {innerTabs.map(t => (
              <button
                key={t.id}
                onClick={() => setInnerTab(t.id)}
                className={cn("flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition whitespace-nowrap", innerTab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}
              >
                <t.icon className="h-4 w-4" />{t.label}
              </button>
            ))}
          </div>

          {/* ── Sub-Categories tab ─────────────────────────────────────────── */}
          {innerTab === "subcategories" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{subCategories.length} sub-categor{subCategories.length === 1 ? "y" : "ies"} — click one to view its questions</p>
                <button onClick={() => loadSubCategories(selectedSubject.id)} className="p-2 rounded-lg border hover:bg-muted"><RefreshCw className="h-4 w-4" /></button>
              </div>
              {loading ? (
                <div className="text-center py-20 text-muted-foreground">Loading…</div>
              ) : subCategories.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground">
                  <FolderTree className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">No sub-categories yet</p>
                  <p className="text-sm">Add sub-categories to organise questions within {selectedSubject.name}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {subCategories.map(sc => (
                    <div
                      key={sc.id}
                      className="bg-card border rounded-xl p-4 hover:shadow-md hover:border-primary/40 transition cursor-pointer group"
                      onClick={() => drillIntoSubCat(sc)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform" style={{ background: sc.color + "20" }}>{sc.icon}</div>
                          <div>
                            <p className="font-semibold text-sm group-hover:text-primary transition-colors">{sc.name}</p>
                            <p className="text-xs text-muted-foreground">{sc.totalQuestions} questions</p>
                          </div>
                        </div>
                        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                          {canManage && <>
                            <button onClick={() => setEditSubCat(sc)} className="p-1.5 rounded hover:bg-muted opacity-0 group-hover:opacity-100 transition"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => deleteSubCatItem(sc.id)} className="p-1.5 rounded hover:bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 className="h-3.5 w-3.5" /></button>
                          </>}
                        </div>
                      </div>
                      {sc.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{sc.description}</p>}
                      <div className="mt-3 flex items-center justify-between">
                        <StatusBadge s={sc.status} />
                        <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition">View Qs →</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Questions tab ──────────────────────────────────────────────── */}
          {innerTab === "questions" && !selectedSubCat && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{subCategories.length} sub-categor{subCategories.length === 1 ? "y" : "ies"} — click one to view its questions</p>
                <button onClick={() => loadSubCategories(selectedSubject.id)} className="p-2 rounded-lg border hover:bg-muted"><RefreshCw className="h-4 w-4" /></button>
              </div>
              {loading ? (
                <div className="text-center py-20 text-muted-foreground">Loading…</div>
              ) : subCategories.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground">
                  <FolderTree className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">No sub-categories yet</p>
                  <p className="text-sm">Add sub-categories to organise questions within {selectedSubject.name}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {subCategories.map(sc => (
                    <div
                      key={sc.id}
                      className="bg-card border rounded-xl p-4 hover:shadow-md hover:border-primary/40 transition cursor-pointer group"
                      onClick={() => drillIntoSubCat(sc)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform" style={{ background: sc.color + "20" }}>{sc.icon}</div>
                          <div>
                            <p className="font-semibold text-sm group-hover:text-primary transition-colors">{sc.name}</p>
                            <p className="text-xs text-muted-foreground">{sc.totalQuestions} questions</p>
                          </div>
                        </div>
                        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                          {canManage && <>
                            <button onClick={() => setEditSubCat(sc)} className="p-1.5 rounded hover:bg-muted opacity-0 group-hover:opacity-100 transition"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => deleteSubCatItem(sc.id)} className="p-1.5 rounded hover:bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 className="h-3.5 w-3.5" /></button>
                          </>}
                        </div>
                      </div>
                      {sc.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{sc.description}</p>}
                      <div className="mt-3 flex items-center justify-between">
                        <StatusBadge s={sc.status} />
                        <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition">View Qs →</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {innerTab === "questions" && selectedSubCat && (
            <div className="space-y-4">
              {/* Sub-cat active pill */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Showing questions in:</span>
                <span className="flex items-center gap-1.5 text-xs bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium">
                  {selectedSubCat.icon} {selectedSubCat.name}
                  <button onClick={clearSubCat} className="hover:text-red-500 transition ml-1"><X className="h-3 w-3" /></button>
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-48">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search questions…" className="pl-9 pr-3 py-2 text-sm border rounded-lg bg-background w-full" />
                </div>
                <select value={filterDifficulty} onChange={e => setFilterDifficulty(e.target.value)} className="px-3 py-2 text-sm border rounded-lg bg-background">
                  <option value="">All Difficulties</option>
                  {["easy", "medium", "hard"].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <button onClick={() => loadQuestions(selectedSubject.id, selectedSubCat?.id)} className="p-2 rounded-lg border hover:bg-muted"><RefreshCw className="h-4 w-4" /></button>
              </div>
              {loading ? (
                <div className="text-center py-20 text-muted-foreground">Loading questions…</div>
              ) : filteredQuestions.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground">
                  <HelpCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">No questions found</p>
                  {selectedSubCat && <p className="text-sm">No questions in this sub-category yet</p>}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredQuestions.map((q, idx) => (
                    <div key={q.id} className="bg-card border rounded-xl p-4 hover:shadow-sm transition">
                      <div className="flex items-start gap-3">
                        <span className="text-xs font-mono text-muted-foreground mt-0.5 w-6 shrink-0">Q{idx + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium leading-relaxed">{q.questionText}</p>
                          <div className="mt-2 grid grid-cols-2 gap-1">
                            {q.options.map((opt, i) => (
                              <div key={i} className={cn("text-xs px-2 py-1 rounded", i === q.correctIndex ? "bg-green-500/10 text-green-700 font-medium" : "bg-muted text-muted-foreground")}>
                                {String.fromCharCode(65 + i)}. {opt}
                              </div>
                            ))}
                          </div>
                          {q.explanation && <p className="mt-2 text-xs text-muted-foreground italic">{q.explanation}</p>}
                          <div className="mt-2 flex items-center gap-2 flex-wrap">
                            {subCatName(q.subCategoryId) && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 font-medium">📁 {subCatName(q.subCategoryId)}</span>
                            )}
                            <DiffBadge d={q.difficulty} />
                            {q.attemptCount > 0 && <span className="text-xs text-muted-foreground">{q.attemptCount} attempts · {Math.round((q.correctCount / q.attemptCount) * 100)}% accuracy</span>}
                          </div>
                        </div>
                        {canManage && (
                          <div className="flex gap-1 shrink-0">
                            <button onClick={() => setEditQuestion(q)} className="p-1.5 rounded hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => deleteQuestion(q.id)} className="p-1.5 rounded hover:bg-red-500/10 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Analytics tab ──────────────────────────────────────────────── */}
          {innerTab === "analytics" && (
            <div className="space-y-6">
              {loading && !analytics && <div className="text-center py-20 text-muted-foreground">Loading analytics…</div>}
              {analytics && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Total Questions", value: subjectAnalytics?.totalQuestions ?? selectedSubject.totalQuestions, icon: HelpCircle, color: "text-purple-500" },
                      { label: "Attempts",         value: subjectAnalytics?.attempts ?? 0,    icon: ClipboardCheck, color: "text-green-500" },
                      { label: "Avg Score",        value: `${subjectAnalytics?.avgScore ?? 0}%`, icon: BarChart3, color: "text-orange-500" },
                      { label: "Sub-Categories",   value: subCategories.length,               icon: FolderTree,     color: "text-blue-500" },
                    ].map(stat => (
                      <div key={stat.label} className="bg-card border rounded-xl p-4">
                        <stat.icon className={cn("h-5 w-5 mb-2", stat.color)} />
                        <p className="text-2xl font-bold">{stat.value}</p>
                        <p className="text-xs text-muted-foreground">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid lg:grid-cols-2 gap-6">
                    <div className="bg-card border rounded-xl p-4">
                      <h3 className="font-semibold mb-4">All Subjects Performance</h3>
                      {analytics.subjectStats.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No attempt data yet</p>
                      ) : (
                        <div className="space-y-3">
                          {analytics.subjectStats.map(s => (
                            <div key={s.id}>
                              <div className="flex justify-between text-sm mb-1">
                                <span className={cn("font-medium", s.id === selectedSubject.id && "text-primary")}>{s.name}</span>
                                <span className="text-muted-foreground">{s.attempts} attempts · {s.avgScore}%</span>
                              </div>
                              <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div className={cn("h-full rounded-full transition-all", s.id === selectedSubject.id ? "bg-primary" : "bg-muted-foreground/30")} style={{ width: `${Math.min(100, Number(s.avgScore))}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="bg-card border rounded-xl p-4">
                      <h3 className="font-semibold mb-4">Toughest Questions</h3>
                      {analytics.hardestQuestions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No attempt data yet</p>
                      ) : (
                        <div className="space-y-3">
                          {analytics.hardestQuestions.map((q, i) => (
                            <div key={q.id} className="flex items-start gap-3">
                              <span className="text-xs font-mono text-muted-foreground mt-0.5 w-4">{i + 1}.</span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm truncate">{q.questionText}</p>
                                <p className="text-xs text-muted-foreground">{q.attemptCount} attempts · <span className="text-red-500">{q.accuracy}% accuracy</span></p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* ── Dialogs ────────────────────────────────────────────────────────────── */}
      {editSubject  !== undefined && (
        <SubjectDialog subject={editSubject} subjects={subjects}
          onSave={() => { setEditSubject(undefined); loadSubjects(); }}
          onClose={() => setEditSubject(undefined)} />
      )}
      {editSubCat !== undefined && selectedSubject && (
        <SubCategoryDialog subCat={editSubCat} subjects={subjects}
          onSave={() => { setEditSubCat(undefined); loadSubCategories(selectedSubject.id); }}
          onClose={() => setEditSubCat(undefined)} />
      )}
      {editQuestion !== undefined && selectedSubject && (
        <QuestionDialog question={editQuestion} subjects={subjects} subCategories={subCategories}
          onSave={() => { setEditQuestion(undefined); loadQuestions(selectedSubject.id, selectedSubCat?.id); loadSubjects(); }}
          onClose={() => setEditQuestion(undefined)} />
      )}
      {editQuiz !== undefined && selectedSubject && (
        <QuizDialog quiz={editQuiz} subjects={subjects} defaultSubjectId={selectedSubject.id}
          onSave={() => setEditQuiz(undefined)}
          onClose={() => setEditQuiz(undefined)} />
      )}
      {showBulk && selectedSubject && (
        <BulkUploadDialog subjects={subjects}
          onSave={() => { setShowBulk(false); loadQuestions(selectedSubject.id, selectedSubCat?.id); loadSubjects(); }}
          onClose={() => setShowBulk(false)} />
      )}
    </div>
  );
}
