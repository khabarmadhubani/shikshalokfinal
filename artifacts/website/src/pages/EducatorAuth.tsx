import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParsedSettings } from "@/hooks/use-settings";
import { useState } from "react";
import {
  BookOpen, Eye, EyeOff, Loader2, CheckCircle, GraduationCap, Users, Star,
} from "lucide-react";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-bold tracking-[1.2px] uppercase text-muted-foreground mb-3 mt-5 first:mt-0">
      {children}
    </p>
  );
}

function Field({
  id, label, type = "text", placeholder, value, onChange, required, autoComplete, rightEl,
}: {
  id: string; label: string; type?: string; placeholder?: string;
  value: string; onChange: (v: string) => void; required?: boolean;
  autoComplete?: string; rightEl?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          required={required}
          autoComplete={autoComplete}
          className={rightEl ? "pr-10" : undefined}
        />
        {rightEl && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightEl}</div>
        )}
      </div>
    </div>
  );
}

const EDUCATOR_STORAGE_KEY = "edu_educator_user";

export default function EducatorAuth() {
  const { settings } = useParsedSettings();
  const platformName = settings?.platformName || "ShikshaLok";

  /* ── Login state ── */
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  /* ── Register state ── */
  const [regName, setRegName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regMobile, setRegMobile] = useState("");
  const [regQualification, setRegQualification] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);
  const [regAddress, setRegAddress] = useState("");
  const [regCity, setRegCity] = useState("");
  const [regState, setRegState] = useState("");
  const [regPincode, setRegPincode] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState(false);

  function goToPanel() {
    window.location.href = "/educator-panel/";
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error ?? "Login failed. Please check your credentials.");
        return;
      }
      if (data.role !== "educator" && data.role !== "teacher") {
        setLoginError("This portal is for educators. Students should use Student Login.");
        return;
      }
      sessionStorage.setItem(EDUCATOR_STORAGE_KEY, JSON.stringify({
        id: String(data.id),
        educatorId: String(data.id),
        name: data.name,
        lastName: data.lastName ?? "",
        email: data.email,
        mobile: data.mobile ?? "",
        role: data.role,
        qualification: data.qualification ?? "",
        subject: data.subject ?? "",
        bio: data.bio ?? "",
        experience: data.experience ?? "",
        avatar: data.avatar ?? "",
        xp: data.xp ?? 0,
        level: data.level ?? 1,
        streakDays: data.streakDays ?? 0,
      }));
      goToPanel();
    } catch {
      setLoginError("Network error. Please check your connection.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegError("");

    if (!regName.trim() || !regLastName.trim()) {
      setRegError("Please enter your first and last name."); return;
    }
    if (!regEmail.trim()) { setRegError("Please enter your email address."); return; }
    if (!regMobile.trim()) { setRegError("Please enter your mobile number."); return; }
    if (!regQualification.trim()) { setRegError("Please enter your qualification."); return; }
    if (!regPassword) { setRegError("Please create a password."); return; }
    if (regPassword !== regConfirmPassword) {
      setRegError("Passwords do not match. Please re-enter."); return;
    }
    if (regPassword.length < 6) { setRegError("Password must be at least 6 characters."); return; }

    setRegLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName.trim(),
          lastName: regLastName.trim(),
          email: regEmail.trim(),
          mobile: regMobile.trim(),
          password: regPassword,
          role: "educator",
          qualification: regQualification.trim(),
          address: regAddress.trim() || undefined,
          city: regCity.trim() || undefined,
          state: regState.trim() || undefined,
          pincode: regPincode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error ?? "Registration failed. Please try again."); return;
      }
      sessionStorage.setItem(EDUCATOR_STORAGE_KEY, JSON.stringify({
        id: String(data.id),
        educatorId: String(data.id),
        name: data.name,
        lastName: data.lastName ?? "",
        email: data.email,
        mobile: data.mobile ?? "",
        role: data.role,
        qualification: data.qualification ?? regQualification.trim(),
        subject: "",
        bio: "",
        experience: "",
        avatar: "",
        xp: data.xp ?? 0,
        level: data.level ?? 1,
        streakDays: data.streakDays ?? 0,
      }));
      setRegSuccess(true);
      setTimeout(goToPanel, 1500);
    } catch {
      setRegError("Network error. Please check your connection.");
    } finally {
      setRegLoading(false);
    }
  }

  const eyeBtn = (show: boolean, toggle: () => void) => (
    <button
      type="button"
      onClick={toggle}
      className="text-muted-foreground hover:text-foreground transition-colors"
    >
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <Layout>
      <div className="min-h-[calc(100vh-4rem)] bg-muted/20">

        {/* Hero Banner */}
        <div className="bg-gradient-to-br from-violet-600 to-indigo-700 text-white py-12 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-white/15 backdrop-blur mb-4">
              <BookOpen className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold mb-3">
              Teach on {platformName}
            </h1>
            <p className="text-white/80 text-lg max-w-xl mx-auto">
              Share your knowledge with thousands of students. Register once — teach from web or mobile.
            </p>

            {/* Perks */}
            <div className="grid grid-cols-3 gap-4 mt-8 max-w-lg mx-auto">
              {[
                { icon: <Users className="h-5 w-5" />, label: "Reach Students" },
                { icon: <Star className="h-5 w-5" />, label: "Earn Revenue" },
                { icon: <GraduationCap className="h-5 w-5" />, label: "Build Profile" },
              ].map(p => (
                <div key={p.label} className="flex flex-col items-center gap-1.5 bg-white/10 rounded-xl py-3 px-2">
                  {p.icon}
                  <span className="text-xs font-semibold">{p.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Auth Card */}
        <div className="flex justify-center px-4 py-10">
          <div className="w-full max-w-lg">
            <Tabs defaultValue="register" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="register">Register as Educator</TabsTrigger>
                <TabsTrigger value="login">Sign In</TabsTrigger>
              </TabsList>

              {/* ── REGISTER ── */}
              <TabsContent value="register">
                <div className="bg-card border border-border/50 rounded-2xl shadow-xl p-6">
                  <h2 className="text-xl font-bold text-foreground mb-1">Create Educator Account</h2>
                  <p className="text-sm text-muted-foreground mb-5">
                    Register once — log in on web or mobile with the same credentials
                  </p>

                  {regSuccess ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-center">
                      <CheckCircle className="h-14 w-14 text-green-500" />
                      <p className="font-bold text-lg text-foreground">Account created!</p>
                      <p className="text-sm text-muted-foreground">Taking you to the Educator Panel...</p>
                    </div>
                  ) : (
                    <form onSubmit={handleRegister} className="space-y-0">
                      {regError && (
                        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg px-3 py-2 mb-4">
                          {regError}
                        </div>
                      )}

                      {/* Personal Details */}
                      <SectionLabel>Personal Details</SectionLabel>
                      <div className="grid grid-cols-2 gap-3">
                        <Field
                          id="reg-name" label="First Name *"
                          placeholder="Amit"
                          value={regName} onChange={setRegName} required
                        />
                        <Field
                          id="reg-lastname" label="Last Name *"
                          placeholder="Kumar"
                          value={regLastName} onChange={setRegLastName} required
                        />
                      </div>
                      <div className="mt-3">
                        <Field
                          id="reg-email" label="Email Address *"
                          type="email" placeholder="you@example.com"
                          value={regEmail} onChange={setRegEmail}
                          required autoComplete="email"
                        />
                      </div>
                      <div className="mt-3">
                        <Field
                          id="reg-mobile" label="Mobile Number *"
                          type="tel" placeholder="10-digit mobile number"
                          value={regMobile} onChange={setRegMobile} required
                        />
                      </div>
                      <div className="mt-3">
                        <Field
                          id="reg-qualification" label="Qualification *"
                          placeholder="e.g. M.Sc. Physics, B.Ed, PhD"
                          value={regQualification} onChange={setRegQualification} required
                        />
                      </div>

                      {/* Security */}
                      <SectionLabel>Security</SectionLabel>
                      <Field
                        id="reg-password" label="Password *"
                        type={showRegPw ? "text" : "password"}
                        placeholder="At least 6 characters"
                        value={regPassword} onChange={setRegPassword}
                        required autoComplete="new-password"
                        rightEl={eyeBtn(showRegPw, () => setShowRegPw(v => !v))}
                      />
                      <div className="mt-3">
                        <Field
                          id="reg-confirm" label="Confirm Password *"
                          type={showRegPw ? "text" : "password"}
                          placeholder="Re-enter password"
                          value={regConfirmPassword} onChange={setRegConfirmPassword} required
                        />
                      </div>

                      {/* Address (Optional) */}
                      <SectionLabel>Address (Optional)</SectionLabel>
                      <Field
                        id="reg-address" label="Street Address"
                        placeholder="House / Street"
                        value={regAddress} onChange={setRegAddress}
                      />
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <Field id="reg-city" label="City" placeholder="City" value={regCity} onChange={setRegCity} />
                        <Field id="reg-state" label="State" placeholder="State" value={regState} onChange={setRegState} />
                      </div>
                      <div className="mt-3">
                        <Field
                          id="reg-pincode" label="Pincode"
                          placeholder="6-digit pincode"
                          value={regPincode} onChange={setRegPincode}
                        />
                      </div>

                      <Button
                        type="submit"
                        className="w-full h-11 text-base font-semibold mt-6"
                        disabled={regLoading}
                      >
                        {regLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                        {regLoading ? "Creating Account..." : "Create Educator Account"}
                      </Button>

                      <p className="text-center text-xs text-muted-foreground mt-3">
                        Already have an account?{" "}
                        <button
                          type="button"
                          className="text-primary font-semibold hover:underline"
                          onClick={() => document.querySelector<HTMLButtonElement>('[data-value="login"]')?.click()}
                        >
                          Sign In
                        </button>
                      </p>
                    </form>
                  )}
                </div>
              </TabsContent>

              {/* ── LOGIN ── */}
              <TabsContent value="login">
                <div className="bg-card border border-border/50 rounded-2xl shadow-xl p-6">
                  <h2 className="text-xl font-bold text-foreground mb-1">Educator Sign In</h2>
                  <p className="text-sm text-muted-foreground mb-6">
                    Use the same email and password from the mobile app
                  </p>
                  <form onSubmit={handleLogin} className="space-y-4">
                    {loginError && (
                      <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg px-3 py-2">
                        {loginError}
                      </div>
                    )}
                    <Field
                      id="login-email" label="Email Address *"
                      type="email" placeholder="you@example.com"
                      value={loginEmail} onChange={setLoginEmail}
                      required autoComplete="email"
                    />
                    <Field
                      id="login-password" label="Password *"
                      type={showLoginPw ? "text" : "password"}
                      placeholder="Enter your password"
                      value={loginPassword} onChange={setLoginPassword}
                      required autoComplete="current-password"
                      rightEl={eyeBtn(showLoginPw, () => setShowLoginPw(v => !v))}
                    />
                    <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loginLoading}>
                      {loginLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                      {loginLoading ? "Signing in..." : "Sign In to Educator Panel"}
                    </Button>
                  </form>
                </div>

                {/* Cross-platform notice */}
                <div className="mt-4 flex items-start gap-3 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3">
                  <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <span className="font-semibold text-foreground">Same account on all devices.</span>{" "}
                    Registered on the mobile app? Use the same email and password here — your courses and student data are fully synced.
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </Layout>
  );
}
