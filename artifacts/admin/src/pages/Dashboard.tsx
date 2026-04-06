import { useGetDashboardStats } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Users, BookOpen, TrendingUp, Flame, Star, CheckCircle, Loader2, DollarSign } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

interface MonthlyDataPoint {
  month: string;
  revenue: number;
  students: number;
}

function StatCard({ label, value, icon: Icon, color, sub }: { label: string; value: string | number; icon: React.ElementType; color: string; sub?: string }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-sm font-medium">{label}</span>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function StatusBadge({ type }: { type: string }) {
  const styles: Record<string, string> = {
    enrollment: "bg-blue-500/10 text-blue-500",
    course_published: "bg-green-500/10 text-green-500",
    test_completed: "bg-violet-500/10 text-violet-500",
    new_user: "bg-orange-500/10 text-orange-500",
  };
  const labels: Record<string, string> = {
    enrollment: "Enrollment",
    course_published: "Published",
    test_completed: "Test",
    new_user: "New User",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[type] ?? "bg-muted text-muted-foreground"}`}>
      {labels[type] ?? type}
    </span>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="h-[200px] flex flex-col items-center justify-center gap-2 text-center">
      <DollarSign className="w-8 h-8 text-muted-foreground/20" />
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xs text-muted-foreground">Data will appear as activity is recorded</p>
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  const { data: revenueData, isLoading: chartLoading } = useQuery<{ monthlyRevenue: MonthlyDataPoint[] }>({
    queryKey: ["dashboard-monthly"],
    queryFn: () => apiFetch("/api/analytics/revenue"),
  });

  const monthlyData = revenueData?.monthlyRevenue ?? [];

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-24 bg-card border border-card-border rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const formatCurrency = (n: number) =>
    n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${n.toLocaleString()}`;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Platform overview and key metrics</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={stats.totalUsers.toLocaleString()} icon={Users} color="bg-primary/10 text-primary" sub={`+${stats.newUsersToday} today`} />
        <StatCard label="Total Courses" value={stats.totalCourses.toLocaleString()} icon={BookOpen} color="bg-green-500/10 text-green-500" sub={`+${stats.newCoursesToday} today`} />
        <StatCard label="Revenue" value={formatCurrency(stats.totalRevenue)} icon={TrendingUp} color="bg-orange-500/10 text-orange-500" sub="All time" />
        <StatCard label="Active Streaks" value={stats.activeStreaks.toLocaleString()} icon={Flame} color="bg-red-500/10 text-red-500" sub="Students on streak" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Students" value={stats.totalStudents.toLocaleString()} icon={Users} color="bg-blue-500/10 text-blue-500" />
        <StatCard label="Educators" value={stats.totalEducators.toLocaleString()} icon={Users} color="bg-violet-500/10 text-violet-500" />
        <StatCard label="Avg Rating" value={stats.avgRating.toFixed(1)} icon={Star} color="bg-yellow-500/10 text-yellow-500" />
        <StatCard label="Lessons Done" value={stats.totalLessonsCompleted.toLocaleString()} icon={CheckCircle} color="bg-teal-500/10 text-teal-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Revenue (12 Months)</h2>
          {chartLoading ? (
            <div className="h-[200px] flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : monthlyData.length === 0 ? (
            <EmptyChart label="No revenue recorded yet" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                  formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.1)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Student Enrollments (Monthly)</h2>
          {chartLoading ? (
            <div className="h-[200px] flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : monthlyData.length === 0 ? (
            <EmptyChart label="No enrollment data yet" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                  formatter={(v: number) => [v.toLocaleString(), "Enrollments"]}
                />
                <Bar dataKey="students" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {stats.recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>
            ) : (
              stats.recentActivity.map(item => (
                <div key={item.id} className="flex items-start gap-3">
                  <StatusBadge type={item.type} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{item.message}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.user} · {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Top Courses</h2>
          {stats.topCourses.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No courses yet</p>
          ) : (
            <div className="space-y-3">
              {stats.topCourses.slice(0, 5).map((course, i) => (
                <div key={course.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{course.title}</p>
                    <p className="text-xs text-muted-foreground">{course.studentsCount.toLocaleString()} students · ₹{course.price.toLocaleString()}</p>
                  </div>
                  <span className="text-xs font-semibold text-yellow-500">{course.rating.toFixed(1)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
