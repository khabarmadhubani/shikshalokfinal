import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Award, BookOpen, CheckCircle, Clock, PlayCircle, Trophy, FileText, AlertCircle, Timer, Star, ShoppingBag, MessageSquare, Plus, Video, BookMarked, ChevronRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { getStudentUser, clearStudentUser } from "@/lib/session";
import { useListCourses, useListTests } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { DoubtsPanel } from "@/components/DoubtsPanel";
import { cn } from "@/lib/utils";

interface ActivityItem { title: string; time: string; score: string | null; type: string; }
interface Certificate {
  id: string; studentId: number; studentName: string; studentEmail: string;
  courseId: number; courseTitle: string; issuedBy: string; templateStyle: string; status: string; createdAt: string;
}

interface Recording {
  id: string;
  liveSessionId: string;
  educatorName: string;
  title: string;
  duration: number;
  viewCount: number;
  createdAt: string;
}

function formatDuration(secs: number): string {
  if (!secs) return "";
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function RecordingsTab() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const API = window.location.origin;

  useEffect(() => {
    fetch(`${API}/api/recordings`)
      .then(r => r.json())
      .then(data => setRecordings(Array.isArray(data) ? data : []))
      .catch(() => setRecordings([]))
      .finally(() => setLoading(false));
  }, []);

  if (playingId) {
    const rec = recordings.find(r => r.id === playingId);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">{rec?.title || "Recording"}</h3>
            <p className="text-sm text-muted-foreground">{rec?.educatorName}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setPlayingId(null)}>← Back</Button>
        </div>
        <div className="relative rounded-2xl overflow-hidden bg-black aspect-video">
          <video
            src={`${API}/api/recordings/${playingId}/stream`}
            controls
            autoPlay
            className="w-full h-full"
          />
        </div>
        <div className="flex gap-2 text-xs text-muted-foreground">
          {rec?.duration ? <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{formatDuration(rec.duration)}</span> : null}
        </div>
      </div>
    );
  }

  if (loading) return <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  if (recordings.length === 0) {
    return (
      <Card className="p-10 text-center border-dashed">
        <Video className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <p className="font-semibold mb-1">No recorded classes yet</p>
        <p className="text-muted-foreground text-sm">Recorded live sessions will appear here once available.</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {recordings.map(rec => (
        <Card key={rec.id} className="overflow-hidden hover:border-primary/50 transition-colors cursor-pointer group" onClick={() => setPlayingId(rec.id)}>
          <div className="aspect-video bg-muted flex items-center justify-center relative">
            <Video className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                <PlayCircle className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
            <span className="absolute top-2 left-2 bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-medium">🎥 Recorded</span>
            {rec.duration > 0 && <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1"><Clock className="h-2.5 w-2.5" />{formatDuration(rec.duration)}</span>}
          </div>
          <CardContent className="p-3">
            <p className="font-semibold text-sm line-clamp-1">{rec.title || "Live Class Recording"}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{rec.educatorName}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function getActivityLog(): ActivityItem[] {
  try {
    const raw = localStorage.getItem("edu_activity_log");
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

const FALLBACK_ACTIVITY: ActivityItem[] = [
  { title: "Welcome to ShikshaLok!", time: "Today", score: null, type: "info" },
];

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const user = getStudentUser();
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [activeTab, setActiveTab] = useState("courses");
  const [showDoubtsPanel, setShowDoubtsPanel] = useState(false);
  const [doubtsCourseId, setDoubtsCourseId] = useState<string | undefined>();
  const [doubtsCourseTitle, setDoubtsCourseTitle] = useState<string | undefined>();
  const initials = user
    ? `${user.name[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "S";

  const activityLog = getActivityLog();
  const displayedActivity = showAllActivity ? activityLog : activityLog.slice(0, 3);
  const activity = displayedActivity.length > 0 ? displayedActivity : FALLBACK_ACTIVITY;
  const testsTaken = activityLog.filter((a) => a.type === "quiz").length;
  const lastTestEntry = activityLog.find((a) => a.type === "quiz");
  const lastTestScore = lastTestEntry?.score ?? null;

  // Fetch certificates for this student
  const { data: certsData, isLoading: certsLoading } = useQuery({
    queryKey: ["/api/certificates", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const res = await fetch(`/api/certificates?studentId=${user!.id}`);
      if (!res.ok) return { certificates: [], total: 0 };
      return res.json() as Promise<{ certificates: Certificate[]; total: number }>;
    },
  });

  const myCertificates = certsData?.certificates ?? [];

  // Fetch this student's enrollments
  const { data: enrollmentsData, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ["/api/enrollments", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const res = await fetch(`/api/enrollments?userId=${user!.id}`);
      if (!res.ok) throw new Error("Failed to fetch enrollments");
      return res.json() as Promise<{ enrollments: Array<{ courseId: number; courseTitle: string; paidAmount: number; paymentMethod: string; status: string; createdAt: string }>, total: number }>;
    },
  });

  // Fetch all courses so we can get full details for enrolled ones
  const { data: coursesData, isLoading: coursesLoading } = useListCourses({
    query: { queryKey: ["/api/courses"] }
  });

  const { data: testsData, isLoading: testsLoading } = useListTests({
    query: { queryKey: ["/api/tests"] }
  });

  // Fetch this student's doubts
  const { data: myDoubts = [], isLoading: doubtsLoading } = useQuery({
    queryKey: ["/api/doubts", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const res = await fetch("/api/doubts");
      if (!res.ok) return [];
      const all: Array<{ id: string; userId: string; userName: string; courseId: string; courseTitle: string; title: string; status: string; createdAt: string }> = await res.json();
      return all.filter((d) => d.userId === user!.id);
    },
    refetchInterval: activeTab === "doubts" ? 10_000 : false,
  });

  const allCourses = coursesData?.courses ?? [];
  const tests = testsData?.tests ?? [];
  const enrollments = enrollmentsData?.enrollments ?? [];

  // Build enrolled course list with full details
  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));
  const enrolledCourses = allCourses.filter((c) => enrolledCourseIds.has(Number(c.id)));
  const firstCourse = enrolledCourses[0];

  const isLoading = enrollmentsLoading || coursesLoading;

  function handleLogout() {
    clearStudentUser();
    setLocation("/auth");
  }

  return (
    <Layout>
      <div className="bg-muted/20 border-b">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-primary/20 text-primary flex items-center justify-center text-2xl font-bold">
                {initials}
              </div>
              <div>
                <h1 className="text-2xl font-bold">Welcome back, {user ? user.name : "Student"}!</h1>
                <p className="text-muted-foreground">
                  {user ? user.email : "Sign in to track your progress"}
                  {user && user.streakDays > 0 ? ` • ${user.streakDays}-day streak 🔥` : ""}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Dashboard Area */}
          <div className="lg:col-span-2 space-y-8">

            {/* Continue Learning */}
            <section>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" /> Continue Learning
              </h2>

              {isLoading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : firstCourse ? (
                <Card className="border-border/50 overflow-hidden">
                  <div className="flex flex-col md:flex-row">
                    <div className="md:w-1/3 aspect-video md:aspect-auto relative bg-muted min-h-[140px]">
                      {firstCourse.thumbnailUrl ? (
                        <img src={firstCourse.thumbnailUrl} alt={firstCourse.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-primary bg-primary/10">
                          <BookOpen className="h-12 w-12 opacity-50" />
                        </div>
                      )}
                    </div>
                    <div className="p-6 md:w-2/3 flex flex-col justify-between">
                      <div>
                        <p className="text-sm font-medium text-primary mb-1">Pick up where you left off</p>
                        <h3 className="font-bold text-lg mb-2 line-clamp-2">{firstCourse.title}</h3>
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{firstCourse.description || "Continue your learning journey"}</p>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-2">
                          <span>{firstCourse.lessonsCount || 0} lessons</span>
                          <span className="text-muted-foreground">In progress</span>
                        </div>
                        <Progress value={30} className="h-2 bg-muted mb-4" />
                        <Link href={`/courses/${firstCourse.id}/learn`}>
                          <Button className="w-full sm:w-auto">Resume Course</Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                </Card>
              ) : (
                <Card className="p-8 text-center border-dashed">
                  <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="font-semibold mb-1">No courses yet</p>
                  <p className="text-muted-foreground text-sm mb-4">Enroll in a course to start learning.</p>
                  <Link href="/courses">
                    <Button>Browse Courses</Button>
                  </Link>
                </Card>
              )}
            </section>

            {/* Tabs */}
            <section>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-4">
                  <TabsTrigger value="courses">
                    My Courses
                    {enrolledCourses.length > 0 && (
                      <Badge variant="secondary" className="ml-2 h-5 text-xs">{enrolledCourses.length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="tests">
                    Mock Tests
                    {tests.length > 0 && (
                      <Badge variant="secondary" className="ml-2 h-5 text-xs">{tests.length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="certificates">Certificates</TabsTrigger>
                  <TabsTrigger value="recordings" className="gap-1.5">
                    <Video className="h-3.5 w-3.5" /> Recorded Lectures
                  </TabsTrigger>
                  <TabsTrigger value="doubts" className="gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" /> Doubts
                    {myDoubts.length > 0 && (
                      <Badge variant="secondary" className="ml-1 h-5 text-xs">{myDoubts.length}</Badge>
                    )}
                  </TabsTrigger>
                </TabsList>

                {/* My Courses Tab */}
                <TabsContent value="courses" className="space-y-4">
                  {isLoading ? (
                    Array.from({ length: 2 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-xl" />
                    ))
                  ) : enrolledCourses.length === 0 ? (
                    <Card className="p-10 text-center border-dashed">
                      <ShoppingBag className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                      <p className="font-semibold mb-1">No enrolled courses</p>
                      <p className="text-muted-foreground text-sm mb-4">
                        You haven't purchased or enrolled in any course yet.
                      </p>
                      <Link href="/courses">
                        <Button>Browse & Enroll</Button>
                      </Link>
                    </Card>
                  ) : (
                    enrolledCourses.map((course) => (
                      <Card key={course.id} className="p-4 flex gap-4 items-center border-border/50">
                        <div className="w-24 h-16 rounded-md overflow-hidden bg-muted flex-shrink-0">
                          {course.thumbnailUrl ? (
                            <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-primary bg-primary/10">
                              <BookOpen className="h-6 w-6 opacity-50" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-base truncate">{course.title}</h4>
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <span>{course.lessonsCount || 0} lessons</span>
                            <span>•</span>
                            <span className="text-green-600 font-medium">Enrolled</span>
                          </div>
                          <Progress value={0} className="h-1 w-32 mt-2" />
                        </div>
                        <Link href={`/courses/${course.id}/learn`}>
                          <Button variant="outline" size="sm" className="shrink-0">Continue</Button>
                        </Link>
                      </Card>
                    ))
                  )}

                  {!isLoading && enrolledCourses.length > 0 && (
                    <Link href="/courses">
                      <Button variant="outline" className="w-full border-dashed py-8 text-muted-foreground hover:text-foreground">
                        <BookOpen className="mr-2 h-4 w-4" /> Browse more courses
                      </Button>
                    </Link>
                  )}
                </TabsContent>

                {/* Mock Tests Tab */}
                <TabsContent value="tests" className="space-y-4">
                  {testsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 w-full rounded-xl" />
                    ))
                  ) : tests.length === 0 ? (
                    <Card className="p-8 text-center border-dashed">
                      <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground mb-2">No mock tests available yet.</p>
                      <p className="text-sm text-muted-foreground">Check back soon — tests will appear here once published.</p>
                    </Card>
                  ) : (
                    tests.map((test) => (
                      <Card key={test.id} className="p-4 border-border/50">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-base truncate">{test.title}</h4>
                              <p className="text-sm text-muted-foreground">{test.subject}</p>
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <FileText className="h-3 w-3" /> {test.questionCount} questions
                                </span>
                                <span className="flex items-center gap-1">
                                  <Timer className="h-3 w-3" /> {test.duration} min
                                </span>
                                <span className="flex items-center gap-1">
                                  <Star className="h-3 w-3" /> {test.maxScore} marks
                                </span>
                                <Badge
                                  variant={test.difficulty === "hard" ? "destructive" : test.difficulty === "medium" ? "secondary" : "outline"}
                                  className="text-xs h-4"
                                >
                                  {test.difficulty}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <Link href={`/tests/${test.id}`}>
                            <Button size="sm" className="shrink-0">Start Test</Button>
                          </Link>
                        </div>
                      </Card>
                    ))
                  )}
                </TabsContent>

                {/* Certificates Tab */}
                <TabsContent value="certificates">
                  {certsLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
                    </div>
                  ) : myCertificates.length === 0 ? (
                    <Card className="p-8 text-center border-dashed">
                      <Award className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                      <p className="font-semibold mb-1">No certificates yet</p>
                      <p className="text-muted-foreground text-sm">Complete a course to earn your first certificate.</p>
                    </Card>
                  ) : (
                    <div className="space-y-3">
                      {myCertificates.map((cert) => (
                        <Card key={cert.id} className="p-4 flex items-center gap-4 border-border/50">
                          <div className="h-12 w-12 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                            <Award className="h-6 w-6 text-yellow-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold truncate">{cert.courseTitle}</h4>
                            <p className="text-sm text-muted-foreground">Issued by {cert.issuedBy}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{new Date(cert.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
                          </div>
                          <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 shrink-0">
                            <CheckCircle className="h-3 w-3 mr-1" /> Issued
                          </Badge>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Recorded Lectures Tab */}
                <TabsContent value="recordings">
                  <RecordingsTab />
                </TabsContent>

                {/* Doubts Tab */}
                <TabsContent value="doubts" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">Your questions and educator replies</p>
                    <Button
                      size="sm"
                      className="gap-1.5"
                      onClick={() => { setDoubtsCourseId(undefined); setDoubtsCourseTitle(undefined); setShowDoubtsPanel(true); }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Ask a Doubt
                    </Button>
                  </div>

                  {doubtsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
                  ) : myDoubts.length === 0 ? (
                    <Card className="p-10 text-center border-dashed">
                      <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                      <p className="font-semibold mb-1">No doubts yet</p>
                      <p className="text-muted-foreground text-sm mb-4">
                        Got a question? Ask it and an educator will reply.
                      </p>
                      <Button
                        onClick={() => { setDoubtsCourseId(undefined); setDoubtsCourseTitle(undefined); setShowDoubtsPanel(true); }}
                        className="gap-2"
                      >
                        <Plus className="h-4 w-4" /> Ask Your First Doubt
                      </Button>
                    </Card>
                  ) : (
                    myDoubts.map((doubt) => (
                      <Card key={doubt.id} className="p-4 border-border/50">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className={cn(
                              "h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0",
                              doubt.status === "answered" ? "bg-green-100 dark:bg-green-900/30" : doubt.status === "closed" ? "bg-muted" : "bg-yellow-100 dark:bg-yellow-900/30"
                            )}>
                              <MessageSquare className={cn(
                                "h-5 w-5",
                                doubt.status === "answered" ? "text-green-600" : doubt.status === "closed" ? "text-muted-foreground" : "text-yellow-600"
                              )} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-sm truncate">{doubt.title}</h4>
                              {doubt.courseTitle && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <BookOpen className="h-3 w-3" /> {doubt.courseTitle}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {new Date(doubt.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge
                              variant="secondary"
                              className={cn(
                                "capitalize text-xs",
                                doubt.status === "answered" && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                                doubt.status === "open" && "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
                              )}
                            >
                              {doubt.status === "answered" && <CheckCircle className="h-3 w-3 mr-1" />}
                              {doubt.status}
                            </Badge>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDoubtsCourseId(doubt.courseId || undefined);
                                setDoubtsCourseTitle(doubt.courseTitle || undefined);
                                setShowDoubtsPanel(true);
                              }}
                            >
                              View Thread
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Learning Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-primary">{user?.xp ?? 0}</p>
                    <p className="text-xs text-muted-foreground">XP Points</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-amber-500">{user?.level ?? 1}</p>
                    <p className="text-xs text-muted-foreground">Level</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-green-500">{enrolledCourses.length}</p>
                    <p className="text-xs text-muted-foreground">Enrolled</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-purple-500">{testsTaken}</p>
                    <p className="text-xs text-muted-foreground">Tests Taken</p>
                  </div>
                </div>

                {/* Last test score */}
                {lastTestScore && (
                  <div className="flex items-center justify-between bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-xs font-semibold text-green-700 dark:text-green-400">Last Test Score</p>
                      <p className="text-sm font-bold text-green-800 dark:text-green-300">{lastTestScore}</p>
                    </div>
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  </div>
                )}

                {/* Available tests badge */}
                {tests.length > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{tests.length} tests available</span>
                    <Badge variant="secondary" className="text-xs">{tests.length} ready</Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            <Link href="/qbank" className="block">
              <Card className="border-border/50 hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <BookMarked className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">Question Bank</p>
                    <p className="text-xs text-muted-foreground">Practice MCQs · Quiz mode · Track accuracy</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>

            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activity.map((item, i) => {
                    const isQuiz = item.type === "quiz";
                    return (
                      <div key={i} className="flex gap-3">
                        <div className="mt-0.5">
                          {isQuiz
                            ? <CheckCircle className="h-4 w-4 text-green-500" />
                            : <PlayCircle className="h-4 w-4 text-primary" />
                          }
                        </div>
                        <div>
                          <p className="text-sm font-medium">{item.title}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <span>{item.time}</span>
                            {item.score && (
                              <>
                                <span>•</span>
                                <span className="font-medium text-foreground">Score: {item.score}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
              {activityLog.length > 3 && (
                <CardFooter className="pt-0">
                  <Button
                    variant="ghost"
                    className="w-full text-xs h-8"
                    onClick={() => setShowAllActivity((v) => !v)}
                  >
                    {showAllActivity ? "Show less" : `View all ${activityLog.length} activities`}
                  </Button>
                </CardFooter>
              )}
            </Card>
          </div>

        </div>
      </div>

      {/* Doubts Dialog */}
      {user && (
        <DoubtsPanel
          open={showDoubtsPanel}
          onClose={() => setShowDoubtsPanel(false)}
          userId={user.id}
          userName={user.name}
          courseId={doubtsCourseId}
          courseTitle={doubtsCourseTitle}
        />
      )}
    </Layout>
  );
}
