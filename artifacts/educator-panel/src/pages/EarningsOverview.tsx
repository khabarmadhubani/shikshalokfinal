import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";
import { apiFetch } from "@/lib/api";
import {
  DollarSign, TrendingUp, Calendar, Wallet, EyeOff, Loader2,
  ArrowUpRight, ArrowDownRight, Minus,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from "recharts";

interface WalletSummary {
  educatorName: string;
  walletBalance: number;
  totalGrossRevenue: number;
  platformCut: number;
  commissionRate: number;
  educatorShare: number;
  totalPaid: number;
  totalEnrollments: number;
  courseCount: number;
  thisMonthRevenue: number;
  thisMonthNet: number;
  lastMonthRevenue: number;
  lastMonthNet: number;
  lastPayout: { amount: number; date: string; note: string } | null;
}

interface DailyData {
  date: string;
  count: number;
  revenue: number;
}

interface EnrollmentsResponse {
  dailyData: DailyData[];
  totalRevenue: number;
  enrollments: { id: number }[];
}

function TrendBadge({ current, previous }: { current: number; previous: number }) {
  if (previous === 0 && current === 0) return <span className="text-xs text-muted-foreground">No data yet</span>;
  if (previous === 0) return (
    <span className="inline-flex items-center gap-0.5 text-xs text-emerald-600 font-medium">
      <ArrowUpRight className="w-3 h-3" /> New
    </span>
  );
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return (
    <span className="inline-flex items-center gap-0.5 text-xs text-emerald-600 font-medium">
      <ArrowUpRight className="w-3 h-3" /> +{pct}% vs last month
    </span>
  );
  if (pct < 0) return (
    <span className="inline-flex items-center gap-0.5 text-xs text-red-500 font-medium">
      <ArrowDownRight className="w-3 h-3" /> {pct}% vs last month
    </span>
  );
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground font-medium">
      <Minus className="w-3 h-3" /> Same as last month
    </span>
  );
}

export default function EarningsOverview() {
  const { user } = useAuth();
  const { features } = useFeatures();
  const eduId = user?.educatorId ?? user?.id;

  const { data: wallet, isLoading: walletLoading } = useQuery({
    queryKey: ["wallet-summary", eduId],
    queryFn: () => apiFetch<WalletSummary>(`/api/wallet/summary?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
    refetchInterval: 30000,
  });

  const { data: enrollmentsData, isLoading: enrollLoading } = useQuery({
    queryKey: ["educator-enrollments", eduId],
    queryFn: () => apiFetch<EnrollmentsResponse>(`/api/educator/enrollments?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
  });

  if (!features.canViewEarnings) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <EyeOff className="w-7 h-7 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Earnings Disabled</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Access to earnings has been disabled by the admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isLoading = walletLoading || enrollLoading;

  const dailyData = enrollmentsData?.dailyData ?? [];

  const last30Days = dailyData.slice(-30).map(d => ({
    label: new Date(d.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    revenue: d.revenue,
    enrollments: d.count,
  }));

  const thisMonthName = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const lastMonthName = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
    .toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const stats = wallet ? [
    {
      label: "Total Earnings",
      value: `₹${wallet.educatorShare.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      sub: `After ${wallet.commissionRate}% platform commission`,
      icon: DollarSign,
      color: "text-emerald-600",
      bg: "bg-emerald-500/10",
      trend: null,
    },
    {
      label: "This Month",
      value: `₹${wallet.thisMonthNet.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      sub: thisMonthName,
      icon: TrendingUp,
      color: "text-blue-600",
      bg: "bg-blue-500/10",
      trend: <TrendBadge current={wallet.thisMonthNet} previous={wallet.lastMonthNet} />,
    },
    {
      label: "Last Month",
      value: `₹${wallet.lastMonthNet.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      sub: lastMonthName,
      icon: Calendar,
      color: "text-purple-600",
      bg: "bg-purple-500/10",
      trend: null,
    },
    {
      label: "Next Payout",
      value: `₹${wallet.walletBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      sub: "Available to withdraw",
      icon: Wallet,
      color: "text-orange-600",
      bg: "bg-orange-500/10",
      trend: null,
    },
  ] : [];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Earnings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Your real-time earnings overview · {wallet?.commissionRate ?? "—"}% platform commission applied
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* ── 4 Stat Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {stats.map(s => (
              <div key={s.label} className="bg-card border border-card-border rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{s.label}</p>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${s.bg}`}>
                    <s.icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                </div>
                <div>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>
                </div>
                {s.trend && <div>{s.trend}</div>}
              </div>
            ))}
          </div>

          {/* ── Revenue Breakdown ── */}
          {wallet && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Gross Revenue</p>
                <p className="text-xl font-bold text-foreground">₹{wallet.totalGrossRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Total collected from students</p>
              </div>
              <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Platform Cut ({wallet.commissionRate}%)</p>
                <p className="text-xl font-bold text-orange-500">₹{wallet.platformCut.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Deducted by platform</p>
              </div>
              <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Already Paid Out</p>
                <p className="text-xl font-bold text-blue-600">₹{wallet.totalPaid.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {wallet.lastPayout ? `Last: ${new Date(wallet.lastPayout.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}` : "No payouts yet"}
                </p>
              </div>
            </div>
          )}

          {/* ── Daily Revenue Chart ── */}
          {last30Days.length > 0 && (
            <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4">Revenue — Last 30 Days</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={last30Days} barSize={10}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    stroke="hsl(var(--muted-foreground))"
                    interval={4}
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={v => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" fill="hsl(168 76% 38%)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* ── Auto-calc note ── */}
          {wallet && (
            <div className="text-xs text-muted-foreground text-center pb-2">
              All figures are calculated automatically from real enrollment data.
              Next payout = Total earnings (₹{wallet.educatorShare.toLocaleString()}) − Already paid (₹{wallet.totalPaid.toLocaleString()}) = <span className="font-semibold text-foreground">₹{wallet.walletBalance.toLocaleString()}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
