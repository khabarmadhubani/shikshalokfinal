import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParsedSettings } from "@/hooks/use-settings";
import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import {
  GraduationCap, Eye, EyeOff, Loader2, CheckCircle, ShieldCheck, RefreshCw,
} from "lucide-react";
import { type StudentUser, saveStudentUser } from "@/lib/session";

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

interface OtpStepProps {
  title: string;
  subtitle: string;
  identifier: string;
  otpType: "email" | "mobile";
  onVerified: () => void;
  onError: (msg: string) => void;
  userId: string;
  isLogin: boolean;
  pendingUser: StudentUser | null;
  onComplete: (user: StudentUser) => void;
}

function OtpStep({ title, subtitle, identifier, otpType, onVerified, onError, userId, isLogin, pendingUser, onComplete }: OtpStepProps) {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  const startCooldown = () => {
    setResendCooldown(30);
    const interval = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const sendOtp = async (silent = false) => {
    if (!silent) setResending(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, type: otpType }),
      });
      const data = await res.json() as Record<string, unknown>;
      if (data.devOtp) setDevOtp(String(data.devOtp));
      startCooldown();
    } catch {
      setError("Failed to send OTP. Please try again.");
    } finally {
      if (!silent) setResending(false);
    }
  };

  useEffect(() => {
    sendOtp(true);
  }, []);

  const handleChange = (i: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[i] = val.slice(-1);
    setOtp(next);
    if (val && i < 5) refs[i + 1].current?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) refs[i - 1].current?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(""));
      refs[5].current?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < 6) { setError("Please enter the complete 6-digit code."); return; }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, type: otpType, otp: code }),
      });
      const data = await res.json() as Record<string, unknown>;
      if (!res.ok) {
        setError(String(data.error ?? "Invalid OTP. Please try again."));
        return;
      }
      if (isLogin) {
        const completeRes = await fetch("/api/auth/complete-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        });
        const completeData = await completeRes.json() as Record<string, unknown>;
        if (!completeRes.ok) {
          setError(String(completeData.error ?? "Failed to complete login."));
          return;
        }
        const user: StudentUser = {
          id: String(completeData.id),
          name: String(completeData.name),
          lastName: String(completeData.lastName ?? ""),
          email: String(completeData.email),
          mobile: String(completeData.mobile ?? ""),
          role: String(completeData.role),
          xp: Number(completeData.xp ?? 0),
          level: Number(completeData.level ?? 1),
          streakDays: Number(completeData.streakDays ?? 0),
          sessionToken: completeData.sessionToken as string | undefined,
        };
        onComplete(user);
      } else {
        if (pendingUser) onComplete(pendingUser);
        else onVerified();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="text-center space-y-6">
      <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary/10 text-primary mb-2">
        <ShieldCheck className="h-7 w-7" />
      </div>
      <div>
        <h3 className="text-lg font-bold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        <p className="text-sm font-medium text-foreground mt-1">{identifier}</p>
      </div>

      {devOtp && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg px-3 py-2 text-left">
          <strong>Dev Mode OTP:</strong> <span className="font-mono font-bold text-base tracking-widest">{devOtp}</span>
          <span className="block mt-0.5 opacity-70">(SMTP/SMS not configured — code shown here for testing)</span>
        </div>
      )}

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="flex gap-2 justify-center" onPaste={handlePaste}>
        {otp.map((digit, i) => (
          <input
            key={i}
            ref={refs[i]}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            maxLength={1}
            inputMode="numeric"
            className="w-11 h-12 text-center text-xl font-bold border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          />
        ))}
      </div>

      <Button onClick={handleVerify} disabled={loading || otp.join("").length < 6} className="w-full h-11 text-base font-semibold">
        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
        {loading ? "Verifying..." : "Verify & Continue"}
      </Button>

      <button
        onClick={() => sendOtp()}
        disabled={resending || resendCooldown > 0}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 mx-auto disabled:opacity-50"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : resending ? "Sending..." : "Resend OTP"}
      </button>
    </div>
  );
}

export default function Auth() {
  const { settings } = useParsedSettings();
  const platformName = settings?.platformName || "ShikshaLok";
  const [, setLocation] = useLocation();

  const sessionExpired = typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("reason") === "session_expired";

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [regName, setRegName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regMobile, setRegMobile] = useState("");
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

  type OtpFlow = { userId: string; email: string; mobile: string; pendingUser: StudentUser | null; isLogin: boolean; requireEmail: boolean; requireMobile: boolean; step: "email" | "mobile" | "done" };
  const [otpFlow, setOtpFlow] = useState<OtpFlow | null>(null);

  useEffect(() => {
    if (otpFlow?.step !== "done") return;
    const timer = setTimeout(() => {
      const redirect = sessionStorage.getItem("auth_redirect");
      sessionStorage.removeItem("auth_redirect");
      setLocation(redirect || "/dashboard");
    }, 800);
    return () => clearTimeout(timer);
  }, [otpFlow?.step, setLocation]);

  function finishAuth(user: StudentUser, redirectRole: string) {
    saveStudentUser(user);
    const redirect = sessionStorage.getItem("auth_redirect");
    sessionStorage.removeItem("auth_redirect");
    setLocation(redirectRole === "educator" ? "/educator" : (redirect || "/dashboard"));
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
      const data = await res.json() as Record<string, unknown>;
      if (!res.ok) {
        setLoginError(String(data.error ?? "Login failed. Please check your credentials."));
        return;
      }

      const requireEmailOtp = Boolean(data.requireEmailOtp);
      const requireMobileOtp = Boolean(data.requireMobileOtp);
      const otpPending = Boolean(data.otpPending);

      if (otpPending && data.role === "student") {
        const pendingUser: StudentUser = {
          id: String(data.id),
          name: String(data.name),
          lastName: String(data.lastName ?? ""),
          email: String(data.email),
          mobile: String(data.mobile ?? ""),
          role: String(data.role),
          xp: Number(data.xp ?? 0),
          level: Number(data.level ?? 1),
          streakDays: Number(data.streakDays ?? 0),
        };
        setOtpFlow({
          userId: String(data.id),
          email: String(data.email),
          mobile: String(data.mobile ?? ""),
          pendingUser,
          isLogin: true,
          requireEmail: requireEmailOtp,
          requireMobile: requireMobileOtp,
          step: requireEmailOtp ? "email" : "mobile",
        });
        return;
      }

      const user: StudentUser = {
        id: String(data.id),
        name: String(data.name),
        lastName: String(data.lastName ?? ""),
        email: String(data.email),
        mobile: String(data.mobile ?? ""),
        role: String(data.role),
        xp: Number(data.xp ?? 0),
        level: Number(data.level ?? 1),
        streakDays: Number(data.streakDays ?? 0),
        sessionToken: data.sessionToken as string | undefined,
      };
      finishAuth(user, user.role);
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
      setRegError("Please enter your first and last name.");
      return;
    }
    if (!regEmail.trim()) { setRegError("Please enter your email address."); return; }
    if (!regMobile.trim()) { setRegError("Please enter your mobile number."); return; }
    if (!regPassword) { setRegError("Please create a password."); return; }
    if (regPassword !== regConfirmPassword) {
      setRegError("Passwords do not match. Please re-enter.");
      return;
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
          role: "student",
          address: regAddress.trim() || undefined,
          city: regCity.trim() || undefined,
          state: regState.trim() || undefined,
          pincode: regPincode.trim() || undefined,
        }),
      });
      const data = await res.json() as Record<string, unknown>;
      if (!res.ok) {
        setRegError(String(data.error ?? "Registration failed. Please try again."));
        return;
      }

      const requireEmailOtp = Boolean(data.requireEmailOtp);
      const requireMobileOtp = Boolean(data.requireMobileOtp);

      const user: StudentUser = {
        id: String(data.id),
        name: String(data.name),
        lastName: String(data.lastName ?? ""),
        email: String(data.email),
        mobile: String(data.mobile ?? ""),
        role: String(data.role),
        xp: Number(data.xp ?? 0),
        level: Number(data.level ?? 1),
        streakDays: Number(data.streakDays ?? 0),
        sessionToken: data.sessionToken as string | undefined,
      };

      if (requireEmailOtp || requireMobileOtp) {
        setOtpFlow({
          userId: String(data.id),
          email: String(data.email),
          mobile: String(data.mobile ?? ""),
          pendingUser: user,
          isLogin: false,
          requireEmail: requireEmailOtp,
          requireMobile: requireMobileOtp,
          step: requireEmailOtp ? "email" : "mobile",
        });
      } else {
        finishAuth(user, user.role);
        setRegSuccess(true);
      }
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

  function handleOtpEmailVerified() {
    if (!otpFlow) return;
    if (otpFlow.requireMobile && otpFlow.mobile) {
      setOtpFlow({ ...otpFlow, step: "mobile" });
    } else {
      setOtpFlow({ ...otpFlow, step: "done" });
    }
  }

  function handleOtpComplete(user: StudentUser) {
    finishAuth(user, user.role);
  }

  if (otpFlow) {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 py-12 bg-muted/20">
          <div className="w-full max-w-md">
            <div className="bg-card border border-border/50 rounded-2xl shadow-xl p-8">
              {otpFlow.step === "email" && (
                <OtpStep
                  title="Verify Your Email"
                  subtitle="We sent a 6-digit code to your email address"
                  identifier={otpFlow.email}
                  otpType="email"
                  onVerified={handleOtpEmailVerified}
                  onError={msg => setLoginError(msg)}
                  userId={otpFlow.userId}
                  isLogin={otpFlow.isLogin && !otpFlow.requireMobile}
                  pendingUser={otpFlow.requireMobile ? null : otpFlow.pendingUser}
                  onComplete={handleOtpComplete}
                />
              )}
              {otpFlow.step === "mobile" && (
                <OtpStep
                  title="Verify Your Mobile"
                  subtitle="We sent a 6-digit code to your mobile number"
                  identifier={otpFlow.mobile}
                  otpType="mobile"
                  onVerified={() => setOtpFlow({ ...otpFlow, step: "done" })}
                  onError={msg => setLoginError(msg)}
                  userId={otpFlow.userId}
                  isLogin={otpFlow.isLogin}
                  pendingUser={otpFlow.pendingUser}
                  onComplete={handleOtpComplete}
                />
              )}
              {otpFlow.step === "done" && (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <CheckCircle className="h-14 w-14 text-green-500" />
                  <p className="font-bold text-lg text-foreground">Verified!</p>
                  <p className="text-sm text-muted-foreground">Redirecting...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 py-12 bg-muted/20">
        <div className="w-full max-w-lg">

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary text-primary-foreground mb-4 shadow-lg shadow-primary/20">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">Welcome to {platformName}</h1>
            <p className="text-muted-foreground mt-2">
              One account — works on web and mobile. Courses you buy appear on all devices.
            </p>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Create Account</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <div className="bg-card border border-border/50 rounded-2xl shadow-xl p-6">
                <h2 className="text-xl font-bold text-foreground mb-1">Sign In</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Use the same email and password from the mobile app
                </p>
                {sessionExpired && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-3 py-2 mb-4">
                    You were signed in on another device. Please sign in again.
                  </div>
                )}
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
                    {loginLoading ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="register">
              <div className="bg-card border border-border/50 rounded-2xl shadow-xl p-6">
                <h2 className="text-xl font-bold text-foreground mb-1">Create Account</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Register once — log in on web or mobile with the same credentials
                </p>

                {regSuccess ? (
                  <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <CheckCircle className="h-14 w-14 text-green-500" />
                    <p className="font-bold text-lg text-foreground">Account created!</p>
                    <p className="text-sm text-muted-foreground">Redirecting to your dashboard...</p>
                  </div>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-0">
                    {regError && (
                      <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg px-3 py-2 mb-4">
                        {regError}
                      </div>
                    )}

                    <SectionLabel>Personal Details</SectionLabel>
                    <div className="grid grid-cols-2 gap-3">
                      <Field
                        id="reg-name" label="First Name *"
                        placeholder="Rahul"
                        value={regName} onChange={setRegName} required
                      />
                      <Field
                        id="reg-lastname" label="Last Name *"
                        placeholder="Sharma"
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
                        type="text" placeholder="6-digit pincode"
                        value={regPincode} onChange={setRegPincode}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-11 text-base font-semibold mt-6"
                      disabled={regLoading}
                    >
                      {regLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                      {regLoading ? "Creating Account..." : "Create Account"}
                    </Button>
                  </form>
                )}
              </div>
            </TabsContent>
          </Tabs>

          <div className="mt-5 flex items-start gap-3 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3">
            <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground">One account, all devices.</span>{" "}
              Sign up once and log in with the same email and password on the website or mobile app.
              Courses you purchase are instantly available on both.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
