import { useState, useEffect, useCallback } from "react";
import { Zap, Mail, Bell, Clock, CheckCircle, Pause, Play, Plus, Settings, Trash2, Loader2, X } from "lucide-react";

const BASE = window.location.origin;

interface Workflow {
  id: number;
  name: string;
  trigger: string;
  type: string;
  status: string;
  actions: number;
  runs: number;
  description: string;
  lastRunAt: string | null;
  createdAt: string;
}

interface ScheduledJob {
  id: number;
  name: string;
  schedule: string;
  nextRunAt: string;
  status: string;
  createdAt: string;
}

const TYPE_STYLES: Record<string, { bg: string; text: string; Icon: React.ElementType }> = {
  email: { bg: "bg-blue-500/10", text: "text-blue-400", Icon: Mail },
  notification: { bg: "bg-primary/10", text: "text-primary", Icon: Bell },
  course: { bg: "bg-green-500/10", text: "text-green-400", Icon: CheckCircle },
};

const TRIGGERS = [
  "User registers",
  "Course enrolled",
  "Course completed",
  "Test completed",
  "No login in 7 days",
  "No login in 14 days",
  "Subscription expires in 7 days",
  "Payment received",
  "Course submitted for review",
  "Daily at 09:00",
  "Weekly on Monday",
];

function timeAgo(d: string | null): string {
  if (!d) return "Never";
  const diff = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

interface NewWorkflowForm {
  name: string;
  trigger: string;
  type: string;
  actions: string;
  description: string;
}

interface NewJobForm {
  name: string;
  schedule: string;
  nextRunAt: string;
}

export default function Automation() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [scheduledJobs, setScheduledJobs] = useState<ScheduledJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"workflows" | "scheduled" | "builder">("workflows");
  const [showNewWf, setShowNewWf] = useState(false);
  const [showNewJob, setShowNewJob] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [newWf, setNewWf] = useState<NewWorkflowForm>({
    name: "", trigger: TRIGGERS[0], type: "email", actions: "1", description: "",
  });
  const [newJob, setNewJob] = useState<NewJobForm>({
    name: "", schedule: "", nextRunAt: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [wfRes, jobRes] = await Promise.all([
        fetch(`${BASE}/api/automation-workflows`),
        fetch(`${BASE}/api/scheduled-jobs`),
      ]);
      if (wfRes.ok) {
        const d = await wfRes.json() as { workflows: Workflow[] };
        setWorkflows(d.workflows);
      }
      if (jobRes.ok) {
        const d = await jobRes.json() as { jobs: ScheduledJob[] };
        setScheduledJobs(d.jobs);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleWorkflow(wf: Workflow) {
    setTogglingId(wf.id);
    try {
      const res = await fetch(`${BASE}/api/automation-workflows/${wf.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: wf.status === "active" ? "paused" : "active" }),
      });
      if (res.ok) {
        const updated = await res.json() as Workflow;
        setWorkflows(prev => prev.map(w => w.id === wf.id ? updated : w));
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteWorkflow(id: number) {
    setDeletingId(id);
    try {
      const res = await fetch(`${BASE}/api/automation-workflows/${id}`, { method: "DELETE" });
      if (res.ok) setWorkflows(prev => prev.filter(w => w.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  async function deleteJob(id: number) {
    const res = await fetch(`${BASE}/api/scheduled-jobs/${id}`, { method: "DELETE" });
    if (res.ok) setScheduledJobs(prev => prev.filter(j => j.id !== id));
  }

  async function createWorkflow() {
    if (!newWf.name || !newWf.trigger) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${BASE}/api/automation-workflows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newWf.name,
          trigger: newWf.trigger,
          type: newWf.type,
          actions: Number(newWf.actions) || 1,
          description: newWf.description,
          status: "active",
        }),
      });
      if (res.ok) {
        const created = await res.json() as Workflow;
        setWorkflows(prev => [created, ...prev]);
        setShowNewWf(false);
        setNewWf({ name: "", trigger: TRIGGERS[0], type: "email", actions: "1", description: "" });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function createJob() {
    if (!newJob.name || !newJob.schedule) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${BASE}/api/scheduled-jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newJob),
      });
      if (res.ok) {
        const created = await res.json() as ScheduledJob;
        setScheduledJobs(prev => [...prev, created]);
        setShowNewJob(false);
        setNewJob({ name: "", schedule: "", nextRunAt: "" });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const activeCount = workflows.filter(w => w.status === "active").length;
  const totalRuns = workflows.reduce((s, w) => s + (w.runs ?? 0), 0);

  const statCards = [
    { label: "Active Workflows", value: String(activeCount), icon: Zap, color: "bg-primary/10 text-primary" },
    { label: "Total Runs", value: totalRuns.toLocaleString(), icon: CheckCircle, color: "bg-green-500/10 text-green-400" },
    { label: "Scheduled Jobs", value: String(scheduledJobs.length), icon: Clock, color: "bg-orange-500/10 text-orange-400" },
    { label: "Paused", value: String(workflows.filter(w => w.status === "paused").length), icon: Pause, color: "bg-yellow-500/10 text-yellow-400" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Automation</h1>
          <p className="text-sm text-muted-foreground mt-1">Auto workflows, email sequences and scheduled jobs</p>
        </div>
        <button
          onClick={() => tab === "scheduled" ? setShowNewJob(true) : setShowNewWf(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" /> New {tab === "scheduled" ? "Job" : "Workflow"}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-card-border rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm font-medium">{label}</span>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-16 bg-muted/30 animate-pulse rounded" />
            ) : (
              <p className="text-2xl font-bold text-foreground">{value}</p>
            )}
          </div>
        ))}
      </div>

      {/* New Workflow Modal */}
      {showNewWf && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-foreground">New Workflow</h3>
              <button onClick={() => setShowNewWf(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Workflow Name</label>
                <input value={newWf.name} onChange={e => setNewWf(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Welcome Email Series"
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Trigger</label>
                <select value={newWf.trigger} onChange={e => setNewWf(p => ({ ...p, trigger: e.target.value }))}
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                  {TRIGGERS.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground block mb-1">Type</label>
                  <select value={newWf.type} onChange={e => setNewWf(p => ({ ...p, type: e.target.value }))}
                    className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                    {["email", "notification", "course"].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="w-24">
                  <label className="text-xs text-muted-foreground block mb-1">Actions</label>
                  <input type="number" min="1" value={newWf.actions} onChange={e => setNewWf(p => ({ ...p, actions: e.target.value }))}
                    className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Description (optional)</label>
                <input value={newWf.description} onChange={e => setNewWf(p => ({ ...p, description: e.target.value }))}
                  placeholder="What does this workflow do?"
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowNewWf(false)} className="flex-1 py-2 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground">Cancel</button>
                <button onClick={createWorkflow} disabled={submitting || !newWf.name}
                  className="flex-1 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Scheduled Job Modal */}
      {showNewJob && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-foreground">New Scheduled Job</h3>
              <button onClick={() => setShowNewJob(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Job Name</label>
                <input value={newJob.name} onChange={e => setNewJob(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Weekly Analytics Report"
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Schedule</label>
                <input value={newJob.schedule} onChange={e => setNewJob(p => ({ ...p, schedule: e.target.value }))}
                  placeholder="e.g. Every Monday 08:00"
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Next Run (optional)</label>
                <input value={newJob.nextRunAt} onChange={e => setNewJob(p => ({ ...p, nextRunAt: e.target.value }))}
                  placeholder="e.g. Mon Apr 7, 08:00"
                  className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowNewJob(false)} className="flex-1 py-2 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground">Cancel</button>
                <button onClick={createJob} disabled={submitting || !newJob.name}
                  className="flex-1 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="flex border-b border-card-border">
          {(["workflows", "scheduled"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-medium capitalize transition-colors ${tab === t ? "text-foreground border-b-2 border-primary -mb-px" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t === "workflows" ? `Workflows (${workflows.length})` : `Scheduled Jobs (${scheduledJobs.length})`}
            </button>
          ))}
        </div>

        {tab === "workflows" && (
          loading ? (
            <div className="p-5 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-muted/20 animate-pulse rounded-xl" />)}
            </div>
          ) : workflows.length === 0 ? (
            <div className="p-12 text-center">
              <Zap className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">No workflows yet</p>
              <p className="text-xs text-muted-foreground mb-4">Create your first automation workflow to get started</p>
              <button onClick={() => setShowNewWf(true)} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
                <Plus className="w-4 h-4 inline mr-1" /> New Workflow
              </button>
            </div>
          ) : (
            <div className="divide-y divide-card-border">
              {workflows.map(wf => {
                const { bg, text, Icon } = TYPE_STYLES[wf.type] ?? TYPE_STYLES.email;
                return (
                  <div key={wf.id} className="px-5 py-4 flex items-center gap-4 hover:bg-muted/10 transition-colors">
                    <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-4 h-4 ${text}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{wf.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">Trigger: {wf.trigger}</span>
                        {wf.description && <><span className="text-muted-foreground/30">·</span><span className="text-xs text-muted-foreground truncate max-w-[180px]">{wf.description}</span></>}
                      </div>
                    </div>
                    <div className="text-center hidden sm:block">
                      <p className="text-sm font-semibold text-foreground">{wf.runs.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">runs</p>
                    </div>
                    <div className="text-right hidden md:block">
                      <p className="text-xs text-muted-foreground">Last run</p>
                      <p className="text-xs text-foreground">{timeAgo(wf.lastRunAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => toggleWorkflow(wf)}
                        disabled={togglingId === wf.id}
                        className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${wf.status === "active" ? "bg-green-500/10 text-green-400 hover:bg-green-500/20" : "bg-muted/30 text-muted-foreground hover:bg-muted"}`}
                      >
                        {togglingId === wf.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : wf.status === "active" ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => deleteWorkflow(wf.id)}
                        disabled={deletingId === wf.id}
                        className="p-1.5 rounded-lg bg-muted/30 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      >
                        {deletingId === wf.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === "scheduled" && (
          loading ? (
            <div className="p-5 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-14 bg-muted/20 animate-pulse rounded-xl" />)}
            </div>
          ) : scheduledJobs.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">No scheduled jobs</p>
              <p className="text-xs text-muted-foreground mb-4">Add recurring jobs like reports, payouts, or reminders</p>
              <button onClick={() => setShowNewJob(true)} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
                <Plus className="w-4 h-4 inline mr-1" /> New Job
              </button>
            </div>
          ) : (
            <div className="divide-y divide-card-border">
              {scheduledJobs.map(job => (
                <div key={job.id} className="px-5 py-4 flex items-center gap-4 hover:bg-muted/10 transition-colors">
                  <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-orange-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{job.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{job.schedule}</p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-muted-foreground">Next run</p>
                    <p className="text-xs text-foreground">{job.nextRunAt || "—"}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${job.status === "active" ? "bg-green-500/10 text-green-400" : "bg-muted/30 text-muted-foreground"}`}>
                    {job.status}
                  </span>
                  <button onClick={() => deleteJob(job.id)} className="p-1.5 rounded-lg bg-muted/30 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
