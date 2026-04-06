import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { BookOpen, Users, DollarSign, Star, TrendingUp, Video, Clock, Award, Heart, Play, Film, ThumbsUp, BarChart2 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

interface Course {
  id: string;
  title: string;
  instructor: string;
  studentsCount: number;
  rating: number;
  revenue: number;
  lessonsCount: number;
  status: string;
  isFree: boolean;
  price: number;
  reelsViewCount?: number;
  likesCount?: number;
  introVideoUrl?: string | null;
}

interface DailyEnrollment {
  date: string;
  count: number;
  revenue: number;
}

interface EnrollmentsResponse {
  enrollments: unknown[];
  total: number;
  totalRevenue: number;
  dailyData: DailyEnrollment[];
  courses: unknown[];
}

function aggregateToMonthly(dailyData: DailyEnrollment[]) {
  const map: Record<string, { month: string; revenue: number; students: number }> = {};
  for (const d of dailyData) {
    const dt = new Date(d.date);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short" });
    if (!map[key]) map[key] = { month: label, revenue: 0, students: 0 };
    map[key].revenue += d.revenue;
    map[key].students += d.count;
  }
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
}

export default function Dashboard() {
  const { user } = useAuth();

  // Use educatorId (educatorsTable PK) when available; this is set on login and
  // is always the correct ID for educator-panel API calls.
  const eduId = user?.educatorId ?? user?.id;

  const { data: coursesData } = useQuery({
    queryKey: ["educator-courses", eduId],
    queryFn: () => apiFetch<{ courses: Course[]; total: number }>(`/api/educator/courses?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
  });

  const { data: profileData } = useQuery({
    queryKey: ["educator-profile", eduId],
    queryFn: () => apiFetch<{ followersCount: number }>(`/api/educators/${eduId}`),
    enabled: !!user && !!eduId,
    refetchInterval: 10000,
  });

  const { data: enrollmentData } = useQuery({
    queryKey: ["educator-enrollments", eduId],
    queryFn: () => apiFetch<EnrollmentsResponse>(`/api/educator/enrollments?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
  });

  const courses = coursesData?.courses ?? [];
  const totalStudents = courses.reduce((s, c) => s + c.studentsCount, 0);
  const totalRevenue = courses.reduce((s, c) => s + c.revenue, 0);
  const totalReelViews = courses.reduce((s, c) => s + (c.reelsViewCount ?? 0), 0);
  const totalLikes = courses.reduce((s, c) => s + (c.likesCount ?? 0), 0);
  const followersCount = profileData?.followersCount ?? 0;
  const avgRating = courses.length > 0
    ? (courses.reduce((s, c) => s + c.rating, 0) / courses.filter(c => c.rating > 0).length || 0)
    : 0;
  const publishedCourses = courses.filter(c => c.status === "published");
  const monthlyData = aggregateToMonthly(enrollmentData?.dailyData ?? []);

  const stats = [
    {
      label: "My Courses",
      value: courses.length,
      sub: `${publishedCourses.length} published`,
      icon: BookOpen,
      color: "text-primary bg-primary/10",
    },
    {
      label: "Total Students",
      value: totalStudents.toLocaleString(),
      sub: "Across all courses",
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Followers",
      value: followersCount.toLocaleString(),
      sub: "Real-time follower count",
      icon: Heart,
      color: "text-rose-600 bg-rose-50",
    },
    {
      label: "Reel Views",
      value: totalReelViews.toLocaleString(),
      sub: "Total views across reels",
      icon: Play,
      color: "text-violet-600 bg-violet-50",
    },
    {
      label: "Reel Likes",
      value: totalLikes.toLocaleString(),
      sub: "Total likes on your reels",
      icon: ThumbsUp,
      color: "text-pink-600 bg-pink-50",
    },
    {
      label: "Total Revenue",
      value: `₹${totalRevenue.toLocaleString()}`,
      sub: "Lifetime earnings",
      icon: DollarSign,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Avg. Rating",
      value: avgRating > 0 ? avgRating.toFixed(1) : "—",
      sub: courses.filter(c => c.rating > 0).length > 0 ? `${courses.filter(c => c.rating > 0).length} rated courses` : "No ratings yet",
      icon: Star,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back, {user?.name}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Here is what is happening with your courses today.
          </p>
        </div>
        <Link href="/courses">
          <Button size="sm" className="gap-2">
            <BookOpen className="w-4 h-4" />
            Manage Courses
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map(s => (
          <div key={s.label} className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{s.label}</p>
                <p className="text-2xl font-bold text-foreground mt-1">{s.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                <s.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm">Revenue Trend</h2>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-[200px] flex flex-col items-center justify-center text-center gap-2">
              <BarChart2 className="w-8 h-8 text-muted-foreground/20" />
              <p className="text-sm text-muted-foreground">No revenue data yet</p>
              <p className="text-xs text-muted-foreground">Revenue will appear here as students enroll</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(168 76% 38%)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="hsl(168 76% 38%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]}
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                />
                <Area type="monotone" dataKey="revenue" stroke="hsl(168 76% 38%)" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-blue-600" />
            <h2 className="font-semibold text-sm">Student Enrollments</h2>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-[200px] flex flex-col items-center justify-center text-center gap-2">
              <Users className="w-8 h-8 text-muted-foreground/20" />
              <p className="text-sm text-muted-foreground">No enrollment data yet</p>
              <p className="text-xs text-muted-foreground">Monthly enrollments will appear here</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => [v.toLocaleString(), "Enrollments"]}
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                />
                <Bar dataKey="students" fill="hsl(196 78% 46%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-card border border-card-border rounded-xl shadow-sm">
        <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm">Top Performing Courses</h2>
          </div>
          <Link href="/courses">
            <button className="text-xs text-primary hover:underline">View all</button>
          </Link>
        </div>
        {courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="w-10 h-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">No courses yet</p>
            <p className="text-xs text-muted-foreground mt-1">Create your first course to get started</p>
            <Link href="/courses">
              <Button size="sm" className="mt-4">Create Course</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-card-border">
            {courses
              .sort((a, b) => b.studentsCount - a.studentsCount)
              .slice(0, 5)
              .map(c => (
                <div key={c.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Video className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{c.title}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Users className="w-3 h-3" /> {c.studentsCount} students
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {c.lessonsCount} lessons
                      </span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-foreground">₹{c.revenue.toLocaleString()}</p>
                    {c.rating > 0 && (
                      <p className="text-xs text-amber-600 flex items-center justify-end gap-0.5 mt-0.5">
                        <Star className="w-3 h-3 fill-amber-500 stroke-none" /> {c.rating.toFixed(1)}
                      </p>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                    c.status === "published" ? "bg-emerald-100 text-emerald-700" :
                    c.status === "draft" ? "bg-amber-100 text-amber-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {c.status}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Reel analytics per course */}
      {courses.some(c => c.introVideoUrl) && (
        <div className="bg-card border border-card-border rounded-xl shadow-sm">
          <div className="px-5 py-4 border-b border-card-border flex items-center gap-2">
            <Film className="w-4 h-4 text-violet-600" />
            <h2 className="font-semibold text-sm">Reel Analytics per Course</h2>
            <span className="ml-auto text-xs text-muted-foreground">{totalReelViews.toLocaleString()} views · {totalLikes.toLocaleString()} likes</span>
          </div>
          <div className="divide-y divide-card-border">
            {courses
              .filter(c => c.introVideoUrl)
              .sort((a, b) => (b.reelsViewCount ?? 0) - (a.reelsViewCount ?? 0))
              .map(c => {
                const maxViews = Math.max(...courses.filter(x => x.introVideoUrl).map(x => x.reelsViewCount ?? 0), 1);
                return (
                  <div key={c.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center flex-shrink-0">
                      <Film className="w-4 h-4 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{c.title}</p>
                      <div className="h-1.5 bg-muted rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${((c.reelsViewCount ?? 0) / maxViews) * 100}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="flex items-center gap-1 text-violet-700 font-semibold">
                        <Play className="w-3 h-3" />{(c.reelsViewCount ?? 0).toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1 text-pink-600 font-semibold">
                        <Heart className="w-3 h-3" />{(c.likesCount ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      <div className="bg-primary/5 border border-primary/20 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <Award className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground">Educator Highlights</p>
            <div className="flex flex-wrap gap-6 mt-3">
              <div>
                <p className="text-xs text-muted-foreground">XP Points</p>
                <p className="text-lg font-bold text-primary">{(user?.xp ?? 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Level</p>
                <p className="text-lg font-bold text-primary">{user?.level ?? 1}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Streak</p>
                <p className="text-lg font-bold text-primary">{user?.streakDays ?? 0} days</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Lessons</p>
                <p className="text-lg font-bold text-primary">{courses.reduce((s, c) => s + c.lessonsCount, 0)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
