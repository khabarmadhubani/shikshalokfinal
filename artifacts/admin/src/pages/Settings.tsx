import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings } from "@workspace/api-client-react";
import { getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Save, CheckCircle } from "lucide-react";
import type { UpdateSettingsBody } from "@workspace/api-client-react";

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-semibold text-foreground border-b border-border pb-3">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

export default function Settings() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState<Partial<UpdateSettingsBody>>({});

  useEffect(() => {
    if (settings) {
      setForm({
        platformName: settings.platformName,
        primaryColor: settings.primaryColor,
        accentColor: settings.accentColor,
        maintenanceMode: settings.maintenanceMode,
        allowRegistration: settings.allowRegistration,
        emailVerificationRequired: settings.emailVerificationRequired,
        maxFreeCoursesPerUser: settings.maxFreeCoursesPerUser,
        subscriptionPrice: settings.subscriptionPrice,
        referralBonusXP: settings.referralBonusXP,
        dailyGoalMinutes: settings.dailyGoalMinutes,
        streakFreezesAllowed: settings.streakFreezesAllowed,
        featuredBannerText: settings.featuredBannerText,
        supportEmail: settings.supportEmail,
        privacyPolicy: settings.privacyPolicy ?? "",
        contactPhone: settings.contactPhone ?? "",
        contactEmail: settings.contactEmail ?? "",
        contactAddress: settings.contactAddress ?? "",
        liveStreamVolumeGain: settings.liveStreamVolumeGain ?? 1.0,
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings.mutateAsync({ data: form as UpdateSettingsBody });
    qc.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const set = (key: keyof UpdateSettingsBody, val: unknown) => setForm(f => ({ ...f, [key]: val }));

  if (isLoading) {
    return <div className="p-6 space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-card border border-card-border rounded-xl animate-pulse" />)}</div>;
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Platform configuration and controls</p>
        </div>
        <button
          onClick={handleSubmit}
          disabled={updateSettings.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="General">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Platform Name</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.platformName ?? ""} onChange={e => set("platformName", e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Featured Banner Text</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.featuredBannerText ?? ""} onChange={e => set("featuredBannerText", e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Support Email</label>
              <input type="email" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.supportEmail ?? ""} onChange={e => set("supportEmail", e.target.value)} />
            </div>
          </div>
        </Section>

        <Section title="Branding">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Primary Color</label>
              <div className="mt-1 flex items-center gap-2">
                <input type="color" className="w-10 h-9 rounded-lg border border-input bg-background cursor-pointer p-0.5" value={form.primaryColor ?? "#5C4EFF"} onChange={e => set("primaryColor", e.target.value)} />
                <input className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.primaryColor ?? ""} onChange={e => set("primaryColor", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Accent Color</label>
              <div className="mt-1 flex items-center gap-2">
                <input type="color" className="w-10 h-9 rounded-lg border border-input bg-background cursor-pointer p-0.5" value={form.accentColor ?? "#FF6B2B"} onChange={e => set("accentColor", e.target.value)} />
                <input className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.accentColor ?? ""} onChange={e => set("accentColor", e.target.value)} />
              </div>
            </div>
          </div>
        </Section>

        <Section title="Access Control">
          <Field label="Maintenance Mode" description="Show a maintenance page to all visitors">
            <Toggle checked={form.maintenanceMode ?? false} onChange={v => set("maintenanceMode", v)} />
          </Field>
          <Field label="Allow Registration" description="Let new users sign up">
            <Toggle checked={form.allowRegistration ?? true} onChange={v => set("allowRegistration", v)} />
          </Field>
          <Field label="Email Verification Required" description="Users must verify email before accessing content">
            <Toggle checked={form.emailVerificationRequired ?? false} onChange={v => set("emailVerificationRequired", v)} />
          </Field>
        </Section>

        <Section title="Pricing & Limits">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Subscription Price (₹/month)</label>
              <input type="number" min={0} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.subscriptionPrice ?? 499} onChange={e => set("subscriptionPrice", Number(e.target.value))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Max Free Courses Per User</label>
              <input type="number" min={0} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.maxFreeCoursesPerUser ?? 3} onChange={e => set("maxFreeCoursesPerUser", Number(e.target.value))} />
            </div>
          </div>
        </Section>

        <Section title="Gamification">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Referral Bonus XP</label>
              <input type="number" min={0} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.referralBonusXP ?? 100} onChange={e => set("referralBonusXP", Number(e.target.value))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Daily Goal (minutes)</label>
              <input type="number" min={5} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.dailyGoalMinutes ?? 30} onChange={e => set("dailyGoalMinutes", Number(e.target.value))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Streak Freezes Allowed</label>
              <input type="number" min={0} max={10} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={form.streakFreezesAllowed ?? 2} onChange={e => set("streakFreezesAllowed", Number(e.target.value))} />
            </div>
          </div>
        </Section>

        <Section title="Contact Details">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Contact Phone</label>
              <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="+91 98765 43210" value={form.contactPhone ?? ""} onChange={e => set("contactPhone", e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Contact Email</label>
              <input type="email" className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="contact@shikshaalok.com" value={form.contactEmail ?? ""} onChange={e => set("contactEmail", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Contact Address</label>
            <input className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="123 Learning St, Mumbai, Maharashtra 400001" value={form.contactAddress ?? ""} onChange={e => set("contactAddress", e.target.value)} />
          </div>
        </Section>

        <Section title="Live Stream">
          <Field
            label="Student Audio Volume"
            description="Volume boost applied to the live stream audio for students. 100% = default, 150% = louder, 200% = loudest."
          >
            <div className="mt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">100% (Default)</span>
                <span className="text-sm font-bold text-primary">{Math.round((form.liveStreamVolumeGain ?? 1.0) * 100)}%</span>
                <span className="text-xs text-muted-foreground">200%</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={2.0}
                step={0.1}
                value={form.liveStreamVolumeGain ?? 1.0}
                onChange={e => set("liveStreamVolumeGain", parseFloat(e.target.value))}
                className="w-full accent-primary"
              />
              <div className="flex gap-2 flex-wrap">
                {[1.0, 1.25, 1.5, 1.75, 2.0].map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set("liveStreamVolumeGain", v)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${(form.liveStreamVolumeGain ?? 1.0) === v ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
                  >
                    {Math.round(v * 100)}%
                  </button>
                ))}
              </div>
            </div>
          </Field>
        </Section>

        <Section title="Privacy Policy">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Privacy Policy Text</label>
            <p className="text-xs text-muted-foreground mt-0.5 mb-2">This text is shown in the app's Privacy Policy page. Supports plain text or markdown.</p>
            <textarea
              className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y min-h-[200px]"
              placeholder="Enter your privacy policy text here..."
              value={form.privacyPolicy ?? ""}
              onChange={e => set("privacyPolicy", e.target.value)}
            />
          </div>
        </Section>
      </form>
    </div>
  );
}
