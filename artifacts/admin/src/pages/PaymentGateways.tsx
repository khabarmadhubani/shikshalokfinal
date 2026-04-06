import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import type { UpdateSettingsBody } from "@workspace/api-client-react";
import { Save, CheckCircle, CreditCard, Eye, EyeOff } from "lucide-react";

interface PaymentGateway {
  id: string;
  name: string;
  enabled: boolean;
  displayName: string;
  keyId: string;
  keySecret: string;
}

const DEFAULT_PAYMENT_GATEWAYS: PaymentGateway[] = [
  { id: "razorpay", name: "Razorpay", enabled: false, displayName: "Pay with Razorpay", keyId: "", keySecret: "" },
  { id: "phonepay", name: "PhonePe", enabled: false, displayName: "Pay with PhonePe", keyId: "", keySecret: "" },
  { id: "paytm", name: "Paytm", enabled: false, displayName: "Pay with Paytm", keyId: "", keySecret: "" },
  { id: "stripe", name: "Stripe", enabled: false, displayName: "Pay with Stripe", keyId: "", keySecret: "" },
];

interface GatewayMeta {
  icon: string;
  color: string;
  description: string;
  keyIdLabel: string;
  keyIdPlaceholder: string;
  keySecretLabel: string;
  keySecretPlaceholder: string;
  docsUrl: string;
}

const GATEWAY_META: Record<string, GatewayMeta> = {
  razorpay: {
    icon: "💳",
    color: "#528FF0",
    description: "India's most popular payment gateway. Supports UPI, cards, netbanking and wallets.",
    keyIdLabel: "Key ID",
    keyIdPlaceholder: "rzp_live_xxxxxxxxxxxx",
    keySecretLabel: "Key Secret",
    keySecretPlaceholder: "Your Razorpay secret key",
    docsUrl: "https://razorpay.com/docs/payments/dashboard/account-settings/api-keys",
  },
  phonepay: {
    icon: "📱",
    color: "#5F259F",
    description: "PhonePe payment gateway — UPI-first, widely used across India.",
    keyIdLabel: "Merchant ID",
    keyIdPlaceholder: "MERCHANTUAT or PGTESTPAYUAT",
    keySecretLabel: "Salt Key",
    keySecretPlaceholder: "Your PhonePe salt key",
    docsUrl: "https://developer.phonepe.com/v1/docs/getting-started-uat",
  },
  paytm: {
    icon: "🔵",
    color: "#00BAF2",
    description: "Paytm payment gateway — supports wallet, UPI, cards and EMI.",
    keyIdLabel: "Merchant ID (MID)",
    keyIdPlaceholder: "Your Paytm MID",
    keySecretLabel: "Merchant Key",
    keySecretPlaceholder: "Your Paytm merchant key",
    docsUrl: "https://developer.paytm.com/docs",
  },
  stripe: {
    icon: "⚡",
    color: "#635BFF",
    description: "International payment gateway — best for global audiences and card payments.",
    keyIdLabel: "Publishable Key",
    keyIdPlaceholder: "pk_live_xxxxxxxxxxxxxxxxxxxx",
    keySecretLabel: "Secret Key",
    keySecretPlaceholder: "sk_live_xxxxxxxxxxxxxxxxxxxx",
    docsUrl: "https://dashboard.stripe.com/apikeys",
  },
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${checked ? "bg-primary" : "bg-muted"}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`}
      />
    </button>
  );
}

function MaskedInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        className="w-full bg-background border border-input rounded-lg px-3 py-2.5 pr-10 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition font-mono"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
      />
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export default function PaymentGateways() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();

  const [gateways, setGateways] = useState<PaymentGateway[]>(DEFAULT_PAYMENT_GATEWAYS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!settings) return;
    try {
      const parsed = JSON.parse((settings as unknown as Record<string, unknown>).paymentGateways as string || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) {
        setGateways(DEFAULT_PAYMENT_GATEWAYS.map(def => {
          const saved = (parsed as PaymentGateway[]).find(g => g.id === def.id);
          return saved ? { ...def, ...saved } : def;
        }));
      }
    } catch {
      /* keep defaults */
    }
  }, [settings]);

  const updateGateway = (id: string, patch: Partial<PaymentGateway>) => {
    setGateways(prev => prev.map(g => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: Partial<UpdateSettingsBody> = {
        paymentGateways: JSON.stringify(gateways),
      };
      await updateSettings.mutateAsync({ data: body as UpdateSettingsBody });
      qc.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const activeCount = gateways.filter(g => g.enabled).length;
  const configuredCount = gateways.filter(g => (g.keyId ?? "").trim() !== "").length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Loading payment settings...
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-primary" />
            Payment Gateways
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Add your API keys for each gateway. Keys are stored securely and used to process payments in the app.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition disabled:opacity-60"
        >
          {saved ? (
            <>
              <CheckCircle className="w-4 h-4" />
              Saved
            </>
          ) : saving ? (
            <>
              <Save className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
        <span className="text-2xl">💰</span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">
            {activeCount === 0 ? "No gateway active" : `${activeCount} gateway${activeCount > 1 ? "s" : ""} active`}
          </p>
          <p className="text-xs text-muted-foreground">
            {configuredCount} of {gateways.length} configured with API keys
          </p>
        </div>
        <div className="flex gap-1.5">
          {gateways.map(g => (
            <span
              key={g.id}
              title={g.name}
              className={`text-lg transition-opacity ${g.enabled ? "opacity-100" : "opacity-25"}`}
            >
              {GATEWAY_META[g.id]?.icon ?? "💳"}
            </span>
          ))}
        </div>
      </div>

      {/* Gateways */}
      <div className="space-y-4">
        {gateways.map(gw => {
          const meta = GATEWAY_META[gw.id];
          const isConfigured = (gw.keyId ?? "").trim() !== "";
          return (
            <div
              key={gw.id}
              className={`rounded-xl border p-5 transition-all ${gw.enabled ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}
            >
              {/* Header row */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                    style={{ backgroundColor: (meta?.color ?? "#333") + "22" }}
                  >
                    {meta?.icon ?? "💳"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-foreground">{gw.name}</p>
                      {isConfigured && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400">
                          Configured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{meta?.description ?? ""}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${gw.enabled ? "bg-green-500/15 text-green-400" : "bg-muted text-muted-foreground"}`}>
                    {gw.enabled ? "Active" : "Disabled"}
                  </span>
                  <Toggle checked={gw.enabled} onChange={v => updateGateway(gw.id, { enabled: v })} />
                </div>
              </div>

              {/* API Key fields */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Key ID (public) */}
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {meta?.keyIdLabel ?? "API Key"}
                    </label>
                    <input
                      className="mt-1.5 w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition font-mono"
                      value={gw.keyId}
                      onChange={e => updateGateway(gw.id, { keyId: e.target.value })}
                      placeholder={meta?.keyIdPlaceholder ?? ""}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>

                  {/* Key Secret (masked) */}
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {meta?.keySecretLabel ?? "Secret Key"}
                    </label>
                    <div className="mt-1.5">
                      <MaskedInput
                        value={gw.keySecret}
                        onChange={v => updateGateway(gw.id, { keySecret: v })}
                        placeholder={meta?.keySecretPlaceholder ?? ""}
                      />
                    </div>
                  </div>
                </div>

                {/* Display name + docs link */}
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Button Label
                    </label>
                    <input
                      className="mt-1.5 w-full bg-background border border-input rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition"
                      value={gw.displayName}
                      onChange={e => updateGateway(gw.id, { displayName: e.target.value })}
                      placeholder={`Pay with ${gw.name}`}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Text shown on the payment button in the app</p>
                  </div>
                  {meta?.docsUrl && (
                    <div className="mt-5 flex-shrink-0">
                      <a
                        href={meta.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline px-3 py-2.5 rounded-lg border border-primary/30 hover:bg-primary/5 transition"
                      >
                        Get API Keys
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Setup Guide */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 space-y-4">
        <p className="text-sm font-bold text-foreground">Quick Setup Guide</p>

        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0 mt-0.5">1</div>
            <div>
              <p className="text-sm font-semibold text-foreground">Create a Razorpay account</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Sign up at{" "}
                <a href="https://dashboard.razorpay.com/signup" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                  dashboard.razorpay.com
                </a>{" "}
                — it's free and works in test mode without business verification.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0 mt-0.5">2</div>
            <div>
              <p className="text-sm font-semibold text-foreground">Get your API keys</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Go to{" "}
                <a href="https://dashboard.razorpay.com/app/keys" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                  Settings → API Keys
                </a>{" "}
                → Generate Test Key. You'll get a Key ID (starts with <code className="bg-muted px-1 rounded text-[10px]">rzp_test_</code>) and Key Secret.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0 mt-0.5">3</div>
            <div>
              <p className="text-sm font-semibold text-foreground">Enter keys above and enable Razorpay</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Paste your Key ID and Key Secret in the Razorpay fields above, toggle it Active, then click Save Changes.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0 mt-0.5">4</div>
            <div>
              <p className="text-sm font-semibold text-foreground">Test with Razorpay's test cards</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                In test mode use card <code className="bg-muted px-1 rounded text-[10px]">4111 1111 1111 1111</code>, any future expiry, and CVV <code className="bg-muted px-1 rounded text-[10px]">123</code>. For UPI use <code className="bg-muted px-1 rounded text-[10px]">success@razorpay</code>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground space-y-1.5">
        <p className="font-semibold text-foreground">Security note</p>
        <p>Secret keys are stored in your database and never exposed to end users. Always use live keys for production and test keys during development.</p>
        <p>The public Key ID is used in the app to initiate payment. The Secret Key is used server-side to verify and capture payments.</p>
      </div>
    </div>
  );
}
