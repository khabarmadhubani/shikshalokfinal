import { useState, useEffect } from "react";
import { BookMarked, BookOpen, HelpCircle, BarChart2, Layers, RefreshCw } from "lucide-react";
import { API_BASE } from "@/context/AuthContext";

interface Subject {
  id: number;
  name: string;
  icon: string;
  color: string;
  description?: string;
  totalQuestions: number;
  status: string;
}

interface Quiz {
  id: number;
  title: string;
  subjectId: number;
  questionCount: number;
  timer: number;
  difficulty: string;
  attemptCount: number;
  status: string;
}

interface Analytics {
  totalSubjects: number;
  totalQuestions: number;
  totalQuizzes: number;
  totalAttempts: number;
}

export default function QBank() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [subRes, quizRes, anaRes] = await Promise.all([
        fetch(`${API_BASE}/api/qbank/subjects`),
        fetch(`${API_BASE}/api/qbank/quizzes`),
        fetch(`${API_BASE}/api/qbank/analytics`),
      ]);
      if (subRes.ok) { const d = await subRes.json(); setSubjects(Array.isArray(d) ? d : (d.subjects ?? [])); }
      if (quizRes.ok) { const d = await quizRes.json(); setQuizzes(Array.isArray(d) ? d : (d.quizzes ?? [])); }
      if (anaRes.ok) setAnalytics(await anaRes.json());
    } catch { /* ignore */ } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const visibleQuizzes = selectedSubject
    ? quizzes.filter(q => q.subjectId === selectedSubject)
    : quizzes;

  const difficultyColor = (d: string) => {
    if (d === "easy") return "bg-green-500/10 text-green-400";
    if (d === "medium") return "bg-yellow-500/10 text-yellow-400";
    if (d === "hard") return "bg-red-500/10 text-red-400";
    return "bg-blue-500/10 text-blue-400";
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">QBank</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Browse question bank subjects and quizzes</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card hover:bg-muted/50 transition text-sm text-muted-foreground"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Stats */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Subjects", value: analytics.totalSubjects, icon: BookOpen, color: "text-indigo-400" },
            { label: "Questions", value: analytics.totalQuestions, icon: HelpCircle, color: "text-blue-400" },
            { label: "Quizzes", value: analytics.totalQuizzes, icon: Layers, color: "text-purple-400" },
            { label: "Attempts", value: analytics.totalAttempts, icon: BarChart2, color: "text-green-400" },
          ].map(s => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center gap-3">
                <s.icon className={`h-5 w-5 ${s.color}`} />
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Subjects */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-indigo-400" />
            Subjects
          </h2>
          {loading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-12 rounded-lg bg-muted/40 animate-pulse" />)}
            </div>
          ) : subjects.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No subjects found</p>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => setSelectedSubject(null)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition text-sm ${
                  selectedSubject === null
                    ? "bg-primary/10 border border-primary/30 text-primary font-medium"
                    : "hover:bg-muted/50 text-foreground"
                }`}
              >
                <span className="text-base">📚</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">All Subjects</p>
                  <p className="text-xs text-muted-foreground">{quizzes.length} total quizzes</p>
                </div>
              </button>
              {subjects.filter(s => s.status === "active").map(subject => (
                <button
                  key={subject.id}
                  onClick={() => setSelectedSubject(subject.id === selectedSubject ? null : subject.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition text-sm ${
                    selectedSubject === subject.id
                      ? "bg-primary/10 border border-primary/30 text-primary font-medium"
                      : "hover:bg-muted/50 text-foreground"
                  }`}
                >
                  <span className="text-base">{subject.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{subject.name}</p>
                    <p className="text-xs text-muted-foreground">{subject.totalQuestions} questions</p>
                  </div>
                  <span
                    className="text-xs font-bold px-1.5 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: subject.color }}
                  >
                    {quizzes.filter(q => q.subjectId === subject.id).length}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quizzes */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Layers className="h-4 w-4 text-purple-400" />
            Quizzes
            {selectedSubject && (
              <span className="text-xs font-normal text-muted-foreground">
                — {subjects.find(s => s.id === selectedSubject)?.name}
              </span>
            )}
          </h2>
          {loading ? (
            <div className="space-y-2">
              {[1,2,3,4].map(i => <div key={i} className="h-16 rounded-lg bg-muted/40 animate-pulse" />)}
            </div>
          ) : visibleQuizzes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Layers className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No quizzes found</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                {selectedSubject ? "This subject has no quizzes yet" : "No quizzes have been created yet"}
              </p>
            </div>
          ) : (
            <div className="space-y-2 overflow-y-auto max-h-[520px] pr-1">
              {visibleQuizzes.filter(q => q.status === "active").map(quiz => {
                const subject = subjects.find(s => s.id === quiz.subjectId);
                return (
                  <div
                    key={quiz.id}
                    className="flex items-center gap-4 px-4 py-3 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40 transition"
                  >
                    <div className="h-9 w-9 rounded-lg flex items-center justify-center text-lg"
                      style={{ backgroundColor: subject?.color ? `${subject.color}20` : "#6366f120" }}>
                      {subject?.icon ?? "📚"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm truncate">{quiz.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {subject?.name ?? "—"} · {quiz.questionCount} questions · {quiz.timer}s/question
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColor(quiz.difficulty)}`}>
                        {quiz.difficulty}
                      </span>
                      <span className="text-xs text-muted-foreground">{quiz.attemptCount} attempts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
