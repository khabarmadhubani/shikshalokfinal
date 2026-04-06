import { useState, useEffect, useCallback, useRef } from "react";
import { Layout } from "@/components/Layout";
import { getStudentUser } from "@/lib/session";
import { BookMarked, ChevronRight, BookOpen, Timer, CheckCircle2, XCircle, ChevronLeft, BookmarkPlus, BookmarkCheck, Loader2 } from "lucide-react";

interface Subject { id: string; name: string; icon: string; description?: string; color: string; totalQuestions: number; }
interface SubCategory { id: string; name: string; icon: string; color: string; description?: string; totalQuestions: number; status: string; }
interface Question { id: string; subjectId: string; subCategoryId?: string | null; questionText: string; options: string[]; correctIndex: number; explanation?: string; difficulty: string; imageUrl?: string | null; }
interface Quiz { id: string; title: string; questionCount: number; timer: number; difficulty: string; status: string; }

type Screen = "home" | "subject" | "practice" | "quiz" | "result";
type Mode = "practice" | "quiz" | "random";

const DIFF_COLOR: Record<string, string> = { easy: "bg-green-100 text-green-700", medium: "bg-yellow-100 text-yellow-700", hard: "bg-red-100 text-red-700" };

function pad2(n: number) { return String(n).padStart(2, "0"); }

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export default function QBankPage() {
  const user = getStudentUser();

  const [screen, setScreen] = useState<Screen>("home");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selSubject, setSelSubject] = useState<Subject | null>(null);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [selSubCat, setSelSubCat] = useState<SubCategory | null>(null);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [questionCount, setQuestionCount] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selQuiz, setSelQuiz] = useState<Quiz | null>(null);
  const [mode, setMode] = useState<Mode>("practice");
  const [loading, setLoading] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showExp, setShowExp] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTime = useRef(0);

  const [score, setScore] = useState({ correct: 0, total: 0, pct: 0, timeTaken: 0 });

  useEffect(() => {
    apiFetch<{ subjects: Subject[] }>("/api/qbank/subjects")
      .then(d => setSubjects(d.subjects ?? []))
      .catch(() => {});
  }, []);

  const openSubject = async (sub: Subject) => {
    setSelSubject(sub); setSelSubCat(null); setLoading(true); setScreen("subject");
    const [qRes, qCountRes, scRes] = await Promise.all([
      apiFetch<{ quizzes: Quiz[] }>(`/api/qbank/quizzes?subjectId=${sub.id}`).catch((): { quizzes: Quiz[] } => ({ quizzes: [] })),
      apiFetch<{ total: number }>(`/api/qbank/questions?subjectId=${sub.id}&limit=1`).catch((): { total: number } => ({ total: 0 })),
      apiFetch<{ subCategories: SubCategory[] }>(`/api/qbank/sub-categories?subjectId=${sub.id}`).catch((): { subCategories: SubCategory[] } => ({ subCategories: [] })),
    ]);
    setQuizzes((qRes.quizzes ?? []).filter(q => q.status === "active"));
    setQuestionCount(qCountRes.total ?? 0);
    setSubCategories((scRes.subCategories ?? []).filter(sc => sc.status !== "archived"));
    setLoading(false);
  };

  const startPractice = async (m: Mode, quiz?: Quiz, subCat?: SubCategory | null) => {
    if (!selSubject) return;
    setLoading(true); setMode(m);
    if (subCat !== undefined) setSelSubCat(subCat ?? null);
    let qs: Question[] = [];
    if (m === "quiz" && quiz) {
      setSelQuiz(quiz);
      const res = await apiPost<{ questions: Question[] }>("/api/qbank/quiz/start", { quizId: quiz.id }).catch(() => ({ questions: [] }));
      qs = res.questions ?? [];
      setTimeLeft(quiz.timer * 60);
    } else {
      const params = new URLSearchParams({ subjectId: selSubject.id, limit: "100" });
      if (subCat?.id) params.set("subCategoryId", subCat.id);
      const res = await apiFetch<{ questions: Question[] }>(`/api/qbank/questions?${params}`).catch(() => ({ questions: [] }));
      qs = res.questions ?? [];
      if (m === "random") { qs = qs.sort(() => Math.random() - 0.5).slice(0, 10); setTimeLeft(15 * 60); }
    }
    setQuestions(qs); setCurrentIndex(0); setSelected(null); setShowExp(false); setAnswers({}); setBookmarks(new Set());
    setScreen(m === "practice" ? "practice" : "quiz");
    startTime.current = Date.now();
    setLoading(false);
  };

  const stopTimer = useCallback(() => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } }, []);

  useEffect(() => {
    if ((screen === "quiz" || (screen === "practice" && mode === "random")) && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => { if (t <= 1) { stopTimer(); submitResults(true); return 0; } return t - 1; });
      }, 1000);
    }
    return () => stopTimer();
  }, [screen]);

  const submitResults = useCallback(async (auto = false) => {
    stopTimer();
    const finalAnswers = { ...answers };
    const qs = questions;
    const correctCount = Object.entries(finalAnswers).filter(([qid, ans]) => {
      const q = qs.find(q => q.id === qid);
      return q && ans === q.correctIndex;
    }).length;
    const timeTaken = Math.floor((Date.now() - startTime.current) / 1000);
    const pct = qs.length > 0 ? Math.round((correctCount / qs.length) * 100) : 0;
    setScore({ correct: correctCount, total: qs.length, pct, timeTaken });
    if (user && selSubject) {
      await apiPost("/api/qbank/attempts", {
        userId: user.id, quizId: selQuiz?.id ?? null, subjectId: selSubject.id,
        mode, answers: finalAnswers, totalQuestions: qs.length, correctCount, timeTaken,
      }).catch(() => {});
    }
    setScreen("result");
  }, [answers, questions, selSubject, selQuiz, mode, user, stopTimer]);

  const handleAnswer = (i: number) => {
    if (selected !== null) return;
    setSelected(i); setShowExp(true);
    const q = questions[currentIndex];
    if (q) setAnswers(prev => ({ ...prev, [q.id]: i }));
  };

  const goNext = () => {
    const isLast = currentIndex === questions.length - 1;
    if (isLast) { submitResults(); return; }
    setCurrentIndex(i => i + 1); setSelected(null); setShowExp(false);
  };

  const current = questions[currentIndex];
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timerColor = timeLeft < 60 ? "text-red-500 bg-red-50" : "text-gray-700 bg-gray-100";

  // ── Home ──────────────────────────────────────────────────────────────────────
  if (screen === "home") return (
    <Layout>
      <div className="min-h-[calc(100vh-64px)] flex flex-col">
        <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3"><BookMarked className="w-7 h-7 sm:w-8 sm:h-8 text-primary" /> Question Bank</h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">Practice subject-wise MCQs, attempt timed quizzes, and track your accuracy.</p>
          </div>
          {subjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
              <BookOpen className="w-12 h-12 mb-4 opacity-30" />
              <p className="text-lg font-semibold">No subjects available yet</p>
              <p className="text-sm mt-1">Check back later or ask your admin to add subjects.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {subjects.map(s => (
                <button key={s.id} onClick={() => openSubject(s)} className="group text-left border rounded-2xl p-5 hover:shadow-md transition-all bg-card hover:border-primary/40 w-full">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ background: (s.color || "#6366f1") + "20" }}>{s.icon || "📚"}</div>
                    <div>
                      <h3 className="font-bold text-base">{s.name}</h3>
                      <p className="text-sm text-muted-foreground">{s.totalQuestions} {s.totalQuestions === 1 ? "question" : "questions"}</p>
                    </div>
                  </div>
                  {s.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{s.description}</p>}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Practice · Quiz</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );

  // ── Subject Detail ─────────────────────────────────────────────────────────────
  if (screen === "subject") return (
    <Layout>
      <div className="min-h-[calc(100vh-64px)] w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <button onClick={() => setScreen("home")} className="flex items-center gap-1 text-sm text-primary mb-6 hover:underline">
          <ChevronLeft className="w-4 h-4" /> All Subjects
        </button>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ background: (selSubject?.color || "#6366f1") + "20" }}>{selSubject?.icon || "📚"}</div>
          <div>
            <h1 className="text-2xl font-black">{selSubject?.name}</h1>
            <p className="text-muted-foreground text-sm">{questionCount} {questionCount === 1 ? "question" : "questions"} available</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <div className="mt-8 space-y-10">

            {/* Sub-Categories grid */}
            {subCategories.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {subCategories.map(sc => (
                  <button
                    key={sc.id}
                    onClick={() => startPractice("practice", undefined, sc)}
                    className="group text-left border rounded-2xl p-5 hover:shadow-md transition-all bg-card hover:border-primary/40 w-full"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ background: (sc.color || "#6366f1") + "20" }}>{sc.icon || "📁"}</div>
                      <div className="min-w-0">
                        <p className="font-bold text-base truncate">{sc.name}</p>
                        <p className="text-sm text-muted-foreground">{sc.totalQuestions} {sc.totalQuestions === 1 ? "question" : "questions"}</p>
                      </div>
                    </div>
                    {sc.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{sc.description}</p>}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Practice</span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Empty state */}
            {questionCount === 0 && subCategories.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-semibold">No content yet</p>
                <p className="text-sm mt-1">Questions and quizzes will appear here once added by your admin.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );

  // ── Practice Screen ────────────────────────────────────────────────────────────
  if (screen === "practice" && current) {
    const pct = Math.round(((currentIndex + 1) / questions.length) * 100);
    const isLast = currentIndex === questions.length - 1;
    const breadcrumb = selSubCat ? selSubCat.name : selSubject?.name;
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex flex-col">
          {/* Top bar */}
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-3">
            <div className="flex items-center justify-between mb-3">
              <button onClick={() => setScreen("subject")} className="flex items-center gap-1 text-sm text-primary hover:underline">
                <ChevronLeft className="w-4 h-4" />{breadcrumb}
              </button>
              <div className="flex items-center gap-3">
                <button onClick={() => { const s = new Set(bookmarks); s.has(current.id) ? s.delete(current.id) : s.add(current.id); setBookmarks(new Set(s)); }} className="p-1.5 rounded hover:bg-muted">
                  {bookmarks.has(current.id) ? <BookmarkCheck className="w-5 h-5 text-primary" /> : <BookmarkPlus className="w-5 h-5 text-muted-foreground" />}
                </button>
                {mode === "random" && timeLeft > 0 && <span className={`text-sm font-bold px-3 py-1 rounded-full ${timerColor}`}>{pad2(mins)}:{pad2(secs)}</span>}
                <span className="text-sm text-muted-foreground font-medium">{currentIndex + 1} / {questions.length}</span>
              </div>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
          </div>

          {/* Main content — two columns on lg+ */}
          <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Left: image + question + explanation */}
            <div>
              {current.difficulty && <span className={`text-xs px-2 py-0.5 rounded-full font-medium mb-4 inline-block ${DIFF_COLOR[current.difficulty] ?? "bg-muted text-muted-foreground"}`}>{current.difficulty.toUpperCase()}</span>}
              {current.imageUrl && (
                <img src={current.imageUrl} alt="Question" className="w-full rounded-2xl mb-5 object-contain max-h-80 bg-muted/30" />
              )}
              <h2 className="text-xl font-bold leading-relaxed mb-4">{current.questionText}</h2>
              {showExp && current.explanation && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-4">
                  <p className="text-xs font-bold text-blue-600 mb-1">💡 Explanation</p>
                  <p className="text-sm text-gray-700">{current.explanation}</p>
                </div>
              )}
            </div>

            {/* Right: options + nav */}
            <div className="flex flex-col gap-4">
              <div className="space-y-3">
                {current.options.map((opt, i) => {
                  let cls = "border-2 border-border bg-card";
                  if (selected !== null) {
                    if (i === current.correctIndex) cls = "border-green-500 bg-green-50";
                    else if (i === selected) cls = "border-red-500 bg-red-50";
                  }
                  return (
                    <button key={i} onClick={() => handleAnswer(i)} className={`w-full text-left rounded-xl p-4 flex items-center gap-3 transition-all ${cls}`}>
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${selected !== null && (i === current.correctIndex ? "bg-green-500 text-white" : i === selected ? "bg-red-500 text-white" : "bg-muted text-muted-foreground") || "bg-muted text-muted-foreground"}`}>{String.fromCharCode(65 + i)}</span>
                      <span className="flex-1">{opt}</span>
                      {selected !== null && i === current.correctIndex && <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />}
                      {selected !== null && i === selected && i !== current.correctIndex && <XCircle className="w-5 h-5 text-red-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={() => { setCurrentIndex(i => Math.max(0, i - 1)); setSelected(null); setShowExp(false); }} disabled={currentIndex === 0} className="flex-1 py-3 rounded-xl border-2 font-bold text-sm disabled:opacity-40">← Prev</button>
                <button onClick={goNext} className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90">{isLast ? "Finish ✓" : "Next →"}</button>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // ── Quiz Screen ────────────────────────────────────────────────────────────────
  if (screen === "quiz" && current) {
    const qAnswered = answers[current.id] ?? null;
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between mb-4 sticky top-16 bg-background py-2 z-10">
            <div className="flex items-center gap-3">
              <button onClick={() => setScreen("subject")} className="p-1 hover:bg-muted rounded"><ChevronLeft className="w-5 h-5" /></button>
              <span className="font-bold text-sm">{selQuiz?.title || "Quick Quiz"}</span>
            </div>
            {timeLeft > 0 && <span className={`text-sm font-bold px-3 py-1 rounded-full flex items-center gap-1 ${timerColor}`}><Timer className="w-3.5 h-3.5" />{pad2(mins)}:{pad2(secs)}</span>}
          </div>
          <div className="flex flex-wrap gap-2 mb-6">
            {questions.map((_, i) => (
              <button key={i} onClick={() => setCurrentIndex(i)} className={`w-8 h-8 rounded-lg text-xs font-bold border-2 transition-colors ${i === currentIndex ? "border-primary bg-primary text-primary-foreground" : answers[questions[i]?.id ?? ""] !== undefined ? "border-primary/60 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground"}`}>{i + 1}</button>
            ))}
          </div>
          {current.imageUrl && (
            <img src={current.imageUrl} alt="Question" className="w-full rounded-xl mb-4 object-contain max-h-64 bg-muted/30" />
          )}
          <h2 className="text-lg font-bold leading-relaxed mb-6">{currentIndex + 1}. {current.questionText}</h2>
          <div className="space-y-3 mb-8">
            {current.options.map((opt, i) => {
              const isChosen = qAnswered === i;
              return (
                <button key={i} onClick={() => setAnswers(prev => ({ ...prev, [current.id]: i }))} className={`w-full text-left rounded-xl p-4 flex items-center gap-3 border-2 transition-all ${isChosen ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isChosen ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{String.fromCharCode(65 + i)}</span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setCurrentIndex(i => Math.max(0, i - 1))} disabled={currentIndex === 0} className="flex-1 py-3 rounded-xl border-2 font-bold text-sm disabled:opacity-40">← Prev</button>
            {currentIndex < questions.length - 1 ? (
              <button onClick={() => setCurrentIndex(i => i + 1)} className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90">Next →</button>
            ) : (
              <button onClick={() => submitResults()} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600">Submit Quiz</button>
            )}
          </div>
        </div>
      </Layout>
    );
  }

  // ── Result Screen ──────────────────────────────────────────────────────────────
  if (screen === "result") {
    const { correct, total, pct, timeTaken } = score;
    const emoji = pct >= 80 ? "🏆" : pct >= 60 ? "🎉" : pct >= 40 ? "👍" : "💪";
    const scoreColor = pct >= 70 ? "text-green-600" : pct >= 40 ? "text-amber-600" : "text-red-500";
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 sm:px-6 py-12">
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">

            {/* Left — score hero */}
            <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
              <div className="text-8xl mb-5">{emoji}</div>
              <h1 className="text-4xl font-black mb-2">{mode === "quiz" ? "Quiz Complete!" : "Practice Done!"}</h1>
              <p className="text-muted-foreground mb-6 text-base">
                {selSubCat ? `${selSubject?.name} · ${selSubCat.name}` : selSubject?.name}
              </p>
              <div className={`text-7xl font-black mb-2 ${scoreColor}`}>{pct}%</div>
              <p className="text-muted-foreground text-lg">{correct} / {total} correct</p>
            </div>

            {/* Right — stats + actions */}
            <div className="flex flex-col gap-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center p-4 rounded-2xl bg-muted/60">
                  <span className="text-sm text-muted-foreground font-medium">✅ Correct</span>
                  <span className="text-xl font-black text-green-600">{correct}</span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-2xl bg-muted/60">
                  <span className="text-sm text-muted-foreground font-medium">❌ Wrong</span>
                  <span className="text-xl font-black text-red-500">{total - correct}</span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-2xl bg-muted/60">
                  <span className="text-sm text-muted-foreground font-medium">⏱ Time Taken</span>
                  <span className="text-xl font-black">{pad2(Math.floor(timeTaken / 60))}:{pad2(timeTaken % 60)}</span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-2xl bg-muted/60">
                  <span className="text-sm text-muted-foreground font-medium">📊 Accuracy</span>
                  <span className={`text-xl font-black ${scoreColor}`}>{pct}%</span>
                </div>
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={() => setScreen("subject")} className="flex-1 py-3.5 rounded-xl border-2 font-bold text-sm hover:bg-muted/50 transition-colors">Try Again</button>
                <button onClick={() => setScreen("home")} className="flex-1 py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-colors">All Subjects</button>
              </div>
            </div>

          </div>
        </div>
      </Layout>
    );
  }

  return null;
}
