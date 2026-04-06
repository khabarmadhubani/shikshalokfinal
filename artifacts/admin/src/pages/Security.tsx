import { useState, useEffect } from "react";
import { Shield, Lock, Globe, Activity, AlertTriangle, CheckCircle, XCircle, Eye, EyeOff, Plus, Trash2, Mail, Save, Send, Smartphone } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import type { UpdateSettingsBody } from "@workspace/api-client-react";

const ACTIVITY_LOG = [
  { id: 1, user: "admin@shikshaalok.com", action: "Logged in", ip: "103.21.44.2", location: "Mumbai, IN", time: "01 Apr 04:21", status: "success" },
  { id: 2, user: "subadmin@vidyamandir.in", action: "Exported user data", ip: "49.36.78.12", location: "Delhi, IN", time: "01 Apr 03:48", status: "warning" },
  { id: 3, user: "unknown", action: "Failed login attempt", ip: "192.168.1.1", location: "Unknown", time: "01 Apr 03:12", status: "danger" },
  { id: 4, user: "admin@shikshaalok.com", action: "Updated settings", ip: "103.21.44.2", location: "Mumbai, IN", time: "31 Mar 23:55", status: "success" },
  { id: 5, user: "moderator@allen.in", action: "Deleted test", ip: "117.55.240.8", location: "Kota, IN", time: "31 Mar 22:30", status: "warning" },
  { id: 6, user: "unknown", action: "Failed login attempt", ip: "58.11.33.99", location: "China", time: "31 Mar 21:14", status: "danger" },
];

const BLOCKED_IPS = [
  { ip: "58.11.33.99", reason: "Repeated failed login", blocked: "31 Mar 2026", attempts: 47 },
  { ip: "91.232.105.3", reason: "Suspicious API activity", blocked: "28 Mar 2026", attempts: 124 },
];

const RATE_LIMIT_DATA = [
  { time: "00:00", requests: 1200 },
  { time: "04:00", requests: 800 },
  { time: "08:00", requests: 3400 },
  { time: "12:00", requests: 5800 },
  { time: "16:00", requests: 4900 },
  { time: "20:00", requests: 6200 },
  { time: "24:00", requests: 2100 },
];

const STATUS_STYLES: Record<string, string> = {
  success: "text-green-400",
  warning: "text-yellow-400",
  danger: "text-red-400",
};

const STATUS_ICONS: Record<string, React.ElementType> = {
  success: CheckCircle,
  warning: AlertTriangle,
  danger: XCircle,
};

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`relative w-10 h-5 rounded-full transition-colors ${value ? "bg-primary" : "bg-muted/50"}`}
    >
      <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function Field({ label, value, onChange, type = "text", placeholder, hint }: {
  label: string; value: string | number; onChange: (v: string) => void;
  type?: string; placeholder?: string; hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/50"
      />
      {hint && <p className="text-xs text-muted-foreground/60 mt-1">{hint}</p>}
    </div>
  );
}

function PasswordField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder ?? "••••••••"}
          className="flex-1 bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <button onClick={() => setShow(s => !s)} className="p-2 rounded-lg border border-card-border text-muted-foreground hover:text-foreground transition-colors">
          {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

export default function Security() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"logs" | "ip" | "rate">("logs");
  const [twoFA, setTwoFA] = useState(true);
  const [ipWhitelist, setIpWhitelist] = useState(false);
  const [autoBlock, setAutoBlock] = useState(true);
  const [showKey, setShowKey] = useState(false);

  const [requireEmailOtp, setRequireEmailOtp] = useState(false);
  const [requireMobileOtp, setRequireMobileOtp] = useState(false);
  const [otpSaving, setOtpSaving] = useState(false);
  const [otpSaved, setOtpSaved] = useState(false);

  const [smtpEnabled, setSmtpEnabled] = useState(false);
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpFrom, setSmtpFrom] = useState("");
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpSaved, setSmtpSaved] = useState(false);
  const [smtpTestEmail, setSmtpTestEmail] = useState("");
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const [smsEnabled, setSmsEnabled] = useState(false);
  const [smsProvider, setSmsProvider] = useState("msg91");
  const [smsApiKey, setSmsApiKey] = useState("");
  const [smsSenderId, setSmsSenderId] = useState("");
  const [smsTemplateId, setSmsTemplateId] = useState("");
  const [smsSid, setSmsSid] = useState("");
  const [smsSaving, setSmsSaving] = useState(false);
  const [smsSaved, setSmsSaved] = useState(false);

  const { data: settings } = useGetSettings();
  const updateSettings = useUpdateSettings();

  useEffect(() => {
    if (!settings) return;
    const s = settings as unknown as Record<string, unknown>;
    setRequireEmailOtp(Boolean(s.requireEmailOtp));
    setRequireMobileOtp(Boolean(s.requireMobileOtp));
    setSmtpEnabled(Boolean(s.smtpEnabled));
    setSmtpHost(String(s.smtpHost ?? ""));
    setSmtpPort(String(s.smtpPort ?? 587));
    setSmtpSecure(Boolean(s.smtpSecure));
    setSmtpUser(String(s.smtpUser ?? ""));
    setSmtpPass(String(s.smtpPass ?? ""));
    setSmtpFrom(String(s.smtpFrom ?? ""));
    setSmsEnabled(Boolean(s.smsEnabled));
    setSmsProvider(String(s.smsProvider ?? "msg91"));
    setSmsApiKey(String(s.smsApiKey ?? ""));
    setSmsSenderId(String(s.smsSenderId ?? ""));
    setSmsTemplateId(String(s.smsTemplateId ?? ""));
    setSmsSid(String(s.smsSid ?? ""));
  }, [settings]);

  const invalidate = () => qc.invalidateQueries({ queryKey: getGetSettingsQueryKey() });

  const saveOtpPolicy = async () => {
    setOtpSaving(true);
    await updateSettings.mutateAsync({
      data: { requireEmailOtp, requireMobileOtp } as UpdateSettingsBody,
    });
    await invalidate();
    setOtpSaving(false);
    setOtpSaved(true);
    setTimeout(() => setOtpSaved(false), 2500);
  };

  const saveSmtpSettings = async () => {
    setSmtpSaving(true);
    await updateSettings.mutateAsync({
      data: {
        smtpEnabled, smtpHost, smtpPort: Number(smtpPort), smtpSecure, smtpUser, smtpPass, smtpFrom,
      } as UpdateSettingsBody,
    });
    await invalidate();
    setSmtpSaving(false);
    setSmtpSaved(true);
    setTimeout(() => setSmtpSaved(false), 2500);
  };

  const testSmtp = async () => {
    if (!smtpTestEmail.trim()) return;
    setSmtpTesting(true);
    setSmtpTestResult(null);
    try {
      const res = await fetch("/api/auth/test-smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: smtpTestEmail }),
      });
      const data = await res.json() as Record<string, unknown>;
      setSmtpTestResult({ ok: Boolean(data.ok), msg: String(data.message ?? data.error ?? "Unknown response") });
    } catch {
      setSmtpTestResult({ ok: false, msg: "Network error" });
    }
    setSmtpTesting(false);
  };

  const saveSmsSettings = async () => {
    setSmsSaving(true);
    await updateSettings.mutateAsync({
      data: {
        smsEnabled, smsProvider, smsApiKey, smsSenderId, smsTemplateId, smsSid,
      } as UpdateSettingsBody,
    });
    await invalidate();
    setSmsSaving(false);
    setSmsSaved(true);
    setTimeout(() => setSmsSaved(false), 2500);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Security Panel</h1>
        <p className="text-sm text-muted-foreground mt-1">Monitor access, configure OTP delivery, and audit activity</p>
      </div>

      {/* OTP Policy */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Shield className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Student OTP Policy</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Control when students must verify via OTP to register or log in</p>
            </div>
          </div>
          <button
            onClick={saveOtpPolicy}
            disabled={otpSaving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition disabled:opacity-60"
          >
            {otpSaved ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {otpSaved ? "Saved" : otpSaving ? "Saving..." : "Save Policy"}
          </button>
        </div>

        <div className="space-y-4">
          {[
            {
              label: "Require Email OTP",
              desc: "Students must verify their email address with a one-time code during registration and login",
              value: requireEmailOtp,
              onChange: setRequireEmailOtp,
              icon: Mail,
              color: "text-blue-400 bg-blue-500/10",
            },
            {
              label: "Require Mobile OTP",
              desc: "Students must verify their mobile number with a one-time code during registration and login",
              value: requireMobileOtp,
              onChange: setRequireMobileOtp,
              icon: Smartphone,
              color: "text-green-400 bg-green-500/10",
            },
          ].map(({ label, desc, value, onChange, icon: Icon, color }) => (
            <div key={label} className="flex items-start justify-between gap-4 p-3 rounded-lg border border-card-border bg-muted/10">
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </div>
              <Toggle value={value} onChange={onChange} />
            </div>
          ))}
        </div>

        {(requireEmailOtp || requireMobileOtp) && (
          <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400 space-y-1">
            <p className="font-semibold flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> OTP is enabled</p>
            {requireEmailOtp && !smtpEnabled && (
              <p>Email OTP requires a working SMTP provider. Configure it in the SMTP section below, or OTP codes will be shown in dev mode logs.</p>
            )}
            {requireMobileOtp && !smsEnabled && (
              <p>Mobile OTP requires a working SMS provider. Configure MSG91 or Twilio in the SMS section below, or OTP codes will be shown in dev mode logs.</p>
            )}
          </div>
        )}
      </div>

      {/* SMTP Provider */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Mail className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">SMTP Email Provider</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Configure for Gmail, Zoho, Brevo, Mailgun, etc.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Enable SMTP</span>
              <Toggle value={smtpEnabled} onChange={setSmtpEnabled} />
            </div>
            <button
              onClick={saveSmtpSettings}
              disabled={smtpSaving}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition disabled:opacity-60"
            >
              {smtpSaved ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {smtpSaved ? "Saved" : smtpSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="SMTP Host"
            value={smtpHost}
            onChange={setSmtpHost}
            placeholder="smtp.gmail.com"
            hint="e.g. smtp.gmail.com, smtp.zoho.com, smtp-relay.brevo.com"
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="SMTP Port"
              value={smtpPort}
              onChange={setSmtpPort}
              type="number"
              placeholder="587"
              hint="587 (TLS) or 465 (SSL)"
            />
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Encryption</label>
              <button
                onClick={() => setSmtpSecure(s => !s)}
                className={`w-full flex items-center justify-between px-3 py-2 border rounded-lg text-sm transition-colors ${smtpSecure ? "border-primary/50 bg-primary/10 text-primary" : "border-card-border bg-muted/20 text-muted-foreground"}`}
              >
                <span>{smtpSecure ? "SSL (port 465)" : "TLS (port 587)"}</span>
                <div className={`w-4 h-4 rounded-full border-2 ${smtpSecure ? "border-primary bg-primary" : "border-muted-foreground"}`} />
              </button>
            </div>
          </div>
          <Field
            label="SMTP Username"
            value={smtpUser}
            onChange={setSmtpUser}
            placeholder="you@gmail.com"
            hint="Usually your email address or SMTP login"
          />
          <PasswordField
            label="SMTP Password / App Password"
            value={smtpPass}
            onChange={setSmtpPass}
            placeholder="App password or SMTP password"
          />
          <div className="sm:col-span-2">
            <Field
              label="From Email Address"
              value={smtpFrom}
              onChange={setSmtpFrom}
              placeholder="noreply@yourplatform.com"
              hint="Leave blank to use the SMTP username as sender"
            />
          </div>
        </div>

        <div className="mt-4 p-3 bg-muted/10 border border-card-border rounded-lg">
          <p className="text-xs font-medium text-foreground mb-2">Quick Setup Guides</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { name: "Gmail", host: "smtp.gmail.com", port: "587", note: "Use an App Password (not your Gmail password)" },
              { name: "Zoho Mail", host: "smtp.zoho.in", port: "587", note: "Use your Zoho login credentials" },
              { name: "Brevo (Sendinblue)", host: "smtp-relay.brevo.com", port: "587", note: "Use your Brevo SMTP API key as password" },
              { name: "Mailgun", host: "smtp.mailgun.org", port: "587", note: "Use postmaster@domain and SMTP password" },
            ].map(p => (
              <button
                key={p.name}
                onClick={() => { setSmtpHost(p.host); setSmtpPort(p.port); setSmtpSecure(false); }}
                className="text-left p-2 rounded-lg border border-card-border bg-muted/10 hover:bg-primary/10 hover:border-primary/40 transition-colors"
              >
                <p className="text-xs font-semibold text-foreground">{p.name}</p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{p.host}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 border-t border-card-border pt-4">
          <p className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5" />
            Test SMTP Connection
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={smtpTestEmail}
              onChange={e => setSmtpTestEmail(e.target.value)}
              placeholder="Send test email to..."
              className="flex-1 bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/50"
            />
            <button
              onClick={testSmtp}
              disabled={smtpTesting || !smtpTestEmail.trim()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 transition disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {smtpTesting ? "Sending..." : "Send Test"}
            </button>
          </div>
          {smtpTestResult && (
            <div className={`mt-2 p-2 rounded-lg text-xs flex items-center gap-2 ${smtpTestResult.ok ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
              {smtpTestResult.ok ? <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" /> : <XCircle className="w-3.5 h-3.5 flex-shrink-0" />}
              {smtpTestResult.msg}
            </div>
          )}
        </div>
      </div>

      {/* SMS Provider */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-green-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">SMS OTP Provider</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Choose an Indian or global provider for mobile OTP delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Enable SMS</span>
              <Toggle value={smsEnabled} onChange={setSmsEnabled} />
            </div>
            <button
              onClick={saveSmsSettings}
              disabled={smsSaving}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition disabled:opacity-60"
            >
              {smsSaved ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {smsSaved ? "Saved" : smsSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-xs font-medium text-muted-foreground mb-2">Select Provider</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { id: "msg91",     name: "MSG91",      badge: "India",  desc: "DLT-compliant, most popular" },
              { id: "fast2sms",  name: "Fast2SMS",   badge: "India",  desc: "Instant OTP, no DLT needed" },
              { id: "2factor",   name: "2Factor",    badge: "India",  desc: "Simple API, auto-OTP route" },
              { id: "kaleyra",   name: "Kaleyra",    badge: "India",  desc: "Enterprise-grade platform" },
              { id: "textlocal", name: "Textlocal",  badge: "India",  desc: "Easy setup, bulk SMS" },
              { id: "twilio",    name: "Twilio",     badge: "Global", desc: "International delivery" },
            ].map(p => (
              <button
                key={p.id}
                onClick={() => setSmsProvider(p.id)}
                className={`text-left p-3 rounded-xl border transition-colors ${smsProvider === p.id ? "border-primary/50 bg-primary/10" : "border-card-border bg-muted/10 hover:bg-muted/20"}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <p className={`text-sm font-semibold ${smsProvider === p.id ? "text-primary" : "text-foreground"}`}>{p.name}</p>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${p.badge === "India" ? "bg-orange-500/15 text-orange-400" : "bg-blue-500/15 text-blue-400"}`}>{p.badge}</span>
                </div>
                <p className="text-xs text-muted-foreground">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* MSG91 */}
        {smsProvider === "msg91" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField label="Auth Key" value={smsApiKey} onChange={setSmsApiKey} placeholder="MSG91 auth key" />
            <Field label="Sender ID (DLT Approved)" value={smsSenderId} onChange={setSmsSenderId} placeholder="EDUAPP" hint="6-character DLT-registered sender ID" />
            <div className="sm:col-span-2">
              <Field label="DLT Template ID" value={smsTemplateId} onChange={setSmsTemplateId} placeholder="Template ID from MSG91 portal" hint="Register your OTP template on msg91.com → DLT → Templates" />
            </div>
            <div className="sm:col-span-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-400">
              MSG91 requires DLT registration. Register at msg91.com, create an OTP template, and paste the Template ID above.
            </div>
          </div>
        )}

        {/* Fast2SMS */}
        {smsProvider === "fast2sms" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField label="API Key" value={smsApiKey} onChange={setSmsApiKey} placeholder="Fast2SMS API key" />
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Route</label>
              <select
                value={smsSid || "otp"}
                onChange={e => setSmsSid(e.target.value)}
                className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="otp">OTP Route (recommended, no DLT needed)</option>
                <option value="dlt">DLT Route (requires DLT registration)</option>
              </select>
            </div>
            {smsSid === "dlt" && (
              <>
                <Field label="Sender ID (DLT)" value={smsSenderId} onChange={setSmsSenderId} placeholder="EDUAPP" hint="DLT-registered sender ID" />
                <Field label="Template ID" value={smsTemplateId} onChange={setSmsTemplateId} placeholder="DLT template ID" hint="From TRAI DLT portal" />
              </>
            )}
            <div className="sm:col-span-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-xs text-green-400">
              Fast2SMS OTP Route sends OTP without DLT registration. Get your API key from fast2sms.com → Developer → API.
            </div>
          </div>
        )}

        {/* 2Factor */}
        {smsProvider === "2factor" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField label="API Key" value={smsApiKey} onChange={setSmsApiKey} placeholder="2Factor API key" />
            <Field
              label="OTP Template Name (optional)"
              value={smsTemplateId}
              onChange={setSmsTemplateId}
              placeholder="Leave blank for AUTOGEN"
              hint="Create custom templates in your 2Factor dashboard (default: auto-generated message)"
            />
            <div className="sm:col-span-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-xs text-green-400">
              2Factor is one of the simplest Indian OTP providers. No DLT registration needed for basic OTP. Get your API key at 2factor.in.
            </div>
          </div>
        )}

        {/* Kaleyra */}
        {smsProvider === "kaleyra" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField label="API Key" value={smsApiKey} onChange={setSmsApiKey} placeholder="Kaleyra API key" />
            <Field label="Account SID" value={smsSid} onChange={setSmsSid} placeholder="KA.xxxxxxxxxxxxxxxx" hint="Found in your Kaleyra dashboard" />
            <Field label="Sender ID (DLT)" value={smsSenderId} onChange={setSmsSenderId} placeholder="EDUAPP" hint="DLT-registered sender ID" />
            <Field label="DLT Template ID" value={smsTemplateId} onChange={setSmsTemplateId} placeholder="Template ID" hint="DLT-approved OTP template" />
            <div className="sm:col-span-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-400">
              Kaleyra requires DLT registration for sending SMS in India. Register at trai.gov.in and add your template at kaleyra.io.
            </div>
          </div>
        )}

        {/* Textlocal */}
        {smsProvider === "textlocal" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField label="API Key" value={smsApiKey} onChange={setSmsApiKey} placeholder="Textlocal API key" />
            <Field label="Sender Name" value={smsSenderId} onChange={setSmsSenderId} placeholder="EDUAPP" hint="6-character sender name (must be registered)" />
            <div className="sm:col-span-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-400">
              Textlocal requires DLT-registered sender name for India. Get your API key from textlocal.in → Settings → API.
            </div>
          </div>
        )}

        {/* Twilio */}
        {smsProvider === "twilio" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Account SID" value={smsSid} onChange={setSmsSid} placeholder="ACxxxxxxxxxxxxxxxxxxxx" hint="Found in your Twilio console dashboard" />
            <PasswordField label="Auth Token" value={smsApiKey} onChange={setSmsApiKey} placeholder="Your Twilio auth token" />
            <div className="sm:col-span-2">
              <Field label="From Phone Number" value={smsSenderId} onChange={setSmsSenderId} placeholder="+1234567890" hint="Your Twilio phone number in E.164 format" />
            </div>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "2FA Enabled", value: "94%", icon: Lock, color: "bg-green-500/10 text-green-400" },
          { label: "Blocked IPs", value: "2", icon: Globe, color: "bg-red-500/10 text-red-400" },
          { label: "API Calls / Day", value: "284K", icon: Activity, color: "bg-primary/10 text-primary" },
          { label: "Security Alerts", value: "3", icon: AlertTriangle, color: "bg-yellow-500/10 text-yellow-400" },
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Security Settings */}
        <div className="space-y-4">
          <div className="bg-card border border-card-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2"><Shield className="w-4 h-4" /> Security Settings</h2>
            <div className="space-y-4">
              {[
                { label: "Two-Factor Auth (2FA)", desc: "Require OTP for admin logins", value: twoFA, onChange: setTwoFA },
                { label: "IP Whitelist Mode", desc: "Only allow pre-approved IPs", value: ipWhitelist, onChange: setIpWhitelist },
                { label: "Auto-block on Fail", desc: "Block IPs after 5 failed attempts", value: autoBlock, onChange: setAutoBlock },
              ].map(({ label, desc, value, onChange }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                  </div>
                  <Toggle value={value} onChange={onChange} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Rate Limit Settings</h2>
            <div className="space-y-3">
              {[
                { label: "API requests/min", value: "1000" },
                { label: "Login attempts", value: "5" },
                { label: "Password reset/hr", value: "3" },
              ].map(({ label, value }) => (
                <div key={label}>
                  <label className="text-xs text-muted-foreground block mb-1">{label}</label>
                  <input defaultValue={value} type="number" className="w-full bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
              ))}
              <button className="w-full py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors mt-2">Apply Limits</button>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-3">API Secret Key</h2>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-muted/20 border border-card-border rounded-lg px-3 py-2 text-xs text-foreground font-mono truncate">
                {showKey ? "sk_live_abc123xyz789qwerty456" : "sk_live_••••••••••••••••••••"}
              </code>
              <button onClick={() => setShowKey(!showKey)} className="p-2 rounded-lg border border-card-border text-muted-foreground hover:text-foreground transition-colors">
                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button className="mt-2 text-xs text-primary hover:text-primary/80 transition-colors">Regenerate key</button>
          </div>
        </div>

        {/* Log / IP / Rate Tabs */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="flex border-b border-card-border">
            {(["logs", "ip", "rate"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-3 text-sm font-medium transition-colors ${tab === t ? "text-foreground border-b-2 border-primary -mb-px" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t === "logs" ? "Activity Logs" : t === "ip" ? "IP Control" : "Rate Monitor"}
              </button>
            ))}
          </div>

          {tab === "logs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-card-border">
                    {["User", "Action", "IP Address", "Location", "Time", "Status"].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ACTIVITY_LOG.map(log => {
                    const Icon = STATUS_ICONS[log.status];
                    return (
                      <tr key={log.id} className="border-b border-card-border/50 hover:bg-muted/20">
                        <td className="px-4 py-3 text-xs text-foreground font-medium">{log.user}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{log.action}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.ip}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{log.location}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{log.time}</td>
                        <td className="px-4 py-3">
                          <div className={`flex items-center gap-1 ${STATUS_STYLES[log.status]}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === "ip" && (
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">Blocked IPs</p>
                <button className="flex items-center gap-1.5 px-3 py-1.5 border border-card-border rounded-lg text-xs text-muted-foreground hover:text-foreground transition-colors">
                  <Plus className="w-3.5 h-3.5" /> Block IP
                </button>
              </div>
              <div className="space-y-3">
                {BLOCKED_IPS.map(ip => (
                  <div key={ip.ip} className="flex items-center justify-between p-4 border border-red-500/20 bg-red-500/5 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                        <Globe className="w-4 h-4 text-red-400" />
                      </div>
                      <div>
                        <p className="font-mono text-sm font-semibold text-foreground">{ip.ip}</p>
                        <p className="text-xs text-muted-foreground">{ip.reason} · {ip.attempts} attempts</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{ip.blocked}</span>
                      <button className="p-1.5 rounded-lg bg-muted/30 text-muted-foreground hover:text-red-400 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "rate" && (
            <div className="p-5">
              <p className="text-sm font-medium text-foreground mb-4">API Request Volume (Today)</p>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={RATE_LIMIT_DATA}>
                  <defs>
                    <linearGradient id="gRate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                  <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} formatter={(v: number) => [`${v.toLocaleString()} req`, "Requests"]} />
                  <Area type="monotone" dataKey="requests" stroke="hsl(var(--primary))" fill="url(#gRate)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
              <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-yellow-400">Peak traffic at 20:00 exceeded 80% of rate limit. Consider increasing limits during this window.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
