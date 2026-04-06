import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, CreditCard, RefreshCcw, DollarSign, CheckCircle, Clock, XCircle, Loader2 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const PLAN_COLORS = ["#6366f1", "#8b5cf6", "#a855f7"];

const STATUS_STYLES: Record<string, { cls: string; icon: React.ElementType }> = {
  completed: { cls: "text-green-400", icon: CheckCircle },
  pending: { cls: "text-yellow-400", icon: Clock },
  refunded: { cls: "text-blue-400", icon: RefreshCcw },
  failed: { cls: "text-red-400", icon: XCircle },
};

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

interface FinanceStats {
  totalRevenue: number;
  mrr: number;
  totalTransactions: number;
  paidTransactions: number;
}

interface Transaction {
  id: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  paidAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface TransactionsResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
}

interface ChartResponse {
  monthlyChart: { month: string; revenue: number; subscriptions: number; courses: number }[];
}

interface PlansResponse {
  plans: { name: string; count: number; percentage: number }[];
}

function StatCard({ label, value, sub, icon: Icon, color, trend }: { label: string; value: string; sub: string; icon: React.ElementType; color: string; trend?: "up" | "down" }) {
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
        <div className="flex items-center gap-1 mt-1">
          {trend === "up" ? <TrendingUp className="w-3 h-3 text-green-400" /> : trend === "down" ? <TrendingDown className="w-3 h-3 text-red-400" /> : null}
          <p className="text-xs text-muted-foreground">{sub}</p>
        </div>
      </div>
    </div>
  );
}

export default function Finance() {
  const [tab, setTab] = useState<"transactions" | "subscriptions">("transactions");

  const { data: stats, isLoading: statsLoading } = useQuery<FinanceStats>({
    queryKey: ["finance-stats"],
    queryFn: () => apiFetch<FinanceStats>("/api/finance/stats"),
  });

  const { data: txData, isLoading: txLoading } = useQuery<TransactionsResponse>({
    queryKey: ["finance-transactions"],
    queryFn: () => apiFetch<TransactionsResponse>("/api/finance/transactions?limit=20"),
  });

  const { data: chartData, isLoading: chartLoading } = useQuery<ChartResponse>({
    queryKey: ["finance-chart"],
    queryFn: () => apiFetch<ChartResponse>("/api/finance/chart"),
  });

  const { data: plansData, isLoading: plansLoading } = useQuery<PlansResponse>({
    queryKey: ["finance-plans"],
    queryFn: () => apiFetch<PlansResponse>("/api/finance/plans"),
  });

  const isLoading = statsLoading || chartLoading || plansLoading;

  const fmtRevenue = (n: number) => {
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
    return `₹${n.toLocaleString()}`;
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Finance Panel</h1>
        <p className="text-sm text-muted-foreground mt-1">Revenue, payments and enrollment analytics from real data</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Revenue"
              value={fmtRevenue(stats?.totalRevenue ?? 0)}
              sub="From paid enrollments"
              icon={DollarSign}
              color="bg-green-500/10 text-green-400"
              trend="up"
            />
            <StatCard
              label="Revenue (30 Days)"
              value={fmtRevenue(stats?.mrr ?? 0)}
              sub="Last 30 days"
              icon={TrendingUp}
              color="bg-primary/10 text-primary"
              trend="up"
            />
            <StatCard
              label="Paid Enrollments"
              value={(stats?.paidTransactions ?? 0).toLocaleString()}
              sub={`${stats?.totalTransactions ?? 0} total enrollments`}
              icon={CreditCard}
              color="bg-violet-500/10 text-violet-400"
              trend="up"
            />
            <StatCard
              label="Free Enrollments"
              value={((stats?.totalTransactions ?? 0) - (stats?.paidTransactions ?? 0)).toLocaleString()}
              sub="No payment required"
              icon={RefreshCcw}
              color="bg-orange-500/10 text-orange-400"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-card border border-card-border rounded-xl p-5">
              <h2 className="text-sm font-semibold text-foreground mb-4">Revenue by Month</h2>
              {chartLoading ? (
                <div className="h-[220px] flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (chartData?.monthlyChart ?? []).length === 0 ? (
                <div className="h-[220px] flex flex-col items-center justify-center text-center gap-2">
                  <DollarSign className="w-10 h-10 text-muted-foreground/20" />
                  <p className="text-sm text-muted-foreground">No revenue data yet</p>
                  <p className="text-xs text-muted-foreground">Revenue will appear here as students enroll in paid courses</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={chartData?.monthlyChart ?? []}>
                    <defs>
                      <linearGradient id="gRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gSub" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                      formatter={(v: number, name: string) => [`₹${v.toLocaleString()}`, name === "revenue" ? "Total" : name === "subscriptions" ? "Paid" : "Courses"]}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#gRevenue)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="bg-card border border-card-border rounded-xl p-5">
              <h2 className="text-sm font-semibold text-foreground mb-4">Plan Distribution</h2>
              {plansLoading ? (
                <div className="h-[160px] flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie
                        data={plansData?.plans ?? []}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={70}
                        dataKey="percentage"
                        paddingAngle={3}
                      >
                        {(plansData?.plans ?? []).map((_, index) => (
                          <Cell key={index} fill={PLAN_COLORS[index % PLAN_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                        formatter={(v: number) => [`${v}%`, "Share"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2 mt-2">
                    {(plansData?.plans ?? []).map((p, i) => (
                      <div key={p.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PLAN_COLORS[i] }} />
                          <span className="text-xs text-muted-foreground">{p.name}</span>
                        </div>
                        <span className="text-xs font-medium text-foreground">{p.count} ({p.percentage}%)</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="flex border-b border-card-border">
              {(["transactions", "subscriptions"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-5 py-3 text-sm font-medium capitalize transition-colors ${tab === t ? "text-foreground border-b-2 border-primary -mb-px" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {t}
                </button>
              ))}
            </div>

            {tab === "transactions" && (
              <div className="overflow-x-auto">
                {txLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (txData?.transactions ?? []).length === 0 ? (
                  <div className="py-16 text-center">
                    <DollarSign className="w-10 h-10 mx-auto mb-3 text-muted-foreground/20" />
                    <p className="text-sm text-muted-foreground">No transactions yet</p>
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-card-border">
                        {["ID", "Student", "Course", "Amount", "Method", "Status", "Date"].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(txData?.transactions ?? []).map(tx => {
                        const { cls, icon: StatusIcon } = STATUS_STYLES[tx.status] ?? STATUS_STYLES["completed"];
                        return (
                          <tr key={tx.id} className="border-b border-card-border/50 hover:bg-muted/20">
                            <td className="px-4 py-3 text-muted-foreground font-mono text-xs">#{tx.id}</td>
                            <td className="px-4 py-3">
                              <p className="text-foreground font-medium">{tx.studentName || "Anonymous"}</p>
                              <p className="text-xs text-muted-foreground">{tx.studentEmail}</p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground max-w-[180px] truncate">{tx.courseTitle}</td>
                            <td className="px-4 py-3 text-foreground font-semibold">
                              {tx.paidAmount > 0 ? `₹${tx.paidAmount.toLocaleString()}` : <span className="text-muted-foreground">Free</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 bg-muted/30 rounded text-xs text-muted-foreground capitalize">{tx.paymentMethod}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className={`flex items-center gap-1.5 ${cls}`}>
                                <StatusIcon className="w-3.5 h-3.5" />
                                <span className="text-xs capitalize">{tx.status}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground text-xs">
                              {new Date(tx.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {tab === "subscriptions" && (
              <div className="p-6 space-y-4">
                {plansLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        plan: "Free",
                        count: plansData?.plans[0]?.count ?? 0,
                        desc: "No payment required",
                        features: ["Browse courses", "Basic tests", "Community access"],
                        color: "border-muted",
                      },
                      {
                        plan: "Pro",
                        count: plansData?.plans[1]?.count ?? 0,
                        desc: "≤ ₹1,500 paid",
                        features: ["Paid course access", "All tests", "AI Doubt Solver"],
                        color: "border-primary",
                      },
                      {
                        plan: "Elite",
                        count: plansData?.plans[2]?.count ?? 0,
                        desc: "> ₹1,500 paid",
                        features: ["Premium courses", "Live classes", "Priority support"],
                        color: "border-violet-500",
                      },
                    ].map(p => (
                      <div key={p.plan} className={`border-2 ${p.color} rounded-xl p-5`}>
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-bold text-foreground">{p.plan}</h3>
                          <span className="text-xs text-muted-foreground">{p.desc}</span>
                        </div>
                        <p className="text-2xl font-bold text-foreground mb-1">{p.count.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground mb-3">enrollments</p>
                        <ul className="space-y-1">
                          {p.features.map(f => (
                            <li key={f} className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <CheckCircle className="w-3 h-3 text-green-400 flex-shrink-0" />{f}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
