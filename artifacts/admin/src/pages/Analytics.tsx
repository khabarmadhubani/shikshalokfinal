import { useGetRevenueAnalytics, useGetUserAnalytics } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from "recharts";
import { TrendingUp, Users, BookOpen, Clock, Play, UserCheck, Heart } from "lucide-react";

async function apiFetch<T>(path: string): Promise<T> {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
  const res = await fetch(`${base}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

interface ReelsAnalytics {
  totalReelsViews: number;
  totalLikes: number;
  courses: { id: string; title: string; instructor: string; reelsViewCount: number; likesCount: number; studentsCount: number; introVideoUrl?: string | null }[];
  educators: { id: string; name: string; followersCount: number }[];
}

const COLORS = ["hsl(249,100%,65%)", "hsl(22,100%,58%)", "hsl(142,72%,45%)", "hsl(47,95%,55%)", "hsl(199,89%,53%)"];

function MetricCard({ label, value, icon: Icon, sub, trend }: { label: string; value: string; icon: React.ElementType; sub?: string; trend?: number }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-muted-foreground text-sm">{label}</span>
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      {trend !== undefined && (
        <p className={`text-xs mt-1 font-medium ${trend >= 0 ? "text-green-500" : "text-red-500"}`}>
          {trend >= 0 ? "+" : ""}{trend}% from last month
        </p>
      )}
    </div>
  );
}

export default function Analytics() {
  const { data: revenue, isLoading: revLoading } = useGetRevenueAnalytics({});
  const { data: users, isLoading: usersLoading } = useGetUserAnalytics();
  const { data: reels } = useQuery<ReelsAnalytics>({
    queryKey: ["analytics-reels"],
    queryFn: () => apiFetch<ReelsAnalytics>("/api/analytics/reels"),
    refetchInterval: 30000,
  });

  const isLoading = revLoading || usersLoading;

  if (isLoading) {
    return (
      <div className="p-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => <div key={i} className="h-28 bg-card border border-card-border rounded-xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Platform performance and growth metrics</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total Revenue" value={`₹${((revenue?.totalRevenue ?? 0) / 100000).toFixed(1)}L`} icon={TrendingUp} />
        <MetricCard label="Subscription Revenue" value={`₹${((revenue?.subscriptionRevenue ?? 0) / 100000).toFixed(1)}L`} icon={BookOpen} />
        <MetricCard label="Total Users" value={(users?.totalUsers ?? 0).toLocaleString()} icon={Users} trend={users?.growthRate} />
        <MetricCard label="Avg Session" value={`${users?.avgSessionDuration ?? 0}m`} icon={Clock} sub="Per user per day" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Monthly Revenue</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenue?.monthlyRevenue ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }} formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]} />
              <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Weekly Signups</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={users?.weeklySignups ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }} />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Revenue by Category</h2>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="60%" height={200}>
              <PieChart>
                <Pie data={revenue?.revenueByCategory ?? []} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="revenue">
                  {(revenue?.revenueByCategory ?? []).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }} formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {(revenue?.revenueByCategory ?? []).map((item, i) => (
                <div key={item.category} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-xs text-foreground flex-1">{item.category}</span>
                  <span className="text-xs font-semibold text-foreground">{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Users by Role</h2>
          <div className="space-y-4 mt-6">
            {(users?.usersByRole ?? []).map((item, i) => (
              <div key={item.role} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground capitalize">{item.role}s</span>
                  <span className="font-semibold text-foreground">{item.count.toLocaleString()}</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${(item.count / (users?.totalUsers ?? 1)) * 100}%`, background: COLORS[i % COLORS.length] }}
                  />
                </div>
              </div>
            ))}
            <div className="pt-2 border-t border-border space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Retention Rate</span>
                <span className="font-semibold text-green-500">{users?.retentionRate}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Reels Analytics ── */}
      <div>
        <h2 className="text-base font-bold text-foreground mb-1 flex items-center gap-2">
          <Play className="w-4 h-4 text-primary" /> Reels Analytics
        </h2>
        <p className="text-xs text-muted-foreground mb-4">Live reel view counts and educator follower tracking from the mobile app</p>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
          <MetricCard label="Total Reel Views" value={(reels?.totalReelsViews ?? 0).toLocaleString()} icon={Play} sub="Across all courses" />
          <MetricCard label="Total Reel Likes" value={(reels?.totalLikes ?? 0).toLocaleString()} icon={Heart} sub="Across all courses" />
          <MetricCard label="Tracked Educators" value={(reels?.educators.length ?? 0).toString()} icon={UserCheck} sub="With follower data" />
          <MetricCard label="Top Educator" value={reels?.educators[0]?.name ?? "—"} icon={Users} sub={reels?.educators[0] ? `${reels.educators[0].followersCount.toLocaleString()} followers` : "No followers yet"} />
          <MetricCard label="Top Reel Course" value={reels?.courses[0] ? reels.courses[0].title.slice(0, 18) + (reels.courses[0].title.length > 18 ? "…" : "") : "—"} icon={BookOpen} sub={reels?.courses[0] ? `${reels.courses[0].reelsViewCount.toLocaleString()} views` : "No views yet"} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-card border border-card-border rounded-xl p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-primary" /> Top Courses by Reel Views
            </h3>
            {(reels?.courses.length ?? 0) === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No reel views recorded yet.<br />Views are tracked as users swipe through reels in the mobile app.</p>
            ) : (
              <div className="space-y-2.5">
                {(reels?.courses ?? []).slice(0, 8).map((c, i) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-4 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.instructor}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="flex items-center gap-1">
                        <Play className="w-3 h-3 text-primary" />
                        <span className="text-xs font-bold text-foreground">{c.reelsViewCount.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500" />
                        <span className="text-xs font-bold text-foreground">{(c.likesCount ?? 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-card border border-card-border rounded-xl p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-primary" /> Educators by Followers
            </h3>
            {(reels?.educators.length ?? 0) === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No educators found.</p>
            ) : (
              <div className="space-y-2.5">
                {(reels?.educators ?? []).slice(0, 8).map((e, i) => {
                  const maxF = reels?.educators[0]?.followersCount ?? 1;
                  return (
                    <div key={e.id} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-4 text-right shrink-0">{i + 1}</span>
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-primary">{e.name.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{e.name}</p>
                        <div className="h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${maxF > 0 ? (e.followersCount / maxF) * 100 : 0}%` }} />
                        </div>
                      </div>
                      <span className="text-xs font-bold text-foreground shrink-0">{e.followersCount.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
