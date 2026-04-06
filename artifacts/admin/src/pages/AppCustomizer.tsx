import { useState, useEffect, useCallback, useRef } from "react";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Save, CheckCircle, ChevronUp, ChevronDown, Trash2, Plus, Upload, Loader2, ExternalLink, Image as ImageIcon, Pencil, RotateCcw } from "lucide-react";
import type { UpdateSettingsBody } from "@workspace/api-client-react";

const ADMIN_API_BASE = window.location.origin;

async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("image", file);
  const res = await fetch(`${ADMIN_API_BASE}/api/upload/image`, { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json() as { url: string };
  return data.url;
}

interface ImageUploadFieldProps {
  label: string;
  hint: string;
  value: string;
  onChange: (url: string) => void;
  aspectLabel?: string;
}

function ImageUploadField({ label, hint, value, onChange, aspectLabel }: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={inputRef}
          onChange={handleFile}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {uploading ? "Uploading…" : "Upload Image"}
        </button>
        <input
          className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="or paste URL…"
        />
        {value && (
          <a href={value} target="_blank" rel="noopener noreferrer"
            className="flex items-center px-2 rounded-lg border border-border hover:bg-muted text-muted-foreground">
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      <p className="text-xs text-muted-foreground mt-1">{hint}{aspectLabel ? ` (${aspectLabel})` : ""}</p>
      {value && (
        <img
          src={value}
          alt={label}
          className="mt-2 rounded-lg border border-border object-cover max-h-28 max-w-full"
          onError={e => (e.currentTarget.style.display = "none")}
          onLoad={e => (e.currentTarget.style.display = "block")}
        />
      )}
    </div>
  );
}

interface TabConfig {
  key: string;
  label: string;
  icon: string;
  visible: boolean;
}

interface HeroSection {
  id: string;
  enabled: boolean;
  type: "gradient" | "image";
  imageUrl: string;
  badge: string;
  title: string;
  subtitle: string;
  cta: string;
  ctaUrl: string;
  courseId: string;
  gradientFrom: string;
  gradientMid: string;
  gradientTo: string;
}

interface CourseOption {
  id: string;
  title: string;
  instructor: string;
}

const DEFAULT_TABS: TabConfig[] = [
  { key: "index",   label: "Home",    icon: "🏠", visible: true },
  { key: "courses", label: "Courses", icon: "📚", visible: true },
  { key: "learn",   label: "Learn",   icon: "▶️", visible: true },
  { key: "tests",   label: "Tests",   icon: "📝", visible: true },
  { key: "qbank",   label: "QBank",   icon: "🧠", visible: true },
  { key: "profile", label: "Profile", icon: "👤", visible: true },
];

const DEFAULT_HERO: HeroSection = {
  id: "",
  enabled: true,
  type: "gradient",
  imageUrl: "",
  badge: "LIMITED TIME",
  title: "Get Pro Access",
  subtitle: "at 50% Off",
  cta: "Claim Offer",
  ctaUrl: "",
  courseId: "",
  gradientFrom: "#6C5CE7",
  gradientMid: "#a855f7",
  gradientTo: "#ec4899",
};

const COMMON_EMOJIS = ["🏠", "📚", "▶️", "📝", "👤", "🎯", "🔥", "⭐", "📖", "🏆", "💡", "📊", "🎓", "🔔", "🧠", "🎪", "📌", "💬", "🌟", "🛠️"];

const GRADIENT_PRESETS = [
  { label: "Purple-Pink", from: "#6C5CE7", mid: "#a855f7", to: "#ec4899" },
  { label: "Blue-Cyan", from: "#2563eb", mid: "#0ea5e9", to: "#06b6d4" },
  { label: "Orange-Red", from: "#f97316", mid: "#ef4444", to: "#dc2626" },
  { label: "Green-Teal", from: "#16a34a", mid: "#14b8a6", to: "#06b6d4" },
  { label: "Indigo-Blue", from: "#4f46e5", mid: "#6366f1", to: "#2563eb" },
  { label: "Gold-Orange", from: "#d97706", mid: "#f97316", to: "#f59e0b" },
];

const COLOR_PRESETS = {
  primary: ["#7B61FF", "#6C5CE7", "#4f46e5", "#2563eb", "#0ea5e9", "#16a34a", "#f97316", "#ef4444", "#ec4899", "#8b5cf6"],
  bg: ["#08080f", "#0a0a12", "#0f0f1a", "#0d0d18", "#050505", "#080810", "#111111", "#0a0f1a"],
  card: ["#11111e", "#1a1a2e", "#161625", "#1e1e35", "#141425", "#18182a", "#1a1a24", "#121220"],
};

function Toggle({ checked, onChange, size = "normal" }: { checked: boolean; onChange: (v: boolean) => void; size?: "normal" | "large" }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative ${size === "large" ? "w-12 h-6" : "w-10 h-5"} rounded-full transition-colors duration-200 flex-shrink-0 ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}
    >
      <span className={`absolute top-0.5 left-0.5 ${size === "large" ? "w-5 h-5" : "w-4 h-4"} bg-white rounded-full shadow transition-transform duration-200 ${checked ? (size === "large" ? "translate-x-6" : "translate-x-5") : "translate-x-0"}`} />
    </button>
  );
}

function Section({ title, description, children, className = "" }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-card border border-card-border rounded-xl p-5 space-y-4 ${className}`}>
      <div className="border-b border-border pb-3">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function ColorField({ label, value, onChange, presets }: { label: string; value: string; onChange: (v: string) => void; presets: string[] }) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          type="color"
          className="w-9 h-9 rounded-lg border border-input bg-background cursor-pointer p-0.5 flex-shrink-0"
          value={value}
          onChange={e => onChange(e.target.value)}
        />
        <input
          className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
          value={value}
          onChange={e => onChange(e.target.value)}
          maxLength={7}
          placeholder="#000000"
        />
      </div>
      <div className="flex gap-1.5 mt-2 flex-wrap">
        {presets.map(p => (
          <button
            key={p}
            className="w-6 h-6 rounded-md border-2 transition-all hover:scale-110"
            style={{ backgroundColor: p, borderColor: p === value ? "white" : "transparent" }}
            onClick={() => onChange(p)}
            title={p}
          />
        ))}
      </div>
    </div>
  );
}

function FeatureRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} size="large" />
    </div>
  );
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

export default function AppCustomizer() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tabs, setTabs] = useState<TabConfig[]>(DEFAULT_TABS);
  const [editingTabIdx, setEditingTabIdx] = useState<number | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState<number | null>(null);
  const [heroSections, setHeroSections] = useState<HeroSection[]>([{ ...DEFAULT_HERO, id: uid() }]);
  const [expandedHero, setExpandedHero] = useState<string | null>(null);

  const [theme, setTheme] = useState({
    primaryColor: "#7B61FF",
    bgColor: "#08080f",
    cardColor: "#11111e",
  });

  const [home, setHome] = useState({
    tagline: "Your learning journey",
  });

  const [features, setFeatures] = useState({
    showReels: true,
    showLeaderboard: true,
    showAiDoubt: true,
    showStreak: true,
    showCategoryFilter: true,
  });

  const [tabFontWeight, setTabFontWeight] = useState<"normal" | "bold">("normal");

  const [availableCourses, setAvailableCourses] = useState<CourseOption[]>([]);

  useEffect(() => {
    fetch(`${ADMIN_API_BASE}/api/courses?limit=200`)
      .then(r => r.json())
      .then((data: { courses?: Array<{ id: string; title: string; instructor: string }> }) => {
        if (Array.isArray(data.courses)) {
          setAvailableCourses(data.courses.map(c => ({ id: String(c.id), title: c.title, instructor: c.instructor })));
        }
      })
      .catch(() => {});
  }, []);

  const [identity, setIdentity] = useState({
    appName: "",
    logoUrl: "",
    appIconUrl: "",
    splashScreenUrl: "",
  });

  const [contact, setContact] = useState({
    phone: "",
    email: "",
    address: "",
  });

  const [privacyPolicy, setPrivacyPolicy] = useState("");

  const [social, setSocial] = useState({
    facebookUrl: "",
    instagramUrl: "",
    youtubeUrl: "",
    twitterUrl: "",
    whatsappNumber: "",
    telegramUrl: "",
    playStoreUrl: "",
    appStoreUrl: "",
  });

  const [loginHero, setLoginHero] = useState({
    tagline: "Learn, Grow, Succeed",
    heading: "Welcome back",
    subheading: "Sign in to continue learning",
    imageUrl: "",
    gradientFrom: "#7B61FF",
    gradientTo: "#9B8DFF",
  });

  interface PageConfig {
    pageLabel: string;
    pageIcon: string;
    bgColor: string;
    textColor: string;
    heroEnabled: boolean;
    heroTitle: string;
    heroSubtitle: string;
    heroBadge: string;
    heroCta: string;
    heroGradientFrom: string;
    heroGradientTo: string;
    heroCourseId: string;
    heroImageUrl: string;
  }
  const BUILT_IN_PAGE_KEYS = ["courses", "learn", "tests", "profile"];
  const BUILT_IN_LABELS: Record<string, { label: string; icon: string }> = {
    courses: { label: "Courses", icon: "📚" },
    learn:   { label: "Learn",   icon: "▶️" },
    tests:   { label: "Tests",   icon: "📝" },
    profile: { label: "Profile", icon: "👤" },
  };
  const DEFAULT_PAGE_CONFIG: PageConfig = {
    pageLabel: "", pageIcon: "",
    bgColor: "", textColor: "", heroEnabled: false,
    heroTitle: "", heroSubtitle: "", heroBadge: "", heroCta: "",
    heroGradientFrom: "#6C5CE7", heroGradientTo: "#a855f7", heroCourseId: "", heroImageUrl: "",
  };
  const BUILT_IN_DEFAULTS: Record<string, Partial<PageConfig>> = {
    courses: { heroTitle: "All Courses",     heroSubtitle: "Find the perfect course for you" },
    learn:   { heroTitle: "Short Lessons",   heroSubtitle: "Bite-sized learning, big results", heroGradientFrom: "#0984e3" },
    tests:   { heroTitle: "Practice Tests",  heroSubtitle: "Sharpen your skills with mock tests", heroGradientFrom: "#00b894" },
    profile: { heroTitle: "My Profile",      heroSubtitle: "Track your learning journey", heroGradientFrom: "#e17055" },
  };
  const makeDefaultConfig = (key: string): PageConfig => ({
    ...DEFAULT_PAGE_CONFIG, ...(BUILT_IN_DEFAULTS[key] ?? {}),
  });
  const [pageOrder, setPageOrder] = useState<string[]>(["courses", "learn", "tests", "profile"]);
  const [pageConfigs, setPageConfigs] = useState<Record<string, PageConfig>>({
    courses: makeDefaultConfig("courses"),
    learn:   makeDefaultConfig("learn"),
    tests:   makeDefaultConfig("tests"),
    profile: makeDefaultConfig("profile"),
  });
  const [activePageTab, setActivePageTab] = useState<string>("courses");
  const [editingPageKey, setEditingPageKey] = useState<string | null>(null);
  const [editPageDraft, setEditPageDraft] = useState({ label: "", icon: "" });
  const [showNewPageForm, setShowNewPageForm] = useState(false);
  const [newPageDraft, setNewPageDraft] = useState({ label: "", icon: "📄", linkedTabKey: "" });
  const isBuiltIn = (key: string) => BUILT_IN_PAGE_KEYS.includes(key);
  const updatePageConfig = (page: string, patch: Partial<PageConfig>) =>
    setPageConfigs(prev => ({ ...prev, [page]: { ...prev[page], ...patch } }));
  const resetPageConfig = (page: string) =>
    setPageConfigs(prev => ({ ...prev, [page]: { ...makeDefaultConfig(page) } }));
  const deletePage = (key: string) => {
    setPageOrder(prev => prev.filter(k => k !== key));
    setPageConfigs(prev => { const next = { ...prev }; delete next[key]; return next; });
    setActivePageTab(prev => prev === key ? (pageOrder.find(k => k !== key) ?? "courses") : prev);
    setEditingPageKey(null);
  };
  const addPage = () => {
    const key = newPageDraft.linkedTabKey || `custom_${Date.now()}`;
    const label = newPageDraft.label.trim() || "New Page";
    const icon  = newPageDraft.icon.trim()  || "📄";
    if (!pageOrder.includes(key)) {
      setPageOrder(prev => [...prev, key]);
      setPageConfigs(prev => ({ ...prev, [key]: { ...DEFAULT_PAGE_CONFIG, pageLabel: label, pageIcon: icon } }));
    }
    setActivePageTab(key);
    setShowNewPageForm(false);
    setNewPageDraft({ label: "", icon: "📄", linkedTabKey: "" });
  };
  const pageLabel = (key: string) => pageConfigs[key]?.pageLabel || BUILT_IN_LABELS[key]?.label || "Page";
  const pageIcon  = (key: string) => pageConfigs[key]?.pageIcon  || BUILT_IN_LABELS[key]?.icon  || "📄";

  useEffect(() => {
    if (!settings) return;
    setTheme({
      primaryColor: settings.appPrimaryColor ?? "",
      bgColor: settings.appBgColor ?? "",
      cardColor: settings.appCardColor ?? "",
    });
    setHome({ tagline: settings.homeTagline ?? "" });
    setFeatures({
      showReels: settings.showReels ?? false,
      showLeaderboard: settings.showLeaderboard ?? false,
      showAiDoubt: settings.showAiDoubt ?? false,
      showStreak: settings.showStreak ?? false,
      showCategoryFilter: settings.showCategoryFilter ?? false,
    });
    if (settings.tabFontWeight === "bold") setTabFontWeight("bold");
    else setTabFontWeight("normal");
    const s = settings as unknown as Record<string, unknown>;
    setIdentity({
      appName: (settings.platformName as string) ?? "",
      logoUrl: (s.logoUrl as string) ?? "",
      appIconUrl: (s.appIconUrl as string) ?? "",
      splashScreenUrl: (s.splashScreenUrl as string) ?? "",
    });
    setContact({
      phone: (s.contactPhone as string) ?? "",
      email: (s.contactEmail as string) ?? "",
      address: (s.contactAddress as string) ?? "",
    });
    setPrivacyPolicy((s.privacyPolicy as string) ?? "");
    setSocial({
      facebookUrl: (s.facebookUrl as string) ?? "",
      instagramUrl: (s.instagramUrl as string) ?? "",
      youtubeUrl: (s.youtubeUrl as string) ?? "",
      twitterUrl: (s.twitterUrl as string) ?? "",
      whatsappNumber: (s.whatsappNumber as string) ?? "",
      telegramUrl: (s.telegramUrl as string) ?? "",
      playStoreUrl: (s.playStoreUrl as string) ?? "",
      appStoreUrl: (s.appStoreUrl as string) ?? "",
    });
    setLoginHero({
      tagline: (s.loginHeroTagline as string) ?? "Learn, Grow, Succeed",
      heading: (s.loginHeroHeading as string) ?? "Welcome back",
      subheading: (s.loginHeroSubheading as string) ?? "Sign in to continue learning",
      imageUrl: (s.loginHeroImageUrl as string) ?? "",
      gradientFrom: (s.loginHeroGradientFrom as string) ?? "#7B61FF",
      gradientTo: (s.loginHeroGradientTo as string) ?? "#9B8DFF",
    });
    try {
      const parsed = JSON.parse(settings.tabsConfig ?? "[]");
      if (Array.isArray(parsed)) {
        const savedKeys = new Set((parsed as TabConfig[]).map(t => t.key));
        const merged = [
          ...parsed,
          ...DEFAULT_TABS.filter(t => !savedKeys.has(t.key)),
        ] as TabConfig[];
        setTabs(merged);
      } else {
        setTabs(DEFAULT_TABS);
      }
    } catch {
      setTabs(DEFAULT_TABS);
    }
    try {
      const parsed = JSON.parse((settings as unknown as Record<string, unknown>).heroSections as string || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) setHeroSections(parsed);
    } catch {
      /* keep default */
    }
    try {
      const raw = (settings as unknown as Record<string, unknown>).pageConfigs as string;
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        const meta = (parsed._meta as { order?: string[] } | undefined) ?? {};
        const order: string[] = meta.order ?? ["courses", "learn", "tests", "profile"];
        setPageOrder(order);
        setPageConfigs(() => {
          const next: Record<string, PageConfig> = {};
          for (const key of order) {
            const saved = (parsed[key] ?? {}) as Partial<PageConfig>;
            next[key] = { ...makeDefaultConfig(key), ...saved };
          }
          return next;
        });
      }
    } catch {
      /* keep default */
    }
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: Partial<UpdateSettingsBody> = {
        tabsConfig: JSON.stringify(tabs),
        tabFontWeight,
        appPrimaryColor: theme.primaryColor,
        appBgColor: theme.bgColor,
        appCardColor: theme.cardColor,
        homeTagline: home.tagline,
        showReels: features.showReels,
        showLeaderboard: features.showLeaderboard,
        showAiDoubt: features.showAiDoubt,
        showStreak: features.showStreak,
        showCategoryFilter: features.showCategoryFilter,
        heroSections: JSON.stringify(heroSections),
        platformName: identity.appName || undefined,
        logoUrl: identity.logoUrl || undefined,
        appIconUrl: identity.appIconUrl,
        splashScreenUrl: identity.splashScreenUrl,
        contactPhone: contact.phone,
        contactEmail: contact.email,
        contactAddress: contact.address,
        privacyPolicy: privacyPolicy || undefined,
        facebookUrl: social.facebookUrl,
        instagramUrl: social.instagramUrl,
        youtubeUrl: social.youtubeUrl,
        twitterUrl: social.twitterUrl,
        whatsappNumber: social.whatsappNumber,
        telegramUrl: social.telegramUrl,
        playStoreUrl: social.playStoreUrl,
        appStoreUrl: social.appStoreUrl,
        pageConfigs: JSON.stringify({ ...pageConfigs, _meta: { order: pageOrder } }),
        loginHeroTagline: loginHero.tagline,
        loginHeroHeading: loginHero.heading,
        loginHeroSubheading: loginHero.subheading,
        loginHeroImageUrl: loginHero.imageUrl,
        loginHeroGradientFrom: loginHero.gradientFrom,
        loginHeroGradientTo: loginHero.gradientTo,
      };
      await updateSettings.mutateAsync({ data: body as UpdateSettingsBody });
      qc.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const moveTab = (idx: number, dir: -1 | 1) => {
    const newTabs = [...tabs];
    const target = idx + dir;
    if (target < 0 || target >= newTabs.length) return;
    [newTabs[idx], newTabs[target]] = [newTabs[target], newTabs[idx]];
    setTabs(newTabs);
  };

  const updateTab = useCallback((idx: number, patch: Partial<TabConfig>) => {
    setTabs(prev => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }, []);

  const addTab = () => {
    const newTab: TabConfig = { key: `tab_${uid()}`, label: "New Tab", icon: "⭐", visible: true };
    setTabs(prev => [...prev, newTab]);
    setEditingTabIdx(tabs.length);
  };

  const deleteTab = (idx: number) => {
    setTabs(prev => prev.filter((_, i) => i !== idx));
    if (editingTabIdx === idx) setEditingTabIdx(null);
  };

  const addHeroSection = () => {
    const newSection: HeroSection = { ...DEFAULT_HERO, id: uid(), title: "New Banner", subtitle: "", badge: "" };
    setHeroSections(prev => [...prev, newSection]);
    setExpandedHero(newSection.id);
  };

  const deleteHeroSection = (id: string) => {
    setHeroSections(prev => prev.filter(s => s.id !== id));
    if (expandedHero === id) setExpandedHero(null);
  };

  const updateHeroSection = (id: string, patch: Partial<HeroSection>) => {
    setHeroSections(prev => prev.map(s => (s.id === id ? { ...s, ...patch } : s)));
  };

  const moveHero = (idx: number, dir: -1 | 1) => {
    const newSections = [...heroSections];
    const target = idx + dir;
    if (target < 0 || target >= newSections.length) return;
    [newSections[idx], newSections[target]] = [newSections[target], newSections[idx]];
    setHeroSections(newSections);
  };

  const previewHero = heroSections.find(s => s.enabled) ?? heroSections[0];

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-48 bg-card border border-card-border rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">App Customizer</h1>
          <p className="text-sm text-muted-foreground mt-1">Control every aspect of the mobile app appearance and features</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      {/* TOP ROW: Theme + Features + Home */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Theme Colors */}
        <Section title="App Theme Colors" description="Customize the primary color, background, and card surfaces">
          <ColorField
            label="Primary Color (Tab active, buttons)"
            value={theme.primaryColor}
            onChange={v => setTheme(t => ({ ...t, primaryColor: v }))}
            presets={COLOR_PRESETS.primary}
          />
          <ColorField
            label="Background Color"
            value={theme.bgColor}
            onChange={v => setTheme(t => ({ ...t, bgColor: v }))}
            presets={COLOR_PRESETS.bg}
          />
          <ColorField
            label="Card Color"
            value={theme.cardColor}
            onChange={v => setTheme(t => ({ ...t, cardColor: v }))}
            presets={COLOR_PRESETS.card}
          />
          <div className="rounded-xl overflow-hidden border border-border">
            <div className="h-14 flex items-center px-4 gap-3" style={{ backgroundColor: theme.bgColor }}>
              <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: theme.primaryColor }} />
              <div className="flex-1">
                <div className="h-2 w-20 rounded" style={{ backgroundColor: theme.primaryColor, opacity: 0.6 }} />
                <div className="h-1.5 w-14 rounded mt-1.5" style={{ backgroundColor: theme.primaryColor, opacity: 0.3 }} />
              </div>
            </div>
            <div className="h-10 flex items-center px-4 gap-2" style={{ backgroundColor: theme.cardColor }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex-1 h-1.5 rounded-full" style={{ backgroundColor: i === 0 ? theme.primaryColor : theme.primaryColor + "40" }} />
              ))}
            </div>
          </div>
        </Section>

        {/* Feature Toggles */}
        <Section title="Feature Toggles" description="Show or hide major features in the mobile app">
          <FeatureRow label="Short Video Reels" description='The "Learn" tab with short lesson reels' checked={features.showReels} onChange={v => setFeatures(f => ({ ...f, showReels: v }))} />
          <FeatureRow label="Leaderboard" description="Visible on Tests tab and Profile menu" checked={features.showLeaderboard} onChange={v => setFeatures(f => ({ ...f, showLeaderboard: v }))} />
          <FeatureRow label="AI Doubt Solver" description="Accessible from the Profile menu" checked={features.showAiDoubt} onChange={v => setFeatures(f => ({ ...f, showAiDoubt: v }))} />
          <FeatureRow label="Streak Banner" description="Daily streak display on the Home screen" checked={features.showStreak} onChange={v => setFeatures(f => ({ ...f, showStreak: v }))} />
          <FeatureRow label="Category Filter Pills" description="Course category chips on the Home screen" checked={features.showCategoryFilter} onChange={v => setFeatures(f => ({ ...f, showCategoryFilter: v }))} />
        </Section>

        {/* Home Screen */}
        <div className="space-y-5">
          <Section title="Home Screen" description="Customize the greeting tagline on the home screen">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Tagline (shown below user's name)</label>
              <input
                className="mt-1.5 w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={home.tagline}
                onChange={e => setHome(h => ({ ...h, tagline: e.target.value }))}
                placeholder="e.g. Your learning journey"
                maxLength={60}
              />
              <p className="text-xs text-muted-foreground mt-1">{home.tagline?.length ?? 0}/60 characters</p>
            </div>
            <div className="rounded-xl p-4" style={{ backgroundColor: theme.bgColor }}>
              <p className="text-xs" style={{ color: "#6b6b8d" }}>Good morning</p>
              <p className="font-black text-base text-white mt-0.5">Aryan Gupta</p>
              {home.tagline && <p className="text-xs mt-0.5" style={{ color: "#6b6b8d" }}>{home.tagline}</p>}
            </div>
          </Section>

          <Section title="Feature Status">
            <div className="space-y-1.5">
              {[
                { label: "Reels", active: features.showReels },
                { label: "Leaderboard", active: features.showLeaderboard },
                { label: "AI Doubt", active: features.showAiDoubt },
                { label: "Streak", active: features.showStreak },
                { label: "Category Filter", active: features.showCategoryFilter },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-1">
                  <span className="text-sm text-foreground">{item.label}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.active ? "bg-green-500/10 text-green-500" : "bg-muted text-muted-foreground"}`}>
                    {item.active ? "Enabled" : "Disabled"}
                  </span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>

      {/* BOTTOM ROW: Tab Nav + Hero Sections + Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left: Tab + Hero editors */}
        <div className="space-y-5">
          {/* Tab Navigation Editor */}
          <Section title="Tab Navigation" description="Edit, reorder, add or remove bottom navigation tabs">
            <div className="space-y-2">
              {tabs.map((tab, idx) => (
                <div
                  key={tab.key}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${tab.visible ? "bg-background border-border" : "bg-muted/30 border-border/50 opacity-60"}`}
                >
                  <div className="flex flex-col gap-0.5">
                    <button className="p-0.5 rounded hover:bg-muted text-muted-foreground disabled:opacity-20" onClick={() => moveTab(idx, -1)} disabled={idx === 0}>
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <button className="p-0.5 rounded hover:bg-muted text-muted-foreground disabled:opacity-20" onClick={() => moveTab(idx, 1)} disabled={idx === tabs.length - 1}>
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="relative">
                    <button
                      className="w-10 h-10 rounded-lg bg-muted border border-border text-xl flex items-center justify-center hover:bg-muted/80 transition-colors"
                      onClick={() => setShowEmojiPicker(showEmojiPicker === idx ? null : idx)}
                    >
                      {tab.icon}
                    </button>
                    {showEmojiPicker === idx && (
                      <div className="absolute left-0 top-11 z-50 bg-card border border-card-border rounded-xl shadow-lg p-3 w-56">
                        <p className="text-xs font-medium text-muted-foreground mb-2">Choose icon</p>
                        <div className="grid grid-cols-5 gap-1">
                          {COMMON_EMOJIS.map(e => (
                            <button
                              key={e}
                              className={`w-8 h-8 rounded-lg text-lg hover:bg-muted flex items-center justify-center transition-colors ${tab.icon === e ? "bg-primary/20 ring-1 ring-primary" : ""}`}
                              onClick={() => { updateTab(idx, { icon: e }); setShowEmojiPicker(null); }}
                            >
                              {e}
                            </button>
                          ))}
                        </div>
                        <div className="mt-2 pt-2 border-t border-border">
                          <input
                            className="w-full bg-background border border-input rounded px-2 py-1 text-sm text-center"
                            placeholder="Or type emoji..."
                            value={tab.icon}
                            onChange={e => updateTab(idx, { icon: e.target.value })}
                            maxLength={4}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    {editingTabIdx === idx ? (
                      <input
                        autoFocus
                        className="w-full bg-background border border-primary rounded px-2 py-1 text-sm text-foreground focus:outline-none"
                        value={tab.label}
                        onChange={e => updateTab(idx, { label: e.target.value })}
                        onBlur={() => setEditingTabIdx(null)}
                        onKeyDown={e => e.key === "Enter" && setEditingTabIdx(null)}
                      />
                    ) : (
                      <button className="text-left w-full" onDoubleClick={() => setEditingTabIdx(idx)}>
                        <p className="text-sm font-medium text-foreground">{tab.label}</p>
                        <p className="text-xs text-muted-foreground">/{tab.key === "index" ? "" : tab.key}</p>
                      </button>
                    )}
                  </div>

                  <button
                    className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground text-xs font-medium border border-border"
                    onClick={() => setEditingTabIdx(editingTabIdx === idx ? null : idx)}
                  >
                    Edit
                  </button>
                  <Toggle checked={tab.visible} onChange={v => updateTab(idx, { visible: v })} />
                  <button
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                    onClick={() => deleteTab(idx)}
                    title="Delete tab"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={addTab}
              className="w-full flex items-center justify-center gap-2 py-2.5 border border-dashed border-border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Tab
            </button>
            <p className="text-xs text-muted-foreground pt-1">Toggle to show/hide. Double-click or press Edit to rename. Click icon to change emoji. Click + to add a new tab.</p>

            <div className="pt-2 border-t border-border mt-2">
              <p className="text-xs font-medium text-muted-foreground mb-2">Tab Label Font Weight</p>
              <div className="flex gap-2">
                {(["normal", "bold"] as const).map(fw => (
                  <button
                    key={fw}
                    type="button"
                    onClick={() => setTabFontWeight(fw)}
                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${tabFontWeight === fw ? "border-primary bg-primary/10 text-primary font-semibold" : "border-border text-muted-foreground hover:border-primary/40"}`}
                    style={{ fontWeight: fw === "bold" ? 700 : 400 }}
                  >
                    {fw === "bold" ? "Bold" : "Normal"}
                  </button>
                ))}
              </div>
            </div>
          </Section>

          {/* Hero Sections Editor */}
          <Section title="Hero Banner Sections" description="Add multiple hero banners with gradients or images. They appear as a carousel.">
            <div className="space-y-3">
              {heroSections.map((section, idx) => (
                <div key={section.id} className={`rounded-xl border transition-colors ${section.enabled ? "border-border" : "border-border/40 opacity-60"}`}>
                  {/* Section header */}
                  <div className="flex items-center gap-2 p-3">
                    <div className="flex flex-col gap-0.5">
                      <button className="p-0.5 rounded hover:bg-muted text-muted-foreground disabled:opacity-20" onClick={() => moveHero(idx, -1)} disabled={idx === 0}>
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button className="p-0.5 rounded hover:bg-muted text-muted-foreground disabled:opacity-20" onClick={() => moveHero(idx, 1)} disabled={idx === heroSections.length - 1}>
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                    {/* Mini gradient/image preview */}
                    <div
                      className="w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-xs font-bold overflow-hidden"
                      style={section.type === "image" && section.imageUrl
                        ? { backgroundImage: `url(${section.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
                        : { background: `linear-gradient(135deg, ${section.gradientFrom}, ${section.gradientMid}, ${section.gradientTo})` }
                      }
                    >
                      {section.type === "image" && !section.imageUrl && <ImageIcon className="w-4 h-4 opacity-60" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{section.title || "Untitled"}</p>
                      <p className="text-xs text-muted-foreground capitalize">{section.type === "image" ? "Image banner" : "Gradient banner"}</p>
                    </div>
                    <Toggle checked={section.enabled} onChange={v => updateHeroSection(section.id, { enabled: v })} />
                    <button
                      className="px-2 py-1 text-xs rounded-lg border border-border hover:bg-muted text-muted-foreground"
                      onClick={() => setExpandedHero(expandedHero === section.id ? null : section.id)}
                    >
                      {expandedHero === section.id ? "Close" : "Edit"}
                    </button>
                    <button
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                      onClick={() => deleteHeroSection(section.id)}
                      title="Delete section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Expanded editor */}
                  {expandedHero === section.id && (
                    <div className="border-t border-border p-4 space-y-4 bg-background/50 rounded-b-xl">
                      {/* Type selector */}
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Banner Type</label>
                        <div className="flex gap-2 mt-1.5">
                          {(["gradient", "image"] as const).map(t => (
                            <button
                              key={t}
                              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors capitalize ${section.type === t ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
                              onClick={() => updateHeroSection(section.id, { type: t })}
                            >
                              {t === "gradient" ? "Gradient" : "Image"}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Image URL (if image type) */}
                      {section.type === "image" && (
                        <ImageUploadField
                          label="Banner Image"
                          hint="Upload a banner image or paste a URL"
                          aspectLabel="16:9 or 2:1 recommended"
                          value={section.imageUrl}
                          onChange={v => updateHeroSection(section.id, { imageUrl: v })}
                        />
                      )}

                      {/* Gradient colors (if gradient type) */}
                      {section.type === "gradient" && (
                        <div>
                          <label className="text-xs font-medium text-muted-foreground mb-2 block">Gradient Colors</label>
                          <div className="grid grid-cols-3 gap-2 mb-3">
                            {(["gradientFrom", "gradientMid", "gradientTo"] as const).map((key, i) => (
                              <div key={key}>
                                <label className="text-xs text-muted-foreground">{["From", "Mid", "To"][i]}</label>
                                <div className="mt-1 flex items-center gap-1.5">
                                  <input
                                    type="color"
                                    className="w-8 h-8 rounded border border-input bg-background cursor-pointer p-0.5 flex-shrink-0"
                                    value={section[key]}
                                    onChange={e => updateHeroSection(section.id, { [key]: e.target.value })}
                                  />
                                  <input
                                    className="flex-1 min-w-0 bg-background border border-input rounded px-2 py-1.5 text-xs text-foreground focus:outline-none font-mono"
                                    value={section[key]}
                                    onChange={e => updateHeroSection(section.id, { [key]: e.target.value })}
                                    maxLength={7}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {GRADIENT_PRESETS.map(p => (
                              <button
                                key={p.label}
                                className="h-8 rounded-lg text-xs font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
                                style={{ background: `linear-gradient(135deg, ${p.from}, ${p.mid}, ${p.to})` }}
                                onClick={() => updateHeroSection(section.id, { gradientFrom: p.from, gradientMid: p.mid, gradientTo: p.to })}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Content fields */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Badge Text</label>
                          <input
                            className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            value={section.badge}
                            onChange={e => updateHeroSection(section.id, { badge: e.target.value })}
                            placeholder="e.g. LIMITED TIME"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">CTA Button Label</label>
                          <input
                            className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            value={section.cta}
                            onChange={e => updateHeroSection(section.id, { cta: e.target.value })}
                            placeholder="e.g. Claim Offer"
                          />
                        </div>
                      </div>
                      {/* Link destination: course OR URL */}
                      <div>
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          CTA Destination
                          <span className="text-[10px] font-bold bg-primary/15 text-primary px-1.5 py-0.5 rounded-full">Opens on tap</span>
                        </label>

                        {/* Link type toggle */}
                        <div className="flex gap-2 mt-1.5 mb-2">
                          <button
                            type="button"
                            className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors ${!section.courseId ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40"}`}
                            onClick={() => updateHeroSection(section.id, { courseId: "" })}
                          >
                            External URL
                          </button>
                          <button
                            type="button"
                            className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors ${section.courseId ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40"}`}
                            onClick={() => updateHeroSection(section.id, { courseId: availableCourses[0]?.id ?? "" })}
                          >
                            Link to Course
                          </button>
                        </div>

                        {!section.courseId ? (
                          <>
                            <input
                              className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                              value={section.ctaUrl || ""}
                              onChange={e => updateHeroSection(section.id, { ctaUrl: e.target.value })}
                              placeholder="https://yoursite.com/buy or https://rzp.io/l/yourplan"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Paste any URL — payment page, Razorpay link, etc. Users are taken here when they tap.
                            </p>
                          </>
                        ) : (
                          <>
                            <select
                              className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                              value={section.courseId}
                              onChange={e => updateHeroSection(section.id, { courseId: e.target.value })}
                            >
                              {availableCourses.length === 0 ? (
                                <option value="">Loading courses…</option>
                              ) : (
                                availableCourses.map(c => (
                                  <option key={c.id} value={c.id}>
                                    {c.title} — {c.instructor}
                                  </option>
                                ))
                              )}
                            </select>
                            <p className="text-xs text-muted-foreground mt-1">
                              Tapping the button will open this course in the app.
                            </p>
                          </>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Title</label>
                        <input
                          className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          value={section.title}
                          onChange={e => updateHeroSection(section.id, { title: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Subtitle</label>
                        <input
                          className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          value={section.subtitle}
                          onChange={e => updateHeroSection(section.id, { subtitle: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <button
              onClick={addHeroSection}
              className="w-full flex items-center justify-center gap-2 py-2.5 border border-dashed border-border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Hero Section
            </button>
            <p className="text-xs text-muted-foreground">Banners appear as a swipeable carousel on the home screen. Toggle to show/hide individual sections.</p>
          </Section>

        </div>

        {/* Right: Live phone preview */}
        <div className="space-y-5">
          <Section title="Live Preview" description="Real-time preview of how the app looks">
            <div className="flex justify-center">
              <div
                className="w-64 rounded-3xl overflow-hidden border-4 border-gray-700 shadow-2xl"
                style={{ backgroundColor: theme.bgColor }}
              >
                {/* Status bar */}
                <div className="flex items-center justify-between px-5 pt-3 pb-1">
                  <span className="text-white text-xs font-medium">9:41</span>
                  <div className="flex gap-1">
                    <div className="w-3 h-1.5 bg-white rounded-sm opacity-70" />
                    <div className="w-3 h-1.5 bg-white rounded-sm opacity-70" />
                    <div className="w-4 h-1.5 bg-white rounded-sm" />
                  </div>
                </div>

                {/* Header */}
                <div className="px-4 pt-1 pb-2">
                  <p className="text-xs" style={{ color: "#6b6b8d" }}>Good morning</p>
                  <p className="text-white text-base font-black">Learner</p>
                  {home.tagline && <p className="text-xs mt-0.5" style={{ color: "#6b6b8d" }}>{home.tagline}</p>}
                </div>

                {/* Search */}
                <div className="px-4 pb-2">
                  <div className="rounded-xl h-8 flex items-center px-3" style={{ backgroundColor: theme.cardColor }}>
                    <span className="text-xs" style={{ color: "#6b6b8d" }}>Search courses...</span>
                  </div>
                </div>

                {/* Category pills */}
                {features.showCategoryFilter && (
                  <div className="flex gap-1.5 px-4 pb-2">
                    {["All", "Math", "Phys"].map((c, i) => (
                      <div
                        key={c}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold"
                        style={i === 0 ? { backgroundColor: theme.primaryColor, color: "white" } : { backgroundColor: theme.cardColor, color: "#aaa" }}
                      >
                        {c}
                      </div>
                    ))}
                  </div>
                )}

                {/* Streak banner */}
                {features.showStreak && (
                  <div className="mx-4 mb-2 rounded-xl px-3 py-2 flex items-center gap-2" style={{ backgroundColor: theme.cardColor }}>
                    <span className="text-base">🔥</span>
                    <div>
                      <p className="text-white text-xs font-bold">7 Day Streak!</p>
                      <div className="h-1 w-16 rounded-full mt-1" style={{ backgroundColor: theme.primaryColor + "40" }}>
                        <div className="h-1 w-10 rounded-full" style={{ backgroundColor: theme.primaryColor }} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Hero preview */}
                {previewHero && previewHero.enabled ? (
                  <div className="mx-4 mb-2">
                    {previewHero.type === "image" && previewHero.imageUrl ? (
                      <div className="rounded-xl overflow-hidden h-16 relative">
                        <img src={previewHero.imageUrl} alt="" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = "none")} />
                        <div className="absolute inset-0 bg-black/40 flex items-end p-2">
                          <p className="text-white text-xs font-black leading-tight">{previewHero.title}</p>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="rounded-xl p-3 relative overflow-hidden h-16 flex flex-col justify-between"
                        style={{ background: `linear-gradient(135deg, ${previewHero.gradientFrom}, ${previewHero.gradientMid}, ${previewHero.gradientTo})` }}
                      >
                        {previewHero.badge && <p className="text-white/70 text-[8px] font-semibold uppercase tracking-wider">{previewHero.badge}</p>}
                        <p className="text-white text-xs font-black leading-tight">{previewHero.title}{previewHero.subtitle ? " " + previewHero.subtitle : ""}</p>
                        <div className="absolute -right-4 -top-4 w-16 h-16 rounded-full bg-white/10" />
                      </div>
                    )}
                    {heroSections.filter(s => s.enabled).length > 1 && (
                      <div className="flex justify-center gap-1 mt-1.5">
                        {heroSections.filter(s => s.enabled).map((s, i) => (
                          <div key={s.id} className="h-1 rounded-full" style={{ width: i === 0 ? 14 : 5, backgroundColor: i === 0 ? theme.primaryColor : theme.primaryColor + "40" }} />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mx-4 mb-2 h-16 rounded-xl border border-dashed border-gray-600 flex items-center justify-center">
                    <span className="text-xs" style={{ color: "#6b6b8d" }}>No banner</span>
                  </div>
                )}

                {/* Course card mock */}
                <div className="mx-4 mb-2 rounded-xl p-3" style={{ backgroundColor: theme.cardColor }}>
                  <div className="flex gap-2 items-start">
                    <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: theme.primaryColor + "30" }} />
                    <div className="flex-1">
                      <div className="h-2 rounded w-28" style={{ backgroundColor: theme.primaryColor, opacity: 0.5 }} />
                      <div className="h-1.5 rounded w-20 mt-1.5" style={{ backgroundColor: "#333" }} />
                    </div>
                    <div className="px-2 py-1 rounded-full text-xs font-bold text-white" style={{ backgroundColor: theme.primaryColor }}>
                      Free
                    </div>
                  </div>
                </div>

                {/* Tab bar */}
                <div className="border-t border-gray-800 px-2 py-2 mt-1" style={{ backgroundColor: "#0d0d1a" }}>
                  <div className="flex justify-around">
                    {tabs.filter(t => t.visible).slice(0, 6).map((tab, i) => (
                      <div key={tab.key} className="flex flex-col items-center gap-0.5">
                        <span className="text-base leading-none">{tab.icon}</span>
                        <span className="text-[9px] font-medium" style={{ color: i === 0 ? theme.primaryColor : "#888" }}>
                          {tab.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Section>

          {/* Summary */}
          <Section title="Customization Summary">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Primary Color", value: theme.primaryColor, type: "color" },
                { label: "Background", value: theme.bgColor, type: "color" },
                { label: "Active Tabs", value: `${tabs.filter(t => t.visible).length} / ${tabs.length}`, type: "text" },
                { label: "Features On", value: `${Object.values(features).filter(Boolean).length} / 5`, type: "text" },
                { label: "Hero Banners", value: `${heroSections.filter(s => s.enabled).length} active`, type: "text" },
              ].map(item => (
                <div key={item.label} className="bg-background rounded-lg p-3 border border-border">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {item.type === "color" && (
                      <div className="w-4 h-4 rounded-sm flex-shrink-0" style={{ backgroundColor: item.value }} />
                    )}
                    <p className="text-sm font-bold text-foreground font-mono">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>

      {/* PAGE CUSTOMIZER */}
      <Section title="Page Customizer" description="Set custom background, text color, and hero banner for each app page">
        {/* Page tabs */}
        <div className="flex gap-2 flex-wrap mb-2 items-center">
          {pageOrder.map(page => (
            <div key={page} className="relative group flex items-center gap-0.5">
              <button
                onClick={() => { setActivePageTab(page); setEditingPageKey(null); setShowNewPageForm(false); }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${
                  activePageTab === page
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <span>{pageIcon(page)}</span>
                {pageLabel(page)}
                {(pageConfigs[page]?.bgColor || pageConfigs[page]?.textColor || pageConfigs[page]?.heroEnabled || pageConfigs[page]?.heroImageUrl) && (
                  <span className="w-2 h-2 rounded-full bg-green-500 ml-1" />
                )}
              </button>
              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5">
                <button
                  title="Edit label & icon"
                  className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => {
                    setActivePageTab(page);
                    setEditingPageKey(page);
                    setShowNewPageForm(false);
                    setEditPageDraft({ label: pageLabel(page), icon: pageIcon(page) });
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  title={isBuiltIn(page) ? "Reset all customization" : "Delete this tab"}
                  className="p-1.5 rounded-md hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                  onClick={() => {
                    if (isBuiltIn(page)) {
                      if (confirm(`Reset all customization for "${pageLabel(page)}"? This cannot be undone.`)) {
                        resetPageConfig(page);
                        setEditingPageKey(null);
                      }
                    } else {
                      if (confirm(`Delete the "${pageLabel(page)}" tab? This cannot be undone.`)) {
                        deletePage(page);
                      }
                    }
                  }}
                >
                  {isBuiltIn(page) ? <RotateCcw className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          ))}

          {/* Add new tab button */}
          <button
            onClick={() => { setShowNewPageForm(v => !v); setEditingPageKey(null); setNewPageDraft({ label: "", icon: "📄", linkedTabKey: "" }); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-dashed border-border text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Tab
          </button>
        </div>

        {/* New tab form */}
        {showNewPageForm && (
          <div className="mb-4 p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
            <p className="text-xs font-semibold text-foreground">Create new tab — <span className="font-normal text-muted-foreground">link to an existing navigation tab or create a standalone page</span></p>

            {/* Tab link selector */}
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Link to navigation tab</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {tabs.map(tab => {
                  const alreadyConfigured = pageOrder.includes(tab.key);
                  const isSelected = newPageDraft.linkedTabKey === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        if (alreadyConfigured) return;
                        setNewPageDraft(d => ({
                          ...d,
                          linkedTabKey: isSelected ? "" : tab.key,
                          label: isSelected ? d.label : (d.label || tab.label),
                          icon:  isSelected ? d.icon  : (d.icon  || tab.icon),
                        }));
                      }}
                      disabled={alreadyConfigured}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors text-left ${
                        isSelected
                          ? "border-primary bg-primary/10 text-foreground font-medium"
                          : alreadyConfigured
                          ? "border-border bg-muted/40 text-muted-foreground/50 cursor-not-allowed"
                          : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                      }`}
                    >
                      <span className="text-base leading-none">{tab.icon}</span>
                      <span className="truncate flex-1">{tab.label}</span>
                      {alreadyConfigured && <span className="text-[10px] shrink-0 text-muted-foreground/60">configured</span>}
                      {isSelected && <span className="text-[10px] shrink-0 text-primary">✓</span>}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                {newPageDraft.linkedTabKey
                  ? `This page config will apply to the "${tabs.find(t => t.key === newPageDraft.linkedTabKey)?.label}" tab`
                  : "Select a tab above, or leave blank to create a standalone page config"}
              </p>
            </div>

            {/* Label + icon */}
            <div className="flex gap-2 items-end flex-wrap">
              <div className="w-20 flex-shrink-0">
                <label className="text-xs text-muted-foreground">Icon (emoji)</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-2 py-2 text-center text-lg focus:outline-none focus:ring-2 focus:ring-ring"
                  value={newPageDraft.icon}
                  onChange={e => setNewPageDraft(d => ({ ...d, icon: e.target.value }))}
                  maxLength={4}
                  placeholder="📄"
                />
              </div>
              <div className="flex-1 min-w-32">
                <label className="text-xs text-muted-foreground">Label</label>
                <input
                  autoFocus
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={newPageDraft.label}
                  onChange={e => setNewPageDraft(d => ({ ...d, label: e.target.value }))}
                  placeholder="e.g. Announcements"
                  onKeyDown={e => {
                    if (e.key === "Enter" && (newPageDraft.label.trim() || newPageDraft.linkedTabKey)) addPage();
                    if (e.key === "Escape") setShowNewPageForm(false);
                  }}
                />
              </div>
              <button
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
                disabled={!newPageDraft.label.trim() && !newPageDraft.linkedTabKey}
                onClick={addPage}
              >
                Create
              </button>
              <button
                className="px-3 py-2 border border-border text-muted-foreground rounded-lg text-sm hover:bg-muted transition-colors"
                onClick={() => { setShowNewPageForm(false); setNewPageDraft({ label: "", icon: "📄", linkedTabKey: "" }); }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Inline label/icon editor */}
        {editingPageKey && (
          <div className="mb-4 p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
            <p className="text-xs font-semibold text-foreground">Edit tab — <span className="font-normal text-muted-foreground">updates the label and icon shown on this tab</span></p>
            <div className="flex gap-2 items-end flex-wrap">
              <div className="w-20 flex-shrink-0">
                <label className="text-xs text-muted-foreground">Icon (emoji)</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-2 py-2 text-center text-lg focus:outline-none focus:ring-2 focus:ring-ring"
                  value={editPageDraft.icon}
                  onChange={e => setEditPageDraft(d => ({ ...d, icon: e.target.value }))}
                  maxLength={4}
                  placeholder={BUILT_IN_LABELS[editingPageKey]?.icon ?? "📄"}
                />
              </div>
              <div className="flex-1 min-w-32">
                <label className="text-xs text-muted-foreground">Label</label>
                <input
                  className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={editPageDraft.label}
                  onChange={e => setEditPageDraft(d => ({ ...d, label: e.target.value }))}
                  placeholder={BUILT_IN_LABELS[editingPageKey]?.label ?? "Page"}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      updatePageConfig(editingPageKey, { pageLabel: editPageDraft.label.trim(), pageIcon: editPageDraft.icon.trim() });
                      setEditingPageKey(null);
                    }
                    if (e.key === "Escape") setEditingPageKey(null);
                  }}
                />
              </div>
              <button
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
                onClick={() => {
                  updatePageConfig(editingPageKey, { pageLabel: editPageDraft.label.trim(), pageIcon: editPageDraft.icon.trim() });
                  setEditingPageKey(null);
                }}
              >
                Save
              </button>
              <button
                className="px-3 py-2 border border-border text-muted-foreground rounded-lg text-sm hover:bg-muted transition-colors"
                onClick={() => setEditingPageKey(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Active page config */}
        {pageOrder.map(page => activePageTab === page && (
          <div key={page} className="space-y-5">
            {/* Colors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <ColorField
                  label="Background Color (leave blank for default)"
                  value={pageConfigs[page].bgColor}
                  onChange={v => updatePageConfig(page, { bgColor: v })}
                  presets={["", "#08080f", "#0d0d1a", "#0a0a1a", "#ffffff", "#f8fafc", "#1a1a2e", "#0f0c29"]}
                />
                {pageConfigs[page].bgColor && (
                  <button
                    onClick={() => updatePageConfig(page, { bgColor: "" })}
                    className="mt-1.5 text-xs text-muted-foreground hover:text-destructive underline"
                  >
                    Reset to default
                  </button>
                )}
              </div>
              <div>
                <ColorField
                  label="Text Color (leave blank for default)"
                  value={pageConfigs[page].textColor}
                  onChange={v => updatePageConfig(page, { textColor: v })}
                  presets={["", "#ffffff", "#f8fafc", "#0d0d0d", "#1e293b", "#7B61FF", "#6C5CE7"]}
                />
                {pageConfigs[page].textColor && (
                  <button
                    onClick={() => updatePageConfig(page, { textColor: "" })}
                    className="mt-1.5 text-xs text-muted-foreground hover:text-destructive underline"
                  >
                    Reset to default
                  </button>
                )}
              </div>
            </div>

            {/* Hero section */}
            <div className="border border-border rounded-xl overflow-hidden">
              <div
                className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => updatePageConfig(page, { heroEnabled: !pageConfigs[page].heroEnabled })}
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">Hero Banner</p>
                  <p className="text-xs text-muted-foreground">Show a gradient hero section at the top of the {pageLabel(page)} page</p>
                </div>
                <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${pageConfigs[page].heroEnabled ? "bg-primary" : "bg-muted"}`}>
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${pageConfigs[page].heroEnabled ? "translate-x-6" : "translate-x-1"}`} />
                </div>
              </div>

              {pageConfigs[page].heroEnabled && (
                <div className="border-t border-border p-4 space-y-4 bg-background/50">
                  {/* Hero preview */}
                  <div
                    className="rounded-xl px-5 py-6 text-white flex items-center gap-4"
                    style={{ background: `linear-gradient(135deg, ${pageConfigs[page].heroGradientFrom}, ${pageConfigs[page].heroGradientTo})` }}
                  >
                    <div className="flex-1 min-w-0">
                      {pageConfigs[page].heroBadge && (
                        <span className="text-xs font-bold uppercase tracking-widest opacity-80 mb-1 block">{pageConfigs[page].heroBadge}</span>
                      )}
                      <p className="text-lg font-black leading-tight">{pageConfigs[page].heroTitle || "Hero Title"}</p>
                      {pageConfigs[page].heroSubtitle && (
                        <p className="text-sm opacity-80 mt-0.5">{pageConfigs[page].heroSubtitle}</p>
                      )}
                      {pageConfigs[page].heroCta && (
                        <span className="mt-3 inline-block px-4 py-1.5 bg-white/20 rounded-full text-xs font-semibold">{pageConfigs[page].heroCta}</span>
                      )}
                    </div>
                    {pageConfigs[page].heroImageUrl && (
                      <img
                        src={pageConfigs[page].heroImageUrl}
                        alt="Hero thumbnail"
                        className="w-20 h-20 rounded-xl object-cover flex-shrink-0 shadow-lg ring-2 ring-white/20"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Hero Title *</label>
                      <input
                        className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        value={pageConfigs[page].heroTitle}
                        onChange={e => updatePageConfig(page, { heroTitle: e.target.value })}
                        placeholder="e.g. All Courses"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Subtitle</label>
                      <input
                        className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        value={pageConfigs[page].heroSubtitle}
                        onChange={e => updatePageConfig(page, { heroSubtitle: e.target.value })}
                        placeholder="e.g. Find the perfect course"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Badge Text</label>
                      <input
                        className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        value={pageConfigs[page].heroBadge}
                        onChange={e => updatePageConfig(page, { heroBadge: e.target.value })}
                        placeholder="e.g. NEW"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">CTA Button Text</label>
                      <input
                        className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        value={pageConfigs[page].heroCta}
                        onChange={e => updatePageConfig(page, { heroCta: e.target.value })}
                        placeholder="e.g. Browse Now"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <ColorField
                      label="Gradient From"
                      value={pageConfigs[page].heroGradientFrom}
                      onChange={v => updatePageConfig(page, { heroGradientFrom: v })}
                      presets={["#6C5CE7", "#0984e3", "#00b894", "#e17055", "#d63031", "#2d3436", "#7B61FF"]}
                    />
                    <ColorField
                      label="Gradient To"
                      value={pageConfigs[page].heroGradientTo}
                      onChange={v => updatePageConfig(page, { heroGradientTo: v })}
                      presets={["#a855f7", "#74b9ff", "#55efc4", "#fab1a0", "#fd79a8", "#636e72", "#a855f7"]}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Link to Course (CTA button navigates here)</label>
                    <select
                      className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      value={pageConfigs[page].heroCourseId}
                      onChange={e => updatePageConfig(page, { heroCourseId: e.target.value })}
                    >
                      <option value="">— No course link —</option>
                      {availableCourses.map(c => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2 border-t border-border">
                    <ImageUploadField
                      label="Thumbnail Image (optional)"
                      hint="Shown on the right side of the hero banner"
                      aspectLabel="1:1 square · 400×400 px recommended · PNG or JPG · max 2 MB"
                      value={pageConfigs[page].heroImageUrl}
                      onChange={v => updatePageConfig(page, { heroImageUrl: v })}
                    />
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                      💡 <strong>Best results:</strong> Use a square image (400×400 px or larger). Avoid text near the edges — the image is cropped to a rounded square on the app. PNG with a transparent or gradient-friendly background works best.
                    </p>
                    {pageConfigs[page].heroImageUrl && (
                      <button
                        className="mt-2 text-xs text-destructive hover:underline"
                        onClick={() => updatePageConfig(page, { heroImageUrl: "" })}
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </Section>

      {/* ROW 3: App Identity + Privacy Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* App Identity */}
        <Section title="App Identity" description="App name, logo, icon and splash screen. The name appears throughout the mobile app.">
          {/* App Name */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">App Name</label>
            <input
              className="mt-1.5 w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-medium"
              value={identity.appName}
              onChange={e => setIdentity(prev => ({ ...prev, appName: e.target.value }))}
              placeholder="ShikshaLok"
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground mt-1">Shown on the login screen, share messages, and throughout the app</p>
          </div>

          <ImageUploadField
            label="App Logo"
            hint="Shown in the app header and login screen"
            value={identity.logoUrl}
            onChange={url => setIdentity(prev => ({ ...prev, logoUrl: url }))}
            aspectLabel="any ratio, min 200×200"
          />
          <ImageUploadField
            label="App Icon"
            hint="Square icon shown on the device home screen"
            value={identity.appIconUrl}
            onChange={url => setIdentity(prev => ({ ...prev, appIconUrl: url }))}
            aspectLabel="1024×1024 recommended"
          />
          <ImageUploadField
            label="Splash Screen"
            hint="Full-screen image displayed while the app loads"
            value={identity.splashScreenUrl}
            onChange={url => setIdentity(prev => ({ ...prev, splashScreenUrl: url }))}
            aspectLabel="1242×2688 recommended"
          />
        </Section>

        {/* Privacy Policy */}
        <Section title="Privacy Policy" description="This text is shown in the app under Profile → Privacy & Security. Write in plain text or paste HTML.">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-muted-foreground">Policy Content</label>
              <span className="text-xs text-muted-foreground">{privacyPolicy.length} chars</span>
            </div>
            <textarea
              className="w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none font-mono leading-relaxed"
              rows={12}
              value={privacyPolicy}
              onChange={e => setPrivacyPolicy(e.target.value)}
              placeholder={`Privacy Policy

1. Information We Collect
We collect information you provide directly to us, such as your name, email address, and any other information you choose to provide.

2. How We Use Your Information
We use the information we collect to provide, maintain, and improve our services...

3. Contact Us
If you have questions about this Privacy Policy, contact us at support@yourapp.com`}
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Displayed in the mobile app under Profile → Privacy & Security. Supports plain text.
            </p>
          </div>
        </Section>
      </div>

      {/* ROW: Login / Register Page Hero */}
      <Section
        title="Login & Registration Page Hero"
        description="Customise the top hero section that users see on the Login and Register screens. You can set a background image or gradient, change the tagline, the heading and the subheading. Leave a field blank to hide that element."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Text fields */}
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-muted/40 border border-border text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">How it works:</strong> The tagline appears below the app name in the coloured hero area. The heading and subheading are shown in the white form area below. Clearing any field hides that element on the mobile screen.
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-muted-foreground">Tagline</label>
                <button
                  type="button"
                  onClick={() => setLoginHero(p => ({ ...p, tagline: "" }))}
                  className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1"
                  title="Clear tagline"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <input
                className="w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={loginHero.tagline}
                onChange={e => setLoginHero(p => ({ ...p, tagline: e.target.value }))}
                placeholder="Learn, Grow, Succeed"
                maxLength={80}
              />
              <p className="text-xs text-muted-foreground mt-1">Shown inside the gradient hero area below the app name</p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-muted-foreground">Heading</label>
                <button
                  type="button"
                  onClick={() => setLoginHero(p => ({ ...p, heading: "" }))}
                  className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1"
                  title="Clear heading"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <input
                className="w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={loginHero.heading}
                onChange={e => setLoginHero(p => ({ ...p, heading: e.target.value }))}
                placeholder="Welcome back"
                maxLength={80}
              />
              <p className="text-xs text-muted-foreground mt-1">Large bold text shown above the email/password fields</p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-muted-foreground">Subheading</label>
                <button
                  type="button"
                  onClick={() => setLoginHero(p => ({ ...p, subheading: "" }))}
                  className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1"
                  title="Clear subheading"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <input
                className="w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={loginHero.subheading}
                onChange={e => setLoginHero(p => ({ ...p, subheading: e.target.value }))}
                placeholder="Sign in to continue learning"
                maxLength={120}
              />
              <p className="text-xs text-muted-foreground mt-1">Smaller muted text shown below the heading</p>
            </div>
          </div>

          {/* Hero background: image or gradient */}
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-muted/40 border border-border text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Background:</strong> Upload or paste a hero image URL to replace the gradient with a full-bleed photo. Leave blank to use the gradient colours below instead.
            </div>
            <ImageUploadField
              label="Hero Background Image"
              hint="If set, this image replaces the gradient. Recommended: 1080×600px"
              value={loginHero.imageUrl}
              onChange={url => setLoginHero(p => ({ ...p, imageUrl: url }))}
              aspectLabel="1080×600 recommended"
            />
            {loginHero.imageUrl && (
              <button
                type="button"
                onClick={() => setLoginHero(p => ({ ...p, imageUrl: "" }))}
                className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-500"
              >
                <Trash2 className="w-3 h-3" /> Remove image (revert to gradient)
              </button>
            )}
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-2">
                Gradient Colours <span className="text-muted-foreground/60">(used when no image is set)</span>
              </label>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground mb-1 block">From</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={loginHero.gradientFrom}
                      onChange={e => setLoginHero(p => ({ ...p, gradientFrom: e.target.value }))}
                      className="w-9 h-9 rounded-lg border border-input cursor-pointer bg-background p-0.5"
                    />
                    <input
                      className="flex-1 bg-background border border-input rounded-lg px-2 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                      value={loginHero.gradientFrom}
                      onChange={e => setLoginHero(p => ({ ...p, gradientFrom: e.target.value }))}
                      placeholder="#7B61FF"
                      maxLength={7}
                    />
                  </div>
                </div>
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground mb-1 block">To</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={loginHero.gradientTo}
                      onChange={e => setLoginHero(p => ({ ...p, gradientTo: e.target.value }))}
                      className="w-9 h-9 rounded-lg border border-input cursor-pointer bg-background p-0.5"
                    />
                    <input
                      className="flex-1 bg-background border border-input rounded-lg px-2 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                      value={loginHero.gradientTo}
                      onChange={e => setLoginHero(p => ({ ...p, gradientTo: e.target.value }))}
                      placeholder="#9B8DFF"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>
              {/* Gradient preview */}
              <div
                className="mt-3 h-14 rounded-xl flex items-center justify-center gap-3 px-4"
                style={{ background: `linear-gradient(135deg, ${loginHero.gradientFrom}, ${loginHero.gradientTo})` }}
              >
                <span className="text-white text-xs font-semibold opacity-90">App Name</span>
                {loginHero.tagline && (
                  <span className="text-white/70 text-xs">{loginHero.tagline}</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">Live gradient preview</p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setLoginHero({
                  tagline: "Learn, Grow, Succeed",
                  heading: "Welcome back",
                  subheading: "Sign in to continue learning",
                  imageUrl: "",
                  gradientFrom: "#7B61FF",
                  gradientTo: "#9B8DFF",
                })}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-3 py-2 hover:bg-muted transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset all to defaults
              </button>
            </div>
          </div>
        </div>
      </Section>

      {/* ROW 4: Contact Details + Connect App */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Contact Details */}
        <Section title="Contact Details" description="Support contact information shown in the app under Help & Support.">
          <div className="space-y-4">
            {([
              { key: "phone" as const, label: "📞 Support Phone", placeholder: "+91 98765 43210", type: "tel" },
              { key: "email" as const, label: "✉️ Support Email", placeholder: "support@yourapp.com", type: "email" },
              { key: "address" as const, label: "📍 Office Address", placeholder: "123 Main Street, City, State, PIN", type: "text" },
            ] as Array<{ key: keyof typeof contact; label: string; placeholder: string; type: string }>).map(({ key, label, placeholder, type }) => (
              <div key={key}>
                <label className="text-xs font-medium text-muted-foreground">{label}</label>
                <input
                  type={type}
                  className="mt-1.5 w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={contact[key]}
                  onChange={e => setContact(prev => ({ ...prev, [key]: e.target.value }))}
                  placeholder={placeholder}
                />
              </div>
            ))}
          </div>
          {(contact.phone || contact.email || contact.address) && (
            <div className="mt-4 rounded-xl border border-border p-4 bg-muted/30 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Preview — Help & Support</p>
              {contact.phone && <p className="text-sm text-foreground">📞 {contact.phone}</p>}
              {contact.email && <p className="text-sm text-foreground">✉️ {contact.email}</p>}
              {contact.address && <p className="text-sm text-foreground">📍 {contact.address}</p>}
            </div>
          )}
        </Section>

        {/* Connect App */}
        <Section title="Connect App" description="App store links and social media handles. Shown in the app's Help & Support or About page.">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">App Store Links</p>
            {([
              { key: "playStoreUrl" as const, label: "▶ Google Play Store", placeholder: "https://play.google.com/store/apps/details?id=com.yourapp", icon: "🤖" },
              { key: "appStoreUrl" as const, label: "🍎 Apple App Store", placeholder: "https://apps.apple.com/app/yourapp/id123456789", icon: "🍎" },
            ] as Array<{ key: keyof typeof social; label: string; placeholder: string; icon: string }>).map(({ key, label, placeholder, icon }) => (
              <div key={key} className="mb-3">
                <label className="text-xs font-medium text-muted-foreground">{label}</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                    value={social[key]}
                    onChange={e => setSocial(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                  />
                  {social[key] && (
                    <a href={social[key]} target="_blank" rel="noopener noreferrer"
                      className="flex items-center px-2 rounded-lg border border-border hover:bg-muted text-muted-foreground">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}

            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 pt-2 border-t border-border">Social Media</p>
            {([
              { key: "facebookUrl" as const, label: "Facebook Page URL", placeholder: "https://facebook.com/yourpage", emoji: "📘" },
              { key: "instagramUrl" as const, label: "Instagram Profile URL", placeholder: "https://instagram.com/yourhandle", emoji: "📸" },
              { key: "youtubeUrl" as const, label: "YouTube Channel URL", placeholder: "https://youtube.com/@yourchannel", emoji: "📺" },
              { key: "twitterUrl" as const, label: "X (Twitter) Profile URL", placeholder: "https://twitter.com/yourhandle", emoji: "🐦" },
              { key: "whatsappNumber" as const, label: "WhatsApp Number", placeholder: "+919876543210 (with country code, no spaces)", emoji: "💬" },
              { key: "telegramUrl" as const, label: "Telegram Channel/Group URL", placeholder: "https://t.me/yourgroup", emoji: "✈️" },
            ] as Array<{ key: keyof typeof social; label: string; placeholder: string; emoji: string }>).map(({ key, label, placeholder, emoji }) => (
              <div key={key} className="mb-3">
                <label className="text-xs font-medium text-muted-foreground">{emoji} {label}</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                    value={social[key]}
                    onChange={e => setSocial(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                  />
                  {social[key] && (
                    <a
                      href={key === "whatsappNumber" ? `https://wa.me/${social[key].replace(/\D/g, "")}` : social[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center px-2 rounded-lg border border-border hover:bg-muted text-muted-foreground"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}

            {/* Social preview chips */}
            {Object.values(social).some(v => v) && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Active Links</p>
                <div className="flex flex-wrap gap-2">
                  {social.playStoreUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-green-500/10 text-green-500 border border-green-500/20">🤖 Play Store</span>}
                  {social.appStoreUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-500 border border-blue-500/20">🍎 App Store</span>}
                  {social.facebookUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-700/10 text-blue-700 border border-blue-700/20">📘 Facebook</span>}
                  {social.instagramUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-pink-500/10 text-pink-500 border border-pink-500/20">📸 Instagram</span>}
                  {social.youtubeUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20">📺 YouTube</span>}
                  {social.twitterUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-sky-500/10 text-sky-500 border border-sky-500/20">🐦 Twitter</span>}
                  {social.whatsappNumber && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-green-400/10 text-green-400 border border-green-400/20">💬 WhatsApp</span>}
                  {social.telegramUrl && <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-sky-400/10 text-sky-400 border border-sky-400/20">✈️ Telegram</span>}
                </div>
              </div>
            )}
          </div>
        </Section>
      </div>
    </div>
  );
}
