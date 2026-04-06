import { useParams, Link, useLocation } from "wouter";
import { useGetCourse } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { getStudentUser } from "@/lib/session";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FeedbackModal } from "@/components/FeedbackModal";
import { DoubtsPanel } from "@/components/DoubtsPanel";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Lock, CheckCircle, PlayCircle, FileText, BookOpen,
  ChevronLeft, SkipForward, Download, ClipboardList, ExternalLink,
  Star, MessageSquare,
} from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";

function getLastPlayedLesson(courseId: string): string | null {
  try { return localStorage.getItem(`edu_last_played_${courseId}`); } catch { return null; }
}
function saveLastPlayedLesson(courseId: string, lessonId: string) {
  try { localStorage.setItem(`edu_last_played_${courseId}`, lessonId); } catch { /* ignore */ }
}

interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

interface Lesson {
  id: string;
  title: string;
  type: "video" | "pdf" | "quiz";
  videoUrl?: string;
  pdfUrl?: string;
  duration?: string;
  orderIndex: number;
  content?: QuizQuestion[];
}

/* ─── Inline Quiz Player ─── */
function saveQuizResult(lessonTitle: string, score: number, total: number) {
  try {
    const log = JSON.parse(localStorage.getItem("edu_activity_log") || "[]");
    log.unshift({ title: lessonTitle, time: new Date().toLocaleString(), score: `${score}/${total}`, type: "quiz" });
    localStorage.setItem("edu_activity_log", JSON.stringify(log.slice(0, 50)));
    const user = JSON.parse(localStorage.getItem("edu_student_user") || "null");
    if (user) {
      user.xp = (user.xp || 0) + score * 10;
      localStorage.setItem("edu_student_user", JSON.stringify(user));
    }
  } catch { /* ignore */ }
}

function InlineQuizPlayer({ lesson, onDone }: { lesson: Lesson; onDone?: () => void }) {
  const questions: QuizQuestion[] = Array.isArray(lesson.content) ? lesson.content : [];
  const [phase, setPhase] = useState<"start" | "playing" | "finished">("start");
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [score, setScore] = useState(0);

  // Reset if lesson changes
  useEffect(() => {
    setPhase("start");
    setCurrentQ(0);
    setSelected(null);
    setAnswers([]);
    setScore(0);
  }, [lesson.id]);

  if (questions.length === 0) {
    return (
      <div className="rounded-xl border bg-card shadow-sm p-8 text-center text-muted-foreground">
        <ClipboardList className="h-10 w-10 mx-auto mb-3 opacity-30" />
        <p className="font-medium">No questions added yet.</p>
        <p className="text-sm mt-1">The educator hasn't added questions to this quiz.</p>
      </div>
    );
  }

  if (phase === "start") {
    return (
      <div className="rounded-xl border bg-card shadow-sm p-8">
        <div className="flex items-start gap-5 mb-8">
          <div className="h-16 w-16 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
            <ClipboardList className="h-8 w-8 text-indigo-600" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Course Quiz</p>
            <h3 className="text-xl font-bold mb-1">{lesson.title}</h3>
            {lesson.duration && <p className="text-sm text-muted-foreground">{lesson.duration}</p>}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Questions", value: `${questions.length}` },
            { label: "Format", value: "MCQ" },
            { label: "Attempts", value: "Unlimited" },
          ].map((item) => (
            <div key={item.label} className="bg-muted/40 rounded-lg p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
              <p className="font-semibold text-sm">{item.value}</p>
            </div>
          ))}
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-6 text-sm text-amber-800 dark:text-amber-300">
          <strong>Instructions:</strong> Read each question carefully. Select one answer per question. Your score will be shown at the end.
        </div>
        <Button size="lg" className="gap-2 w-full sm:w-auto px-8" onClick={() => setPhase("playing")}>
          <ClipboardList className="h-5 w-5" /> Start Quiz
        </Button>
      </div>
    );
  }

  if (phase === "playing") {
    const q = questions[currentQ];
    const isLast = currentQ === questions.length - 1;
    const handleNext = () => {
      const newAnswers = [...answers, selected];
      setAnswers(newAnswers);
      if (isLast) {
        const finalScore = newAnswers.reduce<number>((acc, ans, i) => acc + (ans === questions[i].correctIndex ? 1 : 0), 0);
        setScore(finalScore);
        saveQuizResult(lesson.title, finalScore, questions.length);
        setPhase("finished");
      } else {
        setCurrentQ(currentQ + 1);
        setSelected(null);
      }
    };
    return (
      <div className="rounded-xl border bg-card shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Question {currentQ + 1} / {questions.length}
          </span>
          <div className="w-32 h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 transition-all" style={{ width: `${((currentQ) / questions.length) * 100}%` }} />
          </div>
        </div>
        <h3 className="text-base font-semibold mb-5">{q.text}</h3>
        <div className="space-y-3 mb-6">
          {q.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all ${
                selected === i
                  ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium"
                  : "border-border hover:border-indigo-300 hover:bg-muted/50"
              }`}
            >
              <span className="font-semibold mr-2">{String.fromCharCode(65 + i)}.</span>{opt}
            </button>
          ))}
        </div>
        <Button disabled={selected === null} className="w-full" onClick={handleNext}>
          {isLast ? "Submit Quiz" : "Next Question"}
        </Button>
      </div>
    );
  }

  // Finished
  const pct = Math.round((score / questions.length) * 100);
  return (
    <div className="rounded-xl border bg-card shadow-sm p-8 text-center">
      <div className={`h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-4 ${pct >= 60 ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"}`}>
        <span className={`text-2xl font-bold ${pct >= 60 ? "text-green-600" : "text-red-600"}`}>{pct}%</span>
      </div>
      <h3 className="text-xl font-bold mb-1">{pct >= 60 ? "Well done!" : "Keep practicing!"}</h3>
      <p className="text-muted-foreground mb-6">You scored <strong>{score}</strong> out of <strong>{questions.length}</strong></p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button variant="outline" onClick={() => { setPhase("start"); setCurrentQ(0); setSelected(null); setAnswers([]); setScore(0); }}>
          Retake Quiz
        </Button>
        {onDone && <Button onClick={onDone}>Next Lesson</Button>}
      </div>
    </div>
  );
}

/* ─── Login Gate Overlay for Video ─── */
function LoginLockedVideo({ onLogin }: { onLogin: () => void }) {
  const [showMsg, setShowMsg] = useState(false);
  return (
    <div className="relative aspect-video bg-black rounded-xl overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 opacity-90" />
      <div
        className="absolute inset-0 flex flex-col items-center justify-center gap-4 cursor-pointer select-none"
        onClick={() => setShowMsg(true)}
      >
        <div className="w-16 h-16 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm">
          <Lock className="h-8 w-8 text-white/80" />
        </div>
        <p className="text-white/70 text-sm font-medium">Login required to watch this video</p>
        <p className="text-white/40 text-xs">Click to continue</p>
      </div>
      {showMsg && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-10">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-xs w-full mx-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-2">Login Required</h3>
            <p className="text-sm text-muted-foreground mb-5">
              Please log in to your account to watch course videos and track your progress.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={onLogin}
                className="w-full bg-primary text-primary-foreground text-sm font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
              >
                Log In to Watch
              </button>
              <button
                onClick={() => setShowMsg(false)}
                className="w-full text-sm text-muted-foreground py-2 hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Drive / YouTube embed helper ─── */
function getEmbedUrl(url: string): string | null {
  const driveFile = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFile) return `https://drive.google.com/file/d/${driveFile[1]}/preview`;
  const driveOpen = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpen) return `https://drive.google.com/file/d/${driveOpen[1]}/preview`;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`;
  if (url.includes("youtube.com/embed/") || (url.includes("drive.google.com") && url.includes("/preview"))) return url;
  return null;
}

function EmbedPlayer({ embedUrl, onEnded }: { embedUrl: string; onEnded?: () => void }) {
  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-lg">
      <iframe
        src={embedUrl}
        className="w-full h-full border-0"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        title="Video player"
      />
    </div>
  );
}

/* ─── Custom Video Player ─── */
function VideoPlayer({ src, onEnded }: { src: string; onEnded?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { mediaDevices?: MediaDevices };
    if (!nav.mediaDevices?.getDisplayMedia) return;
    const original = nav.mediaDevices.getDisplayMedia.bind(nav.mediaDevices);
    nav.mediaDevices.getDisplayMedia = async (opts?: DisplayMediaStreamOptions) => {
      const stream = await original(opts);
      setIsCapturing(true);
      videoRef.current?.pause();
      stream.getVideoTracks().forEach((track) => {
        track.addEventListener("ended", () => setIsCapturing(false));
      });
      return stream;
    };
    return () => { nav.mediaDevices!.getDisplayMedia = original; };
  }, []);

  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3000);
  }, [playing]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.src = src;
    v.load();
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTime(v.currentTime);
    const onMeta = () => setDuration(v.duration);
    const onEnded_ = () => { setPlaying(false); onEnded?.(); };
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("ended", onEnded_);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("ended", onEnded_);
    };
  }, [onEnded]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
    resetHideTimer();
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }

  function changeVolume(val: number) {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    setVolume(val);
    setMuted(val === 0);
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const v = videoRef.current;
    const bar = progressRef.current;
    if (!v || !bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * v.duration;
  }

  function changeSpeed(s: number) {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = s;
    setSpeed(s);
    setShowSpeedMenu(false);
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen();
    else document.exitFullscreen();
  }

  function fmt(s: number) {
    if (!isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  const pct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="relative bg-black w-full aspect-video select-none group"
      onMouseMove={resetHideTimer}
      onMouseLeave={() => playing && setShowControls(false)}
      onClick={(e) => { if ((e.target as HTMLElement).tagName === "DIV") togglePlay(); }}
    >
      <video
        ref={videoRef}
        className="w-full h-full"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onContextMenu={(e) => e.preventDefault()}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
      />

      {/* Screen-capture blackout overlay */}
      {isCapturing && (
        <div className="absolute inset-0 bg-black z-50 flex flex-col items-center justify-center gap-3 pointer-events-none">
          <div className="text-5xl">🔒</div>
          <p className="text-white text-lg font-semibold">Screen recording is not allowed</p>
          <p className="text-white/60 text-sm">Stop screen recording to resume the video</p>
        </div>
      )}

      {/* Big play button overlay when paused */}
      {!playing && !isCapturing && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="h-20 w-20 rounded-full bg-black/60 flex items-center justify-center">
            <Play className="h-10 w-10 text-white ml-1 fill-white" />
          </div>
        </div>
      )}

      {/* Controls */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-3 pt-8 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress bar */}
        <div
          ref={progressRef}
          className="w-full h-1.5 bg-white/30 rounded-full mb-3 cursor-pointer group/bar relative"
          onClick={seek}
        >
          <div className="h-full bg-primary rounded-full relative" style={{ width: `${pct}%` }}>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 h-3.5 w-3.5 bg-white rounded-full opacity-0 group-hover/bar:opacity-100 transition-opacity shadow" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {/* Play/Pause */}
            <button onClick={togglePlay} className="text-white hover:text-primary transition-colors p-1">
              {playing
                ? <Pause className="h-5 w-5 fill-current" />
                : <Play className="h-5 w-5 fill-current ml-0.5" />}
            </button>

            {/* Volume */}
            <button onClick={toggleMute} className="text-white hover:text-primary transition-colors p-1">
              {muted || volume === 0
                ? <VolumeX className="h-5 w-5" />
                : <Volume2 className="h-5 w-5" />}
            </button>
            <input
              type="range" min={0} max={1} step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="w-16 h-1 accent-primary cursor-pointer"
            />

            {/* Time */}
            <span className="text-white text-xs font-mono">{fmt(currentTime)} / {fmt(duration)}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Speed */}
            <div className="relative">
              <button
                onClick={() => setShowSpeedMenu((v) => !v)}
                className="text-white hover:text-primary transition-colors text-xs font-bold px-2 py-1 border border-white/30 rounded hover:border-primary/60"
              >
                {speed}x
              </button>
              {showSpeedMenu && (
                <div className="absolute bottom-full right-0 mb-2 bg-black/95 border border-white/20 rounded-lg overflow-hidden shadow-xl z-50">
                  <div className="px-3 py-1.5 text-xs text-white/60 font-semibold border-b border-white/10">
                    Playback Speed
                  </div>
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      onClick={() => changeSpeed(s)}
                      className={`block w-full text-left px-4 py-2 text-sm transition-colors ${s === speed ? "bg-primary text-white" : "text-white hover:bg-white/10"}`}
                    >
                      {s === 1 ? "1x (Normal)" : `${s}x`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fullscreen */}
            <button onClick={toggleFullscreen} className="text-white hover:text-primary transition-colors p-1">
              {fullscreen
                ? <Minimize className="h-5 w-5" />
                : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Learn Page ─── */
export default function LearnPage() {
  const params = useParams();
  const courseId = params.id || "";
  const [, setLocation] = useLocation();
  const studentUser = getStudentUser();
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"videos" | "pdfs" | "tests">("videos");
  const [showFeedback, setShowFeedback] = useState(false);
  const [showDoubts, setShowDoubts] = useState(false);

  const { data: course, isLoading: courseLoading } = useGetCourse(courseId, {
    query: { enabled: !!courseId, queryKey: ["/api/courses", courseId] }
  });

  const { data: lessonsData, isLoading: lessonsLoading } = useQuery({
    queryKey: ["/api/courses/lessons", courseId],
    enabled: !!courseId,
    queryFn: async () => {
      const res = await fetch(`/api/courses/${courseId}/lessons`);
      if (!res.ok) return { lessons: [] };
      return res.json() as Promise<{ lessons: Lesson[] }>;
    },
  });

  const { data: enrollmentsData } = useQuery({
    queryKey: ["/api/enrollments", studentUser?.id],
    enabled: !!studentUser?.id,
    queryFn: async () => {
      const res = await fetch(`/api/enrollments?userId=${studentUser!.id}`);
      if (!res.ok) return { enrollments: [], total: 0 };
      return res.json() as Promise<{ enrollments: Array<{ courseId: number }>, total: number }>;
    },
  });

  const isEnrolled = enrollmentsData?.enrollments?.some(
    (e) => e.courseId === Number(courseId)
  ) ?? false;

  const lessons = lessonsData?.lessons ?? [];

  // Restore last played lesson from localStorage on mount
  useEffect(() => {
    if (lessons.length === 0 || activeLesson) return;
    const lastId = getLastPlayedLesson(courseId);
    const lastLesson = lastId ? lessons.find((l) => l.id === lastId) : null;
    setActiveLesson(lastLesson ?? lessons[0]);
  }, [lessons]);

  // Save last played video lesson to localStorage whenever it changes
  useEffect(() => {
    if (activeLesson?.type === "video") {
      saveLastPlayedLesson(courseId, activeLesson.id);
    }
  }, [activeLesson?.id]);

  // Auto-switch sidebar tab to match the active lesson type
  useEffect(() => {
    if (!activeLesson) return;
    if (activeLesson.type === "video") setSidebarTab("videos");
    else if (activeLesson.type === "pdf") setSidebarTab("pdfs");
    else if (activeLesson.type === "quiz") setSidebarTab("tests");
  }, [activeLesson?.id, activeLesson?.type]);

  function canWatch(lesson: Lesson, idx: number): boolean {
    if (!course) return false;
    if (course.isFree) return true;                      // all free
    if (isEnrolled) return true;                         // enrolled: all unlocked
    if (lessons.length <= 1) return false;               // single lesson course: all locked
    return idx === 0;                                    // paid + not enrolled: only first (if 2+ lessons)
  }

  function handleLessonClick(lesson: Lesson, idx: number) {
    if (!canWatch(lesson, idx)) {
      // Redirect to course detail to buy
      setLocation(`/courses/${courseId}`);
      return;
    }
    setActiveLesson(lesson);
  }

  function goNextLesson() {
    if (!activeLesson) return;
    const idx = lessons.findIndex((l) => l.id === activeLesson.id);
    const nextSameType = lessons.slice(idx + 1).find((l) => l.type === activeLesson.type);
    if (nextSameType) {
      const nextIdx = lessons.findIndex((l) => l.id === nextSameType.id);
      if (canWatch(nextSameType, nextIdx)) setActiveLesson(nextSameType);
    }
  }

  // Enrollment gate: wait for enrollment data to load before rendering
  const enrollmentsLoaded = !studentUser || enrollmentsData !== undefined;

  if (courseLoading || lessonsLoading || (studentUser && !enrollmentsLoaded)) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-64 mb-4" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Skeleton className="aspect-video w-full rounded-xl" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <p className="text-muted-foreground mb-4">Course not found.</p>
          <Link href="/courses"><Button>Browse Courses</Button></Link>
        </div>
      </Layout>
    );
  }

  // Gate: paid course — must be enrolled to access
  if (!course.isFree && !isEnrolled) {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <Lock className="w-10 h-10 text-amber-600" />
            </div>
            <h1 className="text-2xl font-black mb-2">Course Locked</h1>
            <p className="text-muted-foreground mb-6">
              You need to purchase <span className="font-semibold text-foreground">{course.title}</span> before you can access its content.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {studentUser ? (
                <Link href={`/courses/${courseId}/checkout`}>
                  <Button size="lg" className="w-full sm:w-auto">
                    Buy Now · ₹{course.price || 4999}
                  </Button>
                </Link>
              ) : (
                <Link href="/auth">
                  <Button size="lg" className="w-full sm:w-auto">Login to Purchase</Button>
                </Link>
              )}
              <Link href={`/courses/${courseId}`}>
                <Button size="lg" variant="outline" className="w-full sm:w-auto">View Course Details</Button>
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Top bar */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href={`/courses/${courseId}`}>
              <Button variant="ghost" size="sm" className="gap-1.5 shrink-0">
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="font-bold text-base truncate">{course.title}</h1>
              {activeLesson && (
                <p className="text-xs text-muted-foreground truncate">{activeLesson.title}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(isEnrolled || course.isFree) && studentUser && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-yellow-600 border-yellow-300 hover:bg-yellow-50 dark:border-yellow-700 dark:hover:bg-yellow-900/20"
                  onClick={() => setShowFeedback(true)}
                >
                  <Star className="h-3.5 w-3.5" /> Feedback
                </Button>
                <Button
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setShowDoubts(true)}
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Ask a Doubt
                </Button>
              </>
            )}
            {isEnrolled ? (
              <Badge variant="secondary" className="gap-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                <CheckCircle className="h-3 w-3" /> Enrolled
              </Badge>
            ) : course.isFree ? (
              <Badge variant="secondary" className="gap-1 bg-green-100 text-green-700">
                <CheckCircle className="h-3 w-3" /> Free Course
              </Badge>
            ) : (
              <Link href={`/courses/${courseId}`}>
                <Button size="sm" className="gap-1.5">Buy Now · ₹{course.price || 4999}</Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Video Player / Content */}
          <div className="lg:col-span-2 space-y-4">
            {activeLesson ? (
              <>
                {activeLesson.type === "video" ? (
                  !studentUser ? (
                    <LoginLockedVideo onLogin={() => setLocation("/auth")} />
                  ) : activeLesson.videoUrl ? (
                    (() => {
                      const embedUrl = getEmbedUrl(activeLesson.videoUrl);
                      return embedUrl ? (
                        <EmbedPlayer embedUrl={embedUrl} onEnded={goNextLesson} />
                      ) : (
                        <div className="rounded-xl overflow-hidden shadow-lg">
                          <VideoPlayer src={activeLesson.videoUrl} onEnded={goNextLesson} />
                        </div>
                      );
                    })()
                  ) : (
                    <div className="aspect-video bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        <PlayCircle className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p className="text-sm font-medium">No video URL uploaded yet.</p>
                      </div>
                    </div>
                  )
                ) : activeLesson.type === "pdf" ? (
                  /* ── PDF Section ── */
                  <div className="rounded-xl border bg-card shadow-sm p-8">
                    <div className="flex items-start gap-5">
                      <div className="h-16 w-16 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                        <FileText className="h-8 w-8 text-red-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Study Material · PDF</p>
                        <h3 className="text-xl font-bold mb-2">{activeLesson.title}</h3>
                        {activeLesson.duration && (
                          <p className="text-sm text-muted-foreground mb-4">{activeLesson.duration}</p>
                        )}
                        <div className="flex flex-wrap gap-3 mt-4">
                          {activeLesson.pdfUrl ? (
                            <>
                              <a href={activeLesson.pdfUrl} download target="_blank" rel="noreferrer">
                                <Button className="gap-2">
                                  <Download className="h-4 w-4" /> Download PDF
                                </Button>
                              </a>
                              <a href={activeLesson.pdfUrl} target="_blank" rel="noreferrer">
                                <Button variant="outline" className="gap-2">
                                  <ExternalLink className="h-4 w-4" /> Open in New Tab
                                </Button>
                              </a>
                            </>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">PDF file not uploaded yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* Inline PDF preview */}
                    {activeLesson.pdfUrl && (
                      <div className="mt-6 rounded-lg overflow-hidden border" style={{ height: 500 }}>
                        <iframe
                          src={`${activeLesson.pdfUrl}#toolbar=1&navpanes=0`}
                          className="w-full h-full"
                          title={activeLesson.title}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* ── Quiz / Test Section ── */
                  <InlineQuizPlayer lesson={activeLesson} onDone={goNextLesson} />
                )}

                {/* Lesson info */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold">{activeLesson.title}</h2>
                    {activeLesson.duration && (
                      <p className="text-sm text-muted-foreground mt-1">{activeLesson.duration}</p>
                    )}
                  </div>
                  {(() => {
                    const idx = lessons.findIndex((l) => l.id === activeLesson.id);
                    const nextSameType = lessons.slice(idx + 1).find((l) => l.type === activeLesson.type);
                    if (!nextSameType) return null;
                    const nextIdx = lessons.findIndex((l) => l.id === nextSameType.id);
                    return (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 shrink-0"
                        onClick={goNextLesson}
                        disabled={!canWatch(nextSameType, nextIdx)}
                      >
                        Next <SkipForward className="h-4 w-4" />
                      </Button>
                    );
                  })()}
                </div>
              </>
            ) : (
              <div className="aspect-video bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">Select a lesson to start watching</p>
                </div>
              </div>
            )}
          </div>

          {/* Lesson List Sidebar */}
          <div>
            <div className="bg-card border rounded-xl overflow-hidden">

              {/* 3 Tab Buttons */}
              {(() => {
                const videoLessons = lessons.filter((l) => l.type === "video");
                const pdfLessons = lessons.filter((l) => l.type === "pdf");
                const quizLessons = lessons.filter((l) => l.type === "quiz");

                function handleTabClick(tab: typeof sidebarTab) {
                  setSidebarTab(tab);
                  if (tab === "videos" && videoLessons.length > 0) {
                    const lastId = getLastPlayedLesson(courseId);
                    const lastLesson = lastId ? videoLessons.find((l) => l.id === lastId) : null;
                    const target = lastLesson ?? videoLessons[0];
                    const idx = lessons.findIndex((l) => l.id === target.id);
                    if (canWatch(target, idx)) setActiveLesson(target);
                  } else if (tab === "pdfs" && pdfLessons.length > 0) {
                    const first = pdfLessons[0];
                    const idx = lessons.findIndex((l) => l.id === first.id);
                    if (canWatch(first, idx)) setActiveLesson(first);
                  } else if (tab === "tests" && quizLessons.length > 0) {
                    const first = quizLessons[0];
                    const idx = lessons.findIndex((l) => l.id === first.id);
                    if (canWatch(first, idx)) setActiveLesson(first);
                  }
                }

                const tabBtn = (key: typeof sidebarTab, label: string, count: number, accent: string) => (
                  <button
                    key={key}
                    onClick={() => handleTabClick(key)}
                    className={`flex-1 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                      sidebarTab === key
                        ? `border-current ${accent}`
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                    {count > 0 && (
                      <span className="ml-1 text-[10px] bg-muted rounded-full px-1.5 py-0.5">{count}</span>
                    )}
                  </button>
                );

                const renderLessonList = (items: Lesson[], emptyIcon: React.ReactNode, emptyMsg: string) => {
                  if (items.length === 0) {
                    return (
                      <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                        {emptyIcon}
                        <p className="mt-2">{emptyMsg}</p>
                      </div>
                    );
                  }
                  return (
                    <div className="divide-y max-h-[65vh] overflow-y-auto">
                      {items.map((lesson) => {
                        const idx = lessons.findIndex((l) => l.id === lesson.id);
                        const unlocked = canWatch(lesson, idx);
                        const isActive = activeLesson?.id === lesson.id;
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => handleLessonClick(lesson, idx)}
                            className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors
                              ${isActive ? "bg-primary/10 border-l-2 border-primary" : "hover:bg-muted/50"}
                              ${!unlocked ? "opacity-60" : ""}`}
                          >
                            <div className="mt-0.5 shrink-0">
                              {!unlocked ? (
                                <Lock className="h-4 w-4 text-muted-foreground" />
                              ) : isActive && lesson.type === "video" ? (
                                <Play className="h-4 w-4 text-primary fill-primary" />
                              ) : lesson.type === "pdf" ? (
                                <FileText className={`h-4 w-4 ${isActive ? "text-red-500" : "text-red-400"}`} />
                              ) : (
                                <ClipboardList className={`h-4 w-4 ${isActive ? "text-indigo-500" : "text-indigo-400"}`} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium truncate ${isActive ? "text-primary" : ""}`}>
                                {lesson.title}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground">
                                {lesson.duration && <span>{lesson.duration}</span>}
                                {!unlocked && <span className="text-amber-600 font-medium">· Locked</span>}
                                {idx === 0 && !course.isFree && !isEnrolled && (
                                  <span className="text-green-600 font-medium">· Free preview</span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                };

                return (
                  <>
                    {/* Tab row */}
                    <div className="flex border-b">
                      {tabBtn("videos", "Videos", videoLessons.length, "text-primary")}
                      {tabBtn("pdfs", "PDFs", pdfLessons.length, "text-red-500")}
                      {tabBtn("tests", "Mock Tests", quizLessons.length, "text-indigo-500")}
                    </div>

                    {/* Tab content */}
                    {sidebarTab === "videos" && renderLessonList(
                      videoLessons,
                      <PlayCircle className="h-8 w-8 mx-auto opacity-30" />,
                      "No video lessons yet."
                    )}
                    {sidebarTab === "pdfs" && renderLessonList(
                      pdfLessons,
                      <FileText className="h-8 w-8 mx-auto opacity-30" />,
                      "No PDF materials yet."
                    )}
                    {sidebarTab === "tests" && renderLessonList(
                      quizLessons,
                      <ClipboardList className="h-8 w-8 mx-auto opacity-30" />,
                      "No quiz questions set for this course yet."
                    )}
                  </>
                );
              })()}

              {/* Buy prompt for locked courses */}
              {!course.isFree && !isEnrolled && (
                <div className="px-4 py-4 border-t bg-amber-50 dark:bg-amber-900/20">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-300 mb-1">
                    {lessons.length - 1} lessons locked
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mb-3">
                    Purchase this course to unlock all content.
                  </p>
                  <Link href={`/courses/${courseId}`}>
                    <Button size="sm" className="w-full">
                      Buy Now · ₹{course.price || 4999}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Feedback & Doubts modals */}
      {studentUser && course && (
        <>
          <FeedbackModal
            open={showFeedback}
            onClose={() => setShowFeedback(false)}
            userId={studentUser.id}
            userName={studentUser.name}
            courseId={courseId}
            courseTitle={course.title}
          />
          <DoubtsPanel
            open={showDoubts}
            onClose={() => setShowDoubts(false)}
            userId={studentUser.id}
            userName={studentUser.name}
            courseId={courseId}
            courseTitle={course.title}
          />
        </>
      )}
    </Layout>
  );
}
