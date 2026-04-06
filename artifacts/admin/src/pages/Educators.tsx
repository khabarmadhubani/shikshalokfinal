import { useState, useEffect } from "react";
import {
  CheckCircle, Award, TrendingUp, Users, Search, Plus, Pencil, Trash2, X,
  BookOpen, Video, Eye, EyeOff, DollarSign, User, Key, GraduationCap,
  Loader2, LayoutDashboard, ShieldCheck, ChevronDown, Globe, RotateCcw,
  Clapperboard, MessageCircle, HelpCircle, ScrollText, Radio,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const API = "";

const PERFORMANCE_DATA = [
  { month: "Jan", revenue: 42000 },
  { month: "Feb", revenue: 58000 },
  { month: "Mar", revenue: 71000 },
  { month: "Apr", revenue: 65000 },
  { month: "May", revenue: 89000 },
  { month: "Jun", revenue: 102000 },
];

interface Educator {
  id: string;
  name: string;
  lastName: string;
  email: string;
  mobile: string;
  qualification: string;
  subject: string;
  bio: string;
  experience: string;
  city: string;
  state: string;
  status: string;
  xp: number;
  level: number;
  streakDays: number;
  hidden: boolean;
  createdAt: string;
}

interface EducatorFeatures {
  canCreateCourses: boolean;
  canEditCourses: boolean;
  canDeleteCourses: boolean;
  canManageLessons: boolean;
  canViewStudents: boolean;
  canViewEarnings: boolean;
  canEditProfile: boolean;
  canChangePassword: boolean;
  canUploadReels: boolean;
  canReceiveFeedback: boolean;
  canReceiveDoubts: boolean;
  canIssueCertificates: boolean;
  canAccessLiveSessions: boolean;
  canAccessQBank: boolean;
}

const DEFAULT_FEATURES: EducatorFeatures = {
  canCreateCourses: true,
  canEditCourses: true,
  canDeleteCourses: true,
  canManageLessons: true,
  canViewStudents: true,
  canViewEarnings: true,
  canEditProfile: true,
  canChangePassword: true,
  canUploadReels: true,
  canReceiveFeedback: true,
  canReceiveDoubts: true,
  canIssueCertificates: true,
  canAccessLiveSessions: true,
  canAccessQBank: true,
};

const TOTAL_FEATURES = Object.keys(DEFAULT_FEATURES).length;

const FEATURE_DEFS: {
  key: keyof EducatorFeatures;
  label: string;
  description: string;
  icon: React.ElementType;
  group: string;
}[] = [
  {
    key: "canCreateCourses",
    label: "Create Courses",
    description: "Educators can create new courses from the panel",
    icon: Plus,
    group: "Course Management",
  },
  {
    key: "canEditCourses",
    label: "Edit Courses",
    description: "Educators can edit their existing course details",
    icon: Pencil,
    group: "Course Management",
  },
  {
    key: "canDeleteCourses",
    label: "Delete Courses",
    description: "Educators can permanently delete their courses",
    icon: Trash2,
    group: "Course Management",
  },
  {
    key: "canManageLessons",
    label: "Lesson Management",
    description: "Educators can add, edit and remove video/PDF/quiz lessons",
    icon: Video,
    group: "Course Management",
  },
  {
    key: "canViewStudents",
    label: "View Students",
    description: "Educators can see student enrollment data for their courses",
    icon: Users,
    group: "Analytics",
  },
  {
    key: "canViewEarnings",
    label: "View Earnings",
    description: "Educators can access revenue and earnings analytics",
    icon: DollarSign,
    group: "Analytics",
  },
  {
    key: "canEditProfile",
    label: "Edit Profile",
    description: "Educators can update their personal profile information",
    icon: User,
    group: "Account",
  },
  {
    key: "canChangePassword",
    label: "Change Password",
    description: "Educators can change their own account password",
    icon: Key,
    group: "Account",
  },
  {
    key: "canUploadReels",
    label: "Short Reels",
    description: "Educators can upload and manage short video reels for students",
    icon: Clapperboard,
    group: "Content & Engagement",
  },
  {
    key: "canReceiveFeedback",
    label: "Student Feedback",
    description: "Educators can view ratings and feedback left by students on their courses",
    icon: MessageCircle,
    group: "Content & Engagement",
  },
  {
    key: "canReceiveDoubts",
    label: "Doubts & Questions",
    description: "Educators can see and respond to student doubts submitted for their courses",
    icon: HelpCircle,
    group: "Content & Engagement",
  },
  {
    key: "canIssueCertificates",
    label: "Issue Certificates",
    description: "Educators can generate and issue completion certificates to enrolled students",
    icon: ScrollText,
    group: "Content & Engagement",
  },
  {
    key: "canAccessLiveSessions",
    label: "Live Sessions",
    description: "Educators can view and host live class sessions from their panel",
    icon: Radio,
    group: "Content & Engagement",
  },
  {
    key: "canAccessQBank",
    label: "QBank Access",
    description: "Educators can access and manage QBank subjects, questions and quizzes from their panel",
    icon: HelpCircle,
    group: "QBank",
  },
];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-green-500/10 text-green-400",
    suspended: "bg-red-500/10 text-red-400",
    pending: "bg-yellow-500/10 text-yellow-400",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${styles[status] ?? "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
}

function ToggleSwitch({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
        enabled ? "bg-primary" : "bg-muted-foreground/30"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          enabled ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

function EducatorModal({ educator, onClose, onSaved }: { educator?: Educator; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: educator?.name ?? "",
    lastName: educator?.lastName ?? "",
    email: educator?.email ?? "",
    mobile: educator?.mobile ?? "",
    qualification: educator?.qualification ?? "",
    subject: educator?.subject ?? "",
    bio: educator?.bio ?? "",
    experience: educator?.experience ?? "",
    city: educator?.city ?? "",
    state: educator?.state ?? "",
    status: educator?.status ?? "active",
    password: "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    if (educator) {
      await fetch(`${API}/api/educators/${educator.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch(`${API}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role: "educator" }),
      });
    }
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-foreground">{educator ? "Edit Educator" : "Add Educator"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">First Name</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.name} onChange={set("name")} required />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Last Name</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.lastName} onChange={set("lastName")} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input type="email" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.email} onChange={set("email")} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Mobile</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.mobile} onChange={set("mobile")} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <select className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.status} onChange={set("status")}>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Qualification</label>
            <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.qualification} onChange={set("qualification")} placeholder="e.g. M.Sc. Physics, B.Ed, PhD" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Subject</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.subject} onChange={set("subject")} placeholder="e.g. Mathematics" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Experience</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.experience} onChange={set("experience")} placeholder="e.g. 5 years" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Bio</label>
            <textarea className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none" rows={2} value={form.bio} onChange={set("bio")} placeholder="Short bio..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">City</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.city} onChange={set("city")} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">State</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.state} onChange={set("state")} />
            </div>
          </div>
          {!educator && (
            <div>
              <label className="text-xs font-medium text-muted-foreground">Password</label>
              <input type="password" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.password} onChange={set("password")} required />
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 text-sm font-medium border border-border rounded-lg text-foreground hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {saving ? "Saving..." : educator ? "Save Changes" : "Add Educator"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PanelFeaturesTab() {
  const [allEducators, setAllEducators] = useState<Educator[]>([]);
  const [selectedId, setSelectedId] = useState<string>("global");
  const [features, setFeatures] = useState<EducatorFeatures>(DEFAULT_FEATURES);
  const [hasOverride, setHasOverride] = useState(false);
  const [loading, setLoading] = useState(true);
  const [educatorsLoading, setEducatorsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/educators?limit=200`)
      .then(r => r.json())
      .then(data => {
        setAllEducators(data.educators ?? []);
        setEducatorsLoading(false);
      })
      .catch(() => setEducatorsLoading(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    setSaved(false);
    const url = selectedId === "global"
      ? `${API}/api/educator-features`
      : `${API}/api/educator-features?educatorId=${selectedId}`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        setFeatures({ ...DEFAULT_FEATURES, ...(data.features ?? data) });
        setHasOverride(data.hasOverride ?? false);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedId]);

  const saveToServer = async (updatedFeatures: EducatorFeatures) => {
    const url = selectedId === "global"
      ? `${API}/api/educator-features`
      : `${API}/api/educator-features?educatorId=${selectedId}`;
    await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedFeatures),
    });
    if (selectedId !== "global") setHasOverride(true);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggle = async (key: keyof EducatorFeatures) => {
    const updated = { ...features, [key]: !features[key] };
    setFeatures(updated);
    setSavingKey(key);
    await saveToServer(updated);
    setSavingKey(null);
  };

  const handleReset = async () => {
    if (selectedId === "global") return;
    if (!confirm("Reset this educator's features to the global default?")) return;
    setResetting(true);
    await fetch(`${API}/api/educator-features/reset?educatorId=${selectedId}`, { method: "DELETE" });
    const res = await fetch(`${API}/api/educator-features?educatorId=${selectedId}`);
    const data = await res.json() as { features?: EducatorFeatures; hasOverride?: boolean };
    setFeatures({ ...DEFAULT_FEATURES, ...(data.features ?? {}) });
    setHasOverride(false);
    setResetting(false);
  };

  const handleEnableAll = async () => {
    const updated = Object.fromEntries(Object.keys(DEFAULT_FEATURES).map(k => [k, true])) as unknown as EducatorFeatures;
    setFeatures(updated);
    setSaving(true);
    await saveToServer(updated);
    setSaving(false);
  };

  const handleDisableAll = async () => {
    const updated = Object.fromEntries(Object.keys(DEFAULT_FEATURES).map(k => [k, false])) as unknown as EducatorFeatures;
    setFeatures(updated);
    setSaving(true);
    await saveToServer(updated);
    setSaving(false);
  };

  const groups = [...new Set(FEATURE_DEFS.map(f => f.group))];
  const enabledCount = Object.values(features).filter(Boolean).length;
  const selectedEducator = allEducators.find(e => String(e.id) === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Educator Panel Feature Control</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Set global defaults for all educators, or override features individually per educator.
          </p>
        </div>
      </div>


      <div className="bg-card border border-card-border rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Configure For</p>
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            {selectedId === "global"
              ? <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              : <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary pointer-events-none" />
            }
            <select
              value={selectedId}
              onChange={e => setSelectedId(e.target.value)}
              disabled={educatorsLoading}
              className="w-full pl-9 pr-8 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="global">Global Default — applies to all educators</option>
              {allEducators.map(e => (
                <option key={e.id} value={String(e.id)}>
                  {e.name} {e.lastName} ({e.email})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          </div>
          {selectedId !== "global" && hasOverride && (
            <button
              onClick={handleReset}
              disabled={resetting}
              className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-orange-500/40 text-orange-400 hover:bg-orange-500/10 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? "animate-spin" : ""}`} />
              Reset to Global
            </button>
          )}
        </div>

        {selectedId === "global" ? (
          <div className="flex items-center gap-2 px-1">
            <Globe className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <p className="text-xs text-muted-foreground">Default settings applied to all educators without individual overrides.</p>
          </div>
        ) : hasOverride ? (
          <div className="flex items-center gap-2 px-1">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
            <p className="text-xs text-amber-500">
              <span className="font-semibold">{selectedEducator?.name ?? "This educator"}</span> has custom overrides — their panel differs from the global default.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-1">
            <Globe className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              Using global defaults. Toggle any feature below to create individual settings for <span className="font-medium text-foreground">{selectedEducator?.name ?? "this educator"}</span>.
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-32 bg-muted rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${(enabledCount / TOTAL_FEATURES) * 100}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground whitespace-nowrap">{enabledCount} / {TOTAL_FEATURES} enabled</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleEnableAll}
            disabled={saving || loading}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-card-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Enable All
          </button>
          <button
            onClick={handleDisableAll}
            disabled={saving || loading}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-card-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <EyeOff className="w-3.5 h-3.5" />}
            Disable All
          </button>
          {saved && (
            <span className="flex items-center gap-1 text-xs font-medium text-green-400 px-2">
              <CheckCircle className="w-3.5 h-3.5" /> Saved
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        groups.map(group => {
          const groupFeatures = FEATURE_DEFS.filter(f => f.group === group);
          return (
            <div key={group} className="bg-card border border-card-border rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-card-border bg-muted/30 flex items-center gap-2">
                {group === "Course Management" && <BookOpen className="w-4 h-4 text-primary" />}
                {group === "Analytics" && <TrendingUp className="w-4 h-4 text-primary" />}
                {group === "Account" && <User className="w-4 h-4 text-primary" />}
                {group === "Content & Engagement" && <Clapperboard className="w-4 h-4 text-primary" />}
                {group === "Live Teaching" && <Radio className="w-4 h-4 text-primary" />}
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{group}</h3>
              </div>
              <div className="divide-y divide-card-border">
                {groupFeatures.map(feat => {
                  const enabled = features[feat.key];
                  return (
                    <div
                      key={feat.key}
                      className="flex items-center justify-between px-5 py-4 hover:bg-muted/10 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                          enabled ? "bg-primary/10 text-primary" : "bg-muted/50 text-muted-foreground/50"
                        }`}>
                          <feat.icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className={`text-sm font-medium transition-colors ${enabled ? "text-foreground" : "text-muted-foreground"}`}>
                            {feat.label}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{feat.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          enabled ? "bg-green-500/10 text-green-400" : "bg-muted text-muted-foreground"
                        }`}>
                          {enabled ? "Enabled" : "Disabled"}
                        </span>
                        {savingKey === feat.key ? (
                          <div className="w-11 h-6 flex items-center justify-center">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          </div>
                        ) : (
                          <ToggleSwitch enabled={enabled} onChange={() => void toggle(feat.key)} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}

      {saved && (
        <div className="fixed bottom-6 right-6 bg-green-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 z-50">
          <CheckCircle className="w-4 h-4" />
          {selectedId === "global"
            ? "Global defaults saved — applies to all educators"
            : `Saved for ${selectedEducator?.name ?? "educator"}`}
        </div>
      )}
    </div>
  );
}

export default function Educators() {
  const [activeTab, setActiveTab] = useState<"educators" | "panel-features">("educators");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [educators, setEducators] = useState<Educator[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; educator?: Educator }>({ open: false });
  const [pwModal, setPwModal] = useState<{ open: boolean; educator?: Educator }>({ open: false });

  function EducatorChangePasswordModal({ educator, onClose }: { educator: Educator; onClose: () => void }) {
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault(); setError("");
      if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
      if (password !== confirm) { setError("Passwords do not match"); return; }
      setSaving(true);
      try {
        const res = await fetch(`${API}/api/educators/${educator.id}/change-password`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
        if (!res.ok) { const d = await res.json() as { error: string }; setError(d.error); return; }
        onClose();
      } finally { setSaving(false); }
    };
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60" onClick={onClose} />
        <div className="relative bg-card border border-card-border rounded-2xl w-full max-w-sm p-6 shadow-xl">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-foreground">Change Password</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{educator.name} {educator.lastName}</p>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{error}</p>}
            <div>
              <label className="text-xs font-medium text-muted-foreground">New Password</label>
              <input type="password" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Confirm Password</label>
              <input type="password" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={6} />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="flex-1 px-4 py-2 text-sm font-medium border border-border rounded-lg text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
                {saving ? "Saving..." : "Change Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (search) params.set("search", search);
    const res = await fetch(`${API}/api/educators?${params}`);
    const data = await res.json() as { educators: Educator[]; total: number };
    setEducators(data.educators ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  };

  useEffect(() => { void load(); }, [search]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remove educator "${name}" from the platform?`)) return;
    await fetch(`${API}/api/educators/${id}`, { method: "DELETE" });
    void load();
  };

  const handleToggleHidden = async (id: string, currentlyHidden: boolean) => {
    await fetch(`${API}/api/educators/${id}/visibility`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden: !currentlyHidden }),
    });
    setEducators(prev => prev.map(e => e.id === id ? { ...e, hidden: !currentlyHidden } : e));
  };

  const handleBulkVisibility = async (hide: boolean) => {
    if (!confirm(hide ? "Hide ALL educators from the app?" : "Make ALL educators visible in the app?")) return;
    await fetch(`${API}/api/educators/bulk-visibility`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden: hide }),
    });
    void load();
  };

  const filtered = educators.filter(e => {
    if (statusFilter === "all") return true;
    return e.status === statusFilter;
  });

  const active = educators.filter(e => e.status === "active").length;
  const pending = educators.filter(e => e.status === "pending").length;

  return (
    <div className="p-6 space-y-6">
      {modal.open && (
        <EducatorModal
          educator={modal.educator}
          onClose={() => setModal({ open: false })}
          onSaved={load}
        />
      )}
      {pwModal.open && pwModal.educator && (
        <EducatorChangePasswordModal
          educator={pwModal.educator}
          onClose={() => setPwModal({ open: false })}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Educator Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage educators and control their panel features</p>
        </div>
        {activeTab === "educators" && (
          <button
            onClick={() => setModal({ open: true })}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Educator
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-border">
        <button
          onClick={() => setActiveTab("educators")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
            activeTab === "educators"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Educators
          <span className="ml-1 bg-muted text-muted-foreground text-xs px-1.5 py-0.5 rounded-full">{total}</span>
        </button>
        <button
          onClick={() => setActiveTab("panel-features")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
            activeTab === "panel-features"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Panel Features
        </button>
      </div>

      {activeTab === "panel-features" ? (
        <PanelFeaturesTab />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Educators", value: String(total), icon: Users, color: "bg-primary/10 text-primary" },
              { label: "Active", value: String(active), icon: CheckCircle, color: "bg-green-500/10 text-green-400" },
              { label: "Pending Review", value: String(pending), icon: Award, color: "bg-yellow-500/10 text-yellow-400" },
              { label: "Revenue Trend", value: "8.9L", icon: TrendingUp, color: "bg-orange-500/10 text-orange-400" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-card border border-card-border rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm font-medium">{label}</span>
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-foreground">{value}</p>
              </div>
            ))}
          </div>

          <div className="bg-card border border-card-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Platform Revenue Trend</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={PERFORMANCE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} formatter={(v: number) => [`${v.toLocaleString()}`, "Revenue"]} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, email or qualification..."
                className="w-full pl-9 pr-4 py-2 bg-card border border-card-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="flex gap-2 flex-wrap items-center">
              {["all", "active", "pending", "suspended"].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium capitalize transition-colors ${statusFilter === s ? "bg-primary text-white" : "bg-card border border-card-border text-muted-foreground hover:text-foreground"}`}
                >
                  {s}
                </button>
              ))}
              <div className="w-px h-5 bg-border mx-1" />
              <button
                onClick={() => handleBulkVisibility(false)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                title="Make all educators visible in the app"
              >
                <Eye className="w-3.5 h-3.5" />
                Unhide All
              </button>
              <button
                onClick={() => handleBulkVisibility(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-500/10 text-slate-400 hover:bg-slate-500/20 transition-colors"
                title="Hide all educators from the app"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Hide All
              </button>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Loading educators...</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-foreground">No educators found</p>
                <p className="text-xs text-muted-foreground">When users register as educators in the app, they will appear here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-card-border">
                      {["Educator", "Qualification", "Subject", "Experience", "Location", "Status", "Visible", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map(edu => (
                      <tr key={edu.id} className={`hover:bg-muted/20 transition-colors ${edu.hidden ? "opacity-50" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 font-bold text-sm flex-shrink-0">
                              {edu.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-medium text-foreground">{edu.name} {edu.lastName}</p>
                                {edu.hidden && (
                                  <span className="px-1.5 py-0.5 rounded-full text-xs font-medium bg-slate-500/10 text-slate-400">hidden</span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{edu.email}</p>
                              {edu.mobile && <p className="text-xs text-muted-foreground">{edu.mobile}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-foreground">{edu.qualification || "—"}</td>
                        <td className="px-4 py-3 text-xs text-foreground">{edu.subject || "—"}</td>
                        <td className="px-4 py-3 text-xs text-foreground">{edu.experience || "—"}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{[edu.city, edu.state].filter(Boolean).join(", ") || "—"}</td>
                        <td className="px-4 py-3"><StatusBadge status={edu.status} /></td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleToggleHidden(edu.id, edu.hidden)}
                            className={`p-1.5 rounded-md transition-colors ${edu.hidden ? "bg-slate-500/10 text-slate-400 hover:bg-green-500/10 hover:text-green-400" : "bg-green-500/10 text-green-400 hover:bg-slate-500/10 hover:text-slate-400"}`}
                            title={edu.hidden ? "Click to show in app" : "Click to hide from app"}
                          >
                            {edu.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setModal({ open: true, educator: edu })}
                              className="p-1.5 rounded-md bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setPwModal({ open: true, educator: edu })}
                              className="p-1.5 rounded-md bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 transition-colors"
                              title="Change Password"
                            >
                              <Key className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(edu.id, edu.name)}
                              className="p-1.5 rounded-md bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
