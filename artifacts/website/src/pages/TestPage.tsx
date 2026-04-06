import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useParams, Link } from "wouter";
import { useListTests } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronLeft, ChevronRight, Clock, FileText, Star,
  Timer, CheckCircle, AlertCircle, ClipboardList
} from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface Test {
  id: string;
  title: string;
  subject: string;
  questionCount: number;
  duration: number;
  difficulty: string;
  negativeMarking: boolean;
  maxScore: number;
  attemptedBy: number;
  avgScore: number;
  status: string;
}

// Dummy MCQ questions for demo
function generateQuestions(count: number, subject: string) {
  const bank = [
    { q: "Which of the following is a scalar quantity?", opts: ["Velocity", "Force", "Speed", "Displacement"], ans: 2 },
    { q: "The SI unit of electric charge is:", opts: ["Ampere", "Coulomb", "Volt", "Ohm"], ans: 1 },
    { q: "Newton's second law states that force equals:", opts: ["mass × velocity", "mass × acceleration", "mass × distance", "mass / acceleration"], ans: 1 },
    { q: "The speed of light in vacuum is approximately:", opts: ["3×10⁶ m/s", "3×10⁸ m/s", "3×10¹⁰ m/s", "3×10⁴ m/s"], ans: 1 },
    { q: "Which gas is most abundant in Earth's atmosphere?", opts: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"], ans: 2 },
    { q: "The chemical formula of water is:", opts: ["H₂O₂", "HO", "H₂O", "H₃O"], ans: 2 },
    { q: "Photosynthesis primarily occurs in:", opts: ["Roots", "Mitochondria", "Chloroplasts", "Nucleus"], ans: 2 },
    { q: "What is the value of π approximately?", opts: ["3.14159", "2.71828", "1.41421", "1.61803"], ans: 0 },
    { q: "The derivative of sin(x) is:", opts: ["-cos(x)", "cos(x)", "-sin(x)", "tan(x)"], ans: 1 },
    { q: "Which planet is closest to the Sun?", opts: ["Venus", "Earth", "Mars", "Mercury"], ans: 3 },
  ];
  return Array.from({ length: Math.min(count, 10) }, (_, i) => ({
    id: i + 1,
    ...bank[i % bank.length],
  }));
}

export default function TestPage() {
  const params = useParams();
  const testId = params.id || "";

  const { data: testsData, isLoading } = useListTests();
  const test = testsData?.tests?.find((t: Test) => t.id === testId);

  const [phase, setPhase] = useState<"info" | "taking" | "result">("info");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const questions = test ? generateQuestions(test.questionCount, test.subject) : [];

  useEffect(() => {
    if (phase === "taking") {
      setTimeLeft((test?.duration ?? 30) * 60);
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) { clearInterval(timerRef.current!); handleSubmit(); return 0; }
          return t - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  function handleSubmit() {
    if (timerRef.current) clearInterval(timerRef.current);

    // Calculate score before transitioning to result phase
    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.ans) correct++; });

    // Save stats to localStorage
    try {
      const raw = localStorage.getItem("edu_student_user");
      if (raw) {
        const student = JSON.parse(raw);
        const xpGained = correct * 10;
        student.xp = (student.xp ?? 0) + xpGained;
        student.level = Math.floor(student.xp / 100) + 1;
        // Update streak
        const today = new Date().toDateString();
        if (student.lastActiveDate !== today) {
          const yesterday = new Date(Date.now() - 86400000).toDateString();
          student.streakDays = student.lastActiveDate === yesterday ? (student.streakDays ?? 0) + 1 : 1;
          student.lastActiveDate = today;
        }
        localStorage.setItem("edu_student_user", JSON.stringify(student));

        // Save activity log
        const actRaw = localStorage.getItem("edu_activity_log");
        const log: Array<{ title: string; time: string; score: string | null; type: string }> = actRaw ? JSON.parse(actRaw) : [];
        log.unshift({
          title: `Completed: ${test?.title ?? "Quiz"}`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          score: `${correct}/${questions.length}`,
          type: "quiz",
        });
        localStorage.setItem("edu_activity_log", JSON.stringify(log.slice(0, 20)));
      }
    } catch { /* ignore */ }

    setPhase("result");
  }

  function calcScore() {
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.ans) correct++;
    });
    return { correct, wrong: Object.keys(answers).length - correct, unattempted: questions.length - Object.keys(answers).length };
  }

  function fmtTime(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!test) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-40" />
          <h2 className="text-xl font-bold mb-2">Test not found</h2>
          <Link href="/dashboard"><Button>Back to Dashboard</Button></Link>
        </div>
      </Layout>
    );
  }

  /* ── Info Screen ── */
  if (phase === "info") {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="mb-6 gap-1.5">
              <ChevronLeft className="h-4 w-4" /> Back to Dashboard
            </Button>
          </Link>

          <div className="bg-card border rounded-2xl p-8 shadow-sm">
            <div className="flex items-start gap-5 mb-8">
              <div className="h-16 w-16 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                <ClipboardList className="h-8 w-8 text-indigo-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold mb-1">{test.title}</h1>
                <p className="text-muted-foreground">{test.subject}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant={test.difficulty === "hard" ? "destructive" : test.difficulty === "medium" ? "secondary" : "outline"}>
                    {test.difficulty}
                  </Badge>
                  {test.negativeMarking && (
                    <Badge variant="secondary" className="text-amber-600 bg-amber-100 dark:bg-amber-900/30">Negative Marking</Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {[
                { label: "Questions", value: test.questionCount, icon: FileText },
                { label: "Duration", value: `${test.duration} min`, icon: Timer },
                { label: "Max Marks", value: test.maxScore, icon: Star },
                { label: "Attempted By", value: `${(test.attemptedBy / 1000).toFixed(1)}K`, icon: CheckCircle },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="bg-muted/40 rounded-xl p-4 text-center">
                  <Icon className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <p className="text-lg font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>

            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-5 mb-8">
              <h3 className="font-semibold mb-3 flex items-center gap-2 text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-4 w-4" /> Instructions
              </h3>
              <ul className="text-sm text-amber-800 dark:text-amber-300 space-y-1.5 list-disc list-inside">
                <li>The timer starts as soon as you click "Start Test".</li>
                <li>Each question has 4 options — select the most appropriate one.</li>
                {test.negativeMarking && <li>Negative marking applies: -1 for each wrong answer.</li>}
                <li>You can navigate between questions freely before submitting.</li>
                <li>Click "Submit Test" or wait for the timer to finish.</li>
              </ul>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Average score: <strong>{test.avgScore}/{test.maxScore}</strong></p>
              <Button size="lg" className="px-8 gap-2" onClick={() => { setCurrentQ(0); setPhase("taking"); }}>
                <ClipboardList className="h-5 w-5" /> Start Test
              </Button>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  /* ── Test Taking Screen ── */
  if (phase === "taking") {
    const q = questions[currentQ];
    const answered = Object.keys(answers).length;
    return (
      <Layout>
        <div className="container mx-auto px-4 py-6 max-w-3xl">
          {/* Top bar */}
          <div className="flex items-center justify-between mb-6 bg-card border rounded-xl px-5 py-3 shadow-sm">
            <div>
              <p className="text-sm font-medium">{test.title}</p>
              <p className="text-xs text-muted-foreground">{answered}/{questions.length} answered</p>
            </div>
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono font-bold text-sm ${timeLeft < 300 ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-muted"}`}>
                <Clock className="h-4 w-4" /> {fmtTime(timeLeft)}
              </div>
              <Button size="sm" variant="destructive" onClick={handleSubmit}>Submit</Button>
            </div>
          </div>

          {/* Progress */}
          <Progress value={(answered / questions.length) * 100} className="h-1.5 mb-6" />

          {/* Question */}
          <Card className="p-6 mb-4 shadow-sm">
            <div className="flex items-start gap-3 mb-6">
              <span className="h-7 w-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center shrink-0">{currentQ + 1}</span>
              <p className="text-base font-medium leading-relaxed">{q.q}</p>
            </div>
            <div className="space-y-3">
              {q.opts.map((opt, i) => {
                const selected = answers[currentQ] === i;
                return (
                  <button
                    key={i}
                    onClick={() => setAnswers((a) => ({ ...a, [currentQ]: i }))}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-all text-sm ${
                      selected
                        ? "border-primary bg-primary/10 text-primary font-medium"
                        : "border-border hover:border-primary/40 hover:bg-muted/50"
                    }`}
                  >
                    <span className="font-semibold mr-2">{String.fromCharCode(65 + i)}.</span> {opt}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <Button variant="outline" disabled={currentQ === 0} onClick={() => setCurrentQ((q) => q - 1)} className="gap-1.5">
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            <div className="flex flex-wrap gap-1.5 max-w-xs justify-center">
              {questions.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentQ(i)}
                  className={`h-7 w-7 rounded text-xs font-medium transition-all ${
                    i === currentQ ? "bg-primary text-primary-foreground" :
                    answers[i] !== undefined ? "bg-green-500 text-white" :
                    "bg-muted text-muted-foreground hover:bg-muted-foreground/20"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {currentQ < questions.length - 1 ? (
              <Button onClick={() => setCurrentQ((q) => q + 1)} className="gap-1.5">
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} variant="destructive" className="gap-1.5">
                Submit <CheckCircle className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </Layout>
    );
  }

  /* ── Result Screen ── */
  const { correct, wrong, unattempted } = calcScore();
  const scorePercent = Math.round((correct / questions.length) * 100);
  const passed = scorePercent >= 50;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="bg-card border rounded-2xl p-8 shadow-sm text-center mb-6">
          <div className={`h-20 w-20 rounded-full mx-auto mb-4 flex items-center justify-center ${passed ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"}`}>
            {passed
              ? <Trophy className="h-10 w-10 text-green-600" />
              : <AlertCircle className="h-10 w-10 text-red-500" />}
          </div>
          <h2 className="text-2xl font-bold mb-1">{passed ? "Great Job!" : "Keep Practicing!"}</h2>
          <p className="text-muted-foreground mb-6">{test.title}</p>
          <div className="text-5xl font-bold mb-2 text-primary">{scorePercent}%</div>
          <Progress value={scorePercent} className="h-3 mb-6" />
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
              <p className="text-2xl font-bold text-green-600">{correct}</p>
              <p className="text-xs text-muted-foreground">Correct</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4">
              <p className="text-2xl font-bold text-red-500">{wrong}</p>
              <p className="text-xs text-muted-foreground">Wrong</p>
            </div>
            <div className="bg-muted/50 rounded-xl p-4">
              <p className="text-2xl font-bold">{unattempted}</p>
              <p className="text-xs text-muted-foreground">Skipped</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => { setAnswers({}); setCurrentQ(0); setPhase("taking"); }}>
            Retake Test
          </Button>
          <Link href="/dashboard" className="flex-1">
            <Button className="w-full">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}

function Trophy(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}
