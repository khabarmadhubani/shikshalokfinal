import { useState, useEffect } from "react";
import { useListTests, useCreateTest, useUpdateTest, useDeleteTest } from "@workspace/api-client-react";
import { getListTestsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X, Clock, Users, ClipboardList, CheckCircle, ListChecks } from "lucide-react";
import type { MockTest, CreateTestBody, UpdateTestBody, MockTestDifficulty, MockTestStatus } from "@workspace/api-client-react";
import { useAuth, ROLE_CAN_MANAGE } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const styles: Record<string, string> = {
    easy: "bg-green-500/10 text-green-500",
    medium: "bg-yellow-500/10 text-yellow-500",
    hard: "bg-red-500/10 text-red-500",
  };
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[difficulty] ?? "bg-muted text-muted-foreground"}`}>{difficulty}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-green-500/10 text-green-500",
    draft: "bg-muted text-muted-foreground",
    archived: "bg-orange-500/10 text-orange-500",
  };
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[status] ?? "bg-muted text-muted-foreground"}`}>{status}</span>;
}

/* ────── Types ────── */
type Option   = [string, string, string, string];
type Question = { id: string; question: string; options: Option; correct: 0|1|2|3; explanation: string; marks: number };

const uid = () => Math.random().toString(36).slice(2, 10);

async function fetchQuestions(testId: string): Promise<Question[]> {
  try {
    const r = await fetch(`/api/tests/${testId}/questions`);
    if (!r.ok) return [];
    const data = await r.json();
    return (data.questions ?? []).map((q: Record<string, unknown>) => ({
      id: String(q.id),
      question: String(q.text),
      options: q.options as [string,string,string,string],
      correct: Number(q.correctIndex) as 0|1|2|3,
      explanation: String(q.explanation ?? ""),
      marks: 4,
    }));
  } catch { return []; }
}

async function addQuestionAPI(testId: string, q: Question): Promise<void> {
  await fetch(`/api/tests/${testId}/questions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: q.question,
      options: q.options,
      correctIndex: q.correct,
      explanation: q.explanation,
      subject: undefined,
    }),
  });
}

async function deleteQuestionAPI(testId: string, qid: string): Promise<void> {
  await fetch(`/api/tests/${testId}/questions/${qid}`, { method: "DELETE" });
}

/* ────── Add Question Modal ────── */
function AddQuestionModal({ onAdd, onClose }: { onAdd: (q: Question) => void; onClose: () => void }) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<Option>(["", "", "", ""]);
  const [correct, setCorrect] = useState<0|1|2|3>(0);
  const [explanation, setExplanation] = useState("");
  const [marks, setMarks] = useState("4");
  const labels = ["A", "B", "C", "D"];

  const setOption = (i: number, val: string) =>
    setOptions(o => { const n = [...o] as Option; n[i] = val; return n; });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || options.some(o => !o.trim())) return;
    onAdd({ id: uid(), question, options, correct, explanation, marks: Number(marks) || 4 });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-foreground flex items-center gap-2"><ClipboardList className="w-4 h-4 text-violet-500" /> Add Question</h3>
          <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Question *</label>
            <textarea className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none" rows={3} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Enter question..." required />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Options — select radio to mark correct answer</label>
            {labels.map((label, i) => (
              <div key={i} className={cn("flex items-center gap-3 px-3 py-2 rounded-xl border transition-colors", correct === i ? "border-green-500/40 bg-green-500/5" : "border-border")}>
                <input type="radio" name="correct" checked={correct === i} onChange={() => setCorrect(i as 0|1|2|3)} className="accent-green-500 flex-shrink-0" />
                <span className={cn("text-xs font-bold w-5", correct === i ? "text-green-500" : "text-muted-foreground")}>{label}</span>
                <input className="flex-1 bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground/60" value={options[i]} onChange={e => setOption(i, e.target.value)} placeholder={`Option ${label}...`} required />
                {correct === i && <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Marks</label>
              <input type="number" min={1} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={marks} onChange={e => setMarks(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Explanation (optional)</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={explanation} onChange={e => setExplanation(e.target.value)} placeholder="Solution hint..." />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" className="flex-1 py-2 text-sm font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-600/90 transition-colors">Add Question</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ────── Question Bank Panel ────── */
function QuestionBankPanel({ test, canManage, onClose }: { test: MockTest; canManage: boolean; onClose: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchQuestions(test.id).then(qs => { setQuestions(qs); setLoading(false); });
  }, [test.id]);

  const addQ = async (q: Question) => {
    await addQuestionAPI(test.id, q);
    const updated = await fetchQuestions(test.id);
    setQuestions(updated);
  };
  const delQ = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    await deleteQuestionAPI(test.id, id);
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-background border border-border rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-border flex-shrink-0 bg-card rounded-t-2xl">
          <ListChecks className="w-5 h-5 text-violet-500 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-foreground truncate">{test.title}</h2>
            <p className="text-xs text-muted-foreground">Question Bank — {questions.length} question{questions.length !== 1 ? "s" : ""}</p>
          </div>
          {canManage && (
            <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-3 py-1.5 bg-violet-600 text-white text-xs font-semibold rounded-lg hover:bg-violet-600/90 transition-colors">
              <Plus className="w-3.5 h-3.5" /> Add Question
            </button>
          )}
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : questions.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="font-medium">No questions yet</p>
              {canManage && <p className="text-sm mt-1 opacity-60">Click "Add Question" to build the question bank</p>}
            </div>
          ) : questions.map((q, i) => (
            <div key={q.id} className="bg-card border border-card-border rounded-xl p-5 group hover:border-violet-500/30 transition-colors">
              <div className="flex items-start gap-3 mb-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-violet-500/10 text-violet-500 text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <p className="flex-1 text-sm font-medium text-foreground leading-relaxed">{q.question}</p>
                {canManage && (
                  <button onClick={() => delQ(q.id)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/10 hover:text-red-500 transition-all text-muted-foreground flex-shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 ml-10">
                {q.options.map((opt, oi) => (
                  <div key={oi} className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg text-xs",
                    oi === q.correct
                      ? "bg-green-500/10 text-green-600 border border-green-500/20 font-semibold"
                      : "bg-muted text-muted-foreground"
                  )}>
                    <span className="font-bold">{["A","B","C","D"][oi]}.</span>
                    <span className="flex-1">{opt}</span>
                    {oi === q.correct && <CheckCircle className="w-3 h-3 flex-shrink-0" />}
                  </div>
                ))}
              </div>
              {q.explanation && (
                <p className="ml-10 mt-2 text-xs text-muted-foreground italic">{q.explanation}</p>
              )}
              <div className="ml-10 mt-2">
                <span className="text-xs bg-violet-500/10 text-violet-500 px-2 py-0.5 rounded-full font-medium">{q.marks} marks</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAdd && <AddQuestionModal onAdd={addQ} onClose={() => setShowAdd(false)} />}
    </div>
  );
}

/* ────── Test Form Modal ────── */
function TestModal({ test, onClose }: { test?: MockTest; onClose: () => void }) {
  const qc = useQueryClient();
  const createTest = useCreateTest();
  const updateTest = useUpdateTest();
  const [form, setForm] = useState({
    title: test?.title ?? "",
    subject: test?.subject ?? "Mathematics",
    questionCount: String(test?.questionCount ?? 30),
    duration: String(test?.duration ?? 60),
    difficulty: test?.difficulty ?? "medium",
    negativeMarking: test?.negativeMarking ?? false,
    maxScore: String(test?.maxScore ?? 100),
    status: test?.status ?? "draft",
  });

  const isEdit = !!test;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...form, questionCount: Number(form.questionCount), duration: Number(form.duration), maxScore: Number(form.maxScore) };
    if (isEdit) {
      await updateTest.mutateAsync({ id: test.id, data: data as UpdateTestBody });
    } else {
      await createTest.mutateAsync({ data: data as CreateTestBody });
    }
    await qc.invalidateQueries({ queryKey: getListTestsQueryKey() });
    onClose();
  };

  const subjects = ["Mathematics", "Physics", "Chemistry", "Biology", "CS", "English", "Physics, Chemistry, Mathematics"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-md p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-foreground">{isEdit ? "Edit Test" : "Create Test"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Test Title</label>
            <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Subject</label>
              <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}>
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Difficulty</label>
              <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value as MockTestDifficulty }))}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Questions</label>
              <input type="number" min={1} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.questionCount} onChange={e => setForm(f => ({ ...f, questionCount: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Duration (min)</label>
              <input type="number" min={1} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Max Score</label>
              <input type="number" min={1} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.maxScore} onChange={e => setForm(f => ({ ...f, maxScore: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as MockTestStatus }))}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.negativeMarking} onChange={e => setForm(f => ({ ...f, negativeMarking: e.target.checked }))} className="rounded" />
                <span className="text-sm text-foreground">Negative Marking</span>
              </label>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 text-sm font-medium border border-border rounded-lg text-foreground hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" disabled={createTest.isPending || updateTest.isPending} className="flex-1 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {isEdit ? "Save Changes" : "Create Test"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ────── Tests Page ────── */
export default function Tests() {
  const [modal, setModal] = useState<{ open: boolean; test?: MockTest }>({ open: false });
  const [qbTest, setQbTest] = useState<MockTest | null>(null);
  const qc = useQueryClient();
  const deleteTest = useDeleteTest();
  const { data, isLoading } = useListTests();
  const { user } = useAuth();
  const canManage = ROLE_CAN_MANAGE[user?.role ?? "moderator"];

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this test?")) return;
    await deleteTest.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListTestsQueryKey() });
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Mock Tests</h1>
          <p className="text-sm text-muted-foreground mt-1">{data?.total ?? 0} total tests</p>
        </div>
        {canManage && (
          <button onClick={() => setModal({ open: true })} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors">
            <Plus className="w-4 h-4" />
            Add Test
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => <div key={i} className="h-40 bg-card border border-card-border rounded-xl animate-pulse" />)
        ) : data?.tests.map(test => (
            <div key={test.id} className="bg-card border border-card-border rounded-xl p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-foreground text-sm leading-snug flex-1">{test.title}</h3>
                <div className="flex gap-1 flex-shrink-0">
                  <button title="Manage Questions" onClick={() => setQbTest(test)} className="p-1.5 rounded-lg text-muted-foreground hover:text-violet-500 hover:bg-violet-500/10 transition-colors">
                    <ListChecks className="w-3.5 h-3.5" />
                  </button>
                  {canManage && (
                    <>
                      <button onClick={() => setModal({ open: true, test })} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(test.id)} className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <DifficultyBadge difficulty={test.difficulty} />
                <StatusBadge status={test.status} />
                {test.negativeMarking && <span className="text-xs bg-orange-500/10 text-orange-500 px-2 py-0.5 rounded-full">-ve Marking</span>}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">Questions</span>
                  <span className="font-semibold text-foreground">{test.questionCount}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-semibold text-foreground flex items-center gap-1"><Clock className="w-3 h-3" />{test.duration}m</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">Max Score</span>
                  <span className="font-semibold text-foreground">{test.maxScore}</span>
                </div>
              </div>
              <div className="border-t border-border pt-3 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{test.attemptedBy.toLocaleString()} attempts</span>
                <span>Avg: {test.avgScore.toFixed(0)}/{test.maxScore}</span>
                <span className="text-xs text-muted-foreground">{test.subject}</span>
              </div>
              <button
                onClick={() => setQbTest(test)}
                className="w-full py-1.5 text-xs font-medium text-violet-500 border border-violet-500/20 rounded-lg hover:bg-violet-500/5 transition-colors flex items-center justify-center gap-1.5"
              >
                <ListChecks className="w-3.5 h-3.5" />
                {canManage ? "Manage Questions" : "View Questions"}
              </button>
            </div>
          ))}
      </div>

      {modal.open && <TestModal test={modal.test} onClose={() => setModal({ open: false })} />}
      {qbTest && <QuestionBankPanel test={qbTest} canManage={canManage} onClose={() => setQbTest(null)} />}
    </div>
  );
}
