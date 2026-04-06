import { useState, useEffect, useCallback } from "react";
import { Brain, Zap, MessageSquare, TrendingUp, AlertTriangle, CheckCircle, RefreshCcw, Settings, Loader2, Save } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const BASE = window.location.origin;

interface DoubtsStats {
  total: number;
  resolved: number;
  escalated: number;
  open: number;
  resolutionRate: number;
  chartData: { day: string; queries: number; success: number; escalated: number }[];
}

interface Doubt {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  title: string;
  status: string;
  createdAt: string;
}

interface AiSettings {
  aiModel: string;
  aiTemperature: number;
  aiMaxTokens: number;
  aiFeatures: Record<string, boolean>;
}

const DEFAULT_FEATURES = [
  { key: "doubt_solver", label: "AI Doubt Solver", desc: "Answer student questions instantly using LLM" },
  { key: "quiz_gen", label: "Quiz Generator", desc: "Auto-generate MCQs from course content" },
  { key: "study_plan", label: "Smart Study Planner", desc: "Personalized study schedules with AI" },
  { key: "content_review", label: "Content Quality Review", desc: "Auto-flag low-quality uploads before publishing" },
  { key: "plagiarism", label: "Plagiarism Detection", desc: "Detect copied content in assignments and essays" },
  { key: "analytics_ai", label: "Predictive Analytics", desc: "Predict student drop-off and at-risk learners" },
];

function Toggle({ value, onChange }: { value: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className={`relative w-10 h-5 rounded-full transition-colors ${value ? "bg-primary" : "bg-muted/50"}`}>
      <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function AiControl() {
  const [stats, setStats] = useState<DoubtsStats | null>(null);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [aiSettings, setAiSettings] = useState<AiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, doubtsRes, settingsRes] = await Promise.all([
        fetch(`${BASE}/api/doubts/stats`),
        fetch(`${BASE}/api/doubts`),
        fetch(`${BASE}/api/ai-settings`),
      ]);
      if (statsRes.ok) setStats(await statsRes.json() as DoubtsStats);
      if (doubtsRes.ok) {
        const data = await doubtsRes.json() as Doubt[];
        setDoubts(data.slice(0, 10));
      }
      if (settingsRes.ok) setAiSettings(await settingsRes.json() as AiSettings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function toggleFeature(key: string) {
    if (!aiSettings) return;
    setAiSettings(prev => prev ? {
      ...prev,
      aiFeatures: { ...prev.aiFeatures, [key]: !prev.aiFeatures[key] },
    } : prev);
  }

  async function applyConfig() {
    if (!aiSettings) return;
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/ai-settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(aiSettings),
      });
      if (res.ok) {
        const data = await res.json() as AiSettings;
        setAiSettings(data);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  }

  const statCards = [
    { label: "Total AI Queries", value: stats ? stats.total.toLocaleString() : "—", icon: MessageSquare, color: "bg-primary/10 text-primary", sub: "All time doubts" },
    { label: "Resolution Rate", value: stats ? `${stats.resolutionRate}%` : "—", icon: CheckCircle, color: "bg-green-500/10 text-green-400", sub: "Answered doubts" },
    { label: "Escalated", value: stats ? stats.escalated.toLocaleString() : "—", icon: AlertTriangle, color: "bg-yellow-500/10 text-yellow-400", sub: "Still open / escalated" },
    { label: "Open Queries", value: stats ? stats.open.toLocaleString() : "—", icon: Zap, color: "bg-orange-500/10 text-orange-400", sub: "Awaiting response" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">AI Control Panel</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage AI features, monitor responses and configure model settings</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-1.5 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors">
          <RefreshCcw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, sub }) => (
          <div key={label} className="bg-card border border-card-border rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm font-medium">{label}</span>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div>
              {loading ? (
                <div className="h-8 w-20 bg-muted/40 animate-pulse rounded" />
              ) : (
                <p className="text-2xl font-bold text-foreground">{value}</p>
              )}
              <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">AI Query Volume (Last 7 Days)</h2>
          {loading ? (
            <div className="h-52 bg-muted/20 animate-pulse rounded-lg" />
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={stats?.chartData ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Line type="monotone" dataKey="queries" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Total" />
                <Line type="monotone" dataKey="success" stroke="#22c55e" strokeWidth={2} dot={false} name="Resolved" />
                <Line type="monotone" dataKey="escalated" stroke="#f97316" strokeWidth={2} dot={false} name="Escalated" />
              </LineChart>
            </ResponsiveContainer>
          )}
          <div className="flex items-center gap-4 mt-3">
            {[{ color: "bg-primary", label: "Total" }, { color: "bg-green-500", label: "Resolved" }, { color: "bg-orange-500", label: "Escalated" }].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <div className={`w-2.5 h-2.5 rounded-full ${l.color}`} />
                <span className="text-xs text-muted-foreground">{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Model Config */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2"><Settings className="w-4 h-4" /> Model Config</h2>
          {loading || !aiSettings ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-10 bg-muted/30 animate-pulse rounded-lg" />)}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">AI Model</label>
                <select
                  value={aiSettings.aiModel}
                  onChange={e => setAiSettings(p => p ? { ...p, aiModel: e.target.value } : p)}
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  {["gpt-4o", "gpt-4-turbo", "claude-3-5-sonnet", "gemini-1.5-pro", "gpt-3.5-turbo"].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted-foreground">Temperature</label>
                  <span className="text-xs text-foreground font-mono">{aiSettings.aiTemperature.toFixed(1)}</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.1"
                  value={aiSettings.aiTemperature}
                  onChange={e => setAiSettings(p => p ? { ...p, aiTemperature: Number(e.target.value) } : p)}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-0.5"><span>Precise</span><span>Creative</span></div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted-foreground">Max Tokens</label>
                  <span className="text-xs text-foreground font-mono">{aiSettings.aiMaxTokens}</span>
                </div>
                <input
                  type="range" min="256" max="4096" step="256"
                  value={aiSettings.aiMaxTokens}
                  onChange={e => setAiSettings(p => p ? { ...p, aiMaxTokens: Number(e.target.value) } : p)}
                  className="w-full accent-primary"
                />
              </div>
              <button
                onClick={applyConfig}
                disabled={saving}
                className="w-full py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : saved ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                {saving ? "Saving..." : saved ? "Saved!" : "Apply Config"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feature Toggles */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2"><Brain className="w-4 h-4" /> AI Feature Controls</h2>
          {saved && <span className="text-xs text-green-400 font-medium">Settings saved</span>}
        </div>
        {loading || !aiSettings ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-20 bg-muted/20 animate-pulse rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEFAULT_FEATURES.map(f => {
              const enabled = aiSettings.aiFeatures[f.key] ?? false;
              return (
                <div key={f.key} className={`border rounded-xl p-4 transition-all ${enabled ? "border-primary/30 bg-primary/5" : "border-card-border"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{f.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p>
                    </div>
                    <Toggle value={enabled} onChange={() => {
                      toggleFeature(f.key);
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!loading && aiSettings && (
          <div className="mt-4 flex justify-end">
            <button
              onClick={applyConfig}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {saving ? "Saving..." : "Save Feature Settings"}
            </button>
          </div>
        )}
      </div>

      {/* Recent AI Queries (doubts) */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Recent Student Queries</h2>
          <span className="text-xs text-muted-foreground">{doubts.length} shown</span>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="h-10 bg-muted/20 animate-pulse rounded-lg" />)}
          </div>
        ) : doubts.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground text-sm">No student queries yet. They will appear here once students ask doubts.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-card-border">
                  {["Question", "Course", "Student", "Status", "Time"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {doubts.map(d => (
                  <tr key={d.id} className="border-b border-card-border/50 hover:bg-muted/20">
                    <td className="px-4 py-3 max-w-xs">
                      <p className="text-sm text-foreground truncate">{d.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-xs truncate max-w-[120px] block">{d.courseTitle || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-sm">{d.userName}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        d.status === "answered" ? "bg-green-500/10 text-green-400"
                        : d.status === "escalated" ? "bg-yellow-500/10 text-yellow-400"
                        : "bg-blue-500/10 text-blue-400"
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{timeAgo(d.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
