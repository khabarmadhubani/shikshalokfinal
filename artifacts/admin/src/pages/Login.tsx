import { useState } from "react";
import { GraduationCap, Lock, Mail, Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    const ok = await login(email, password);
    setLoading(false);
    if (!ok) setError("Invalid credentials. Please check your email and password.");
  }

  function fillDemo(role: string) {
    if (role === "super") { setEmail("admin@shikshaalok.com"); setPassword("Admin@1234"); }
    if (role === "sub") { setEmail("subadmin@shikshaalok.com"); setPassword("Sub@1234"); }
    if (role === "mod") { setEmail("mod@shikshaalok.com"); setPassword("Mod@1234"); }
    setError("");
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background gradient blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-card border border-card-border rounded-2xl shadow-2xl p-8">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30 mb-4">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">ShikshaLok</h1>
            <p className="text-sm text-muted-foreground mt-1">Admin Panel — Sign In</p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl mb-5 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@shikshaalok.com"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-2.5 bg-muted/20 border border-card-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-muted-foreground">Password</label>
                <button type="button" className="text-xs text-primary hover:text-primary/80 transition-colors">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 bg-muted/20 border border-card-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
              ) : (
                "Sign In to Admin Panel"
              )}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 pt-5 border-t border-card-border">
            <p className="text-xs text-center text-muted-foreground mb-3">Quick-fill demo credentials</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { role: "super", label: "Super Admin", color: "text-primary" },
                { role: "sub", label: "Sub Admin", color: "text-violet-400" },
                { role: "mod", label: "Moderator", color: "text-green-400" },
              ].map(({ role, label, color }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => fillDemo(role)}
                  className="py-2 px-2 rounded-xl border border-card-border text-xs font-medium hover:bg-muted/20 transition-colors text-center"
                >
                  <span className={color}>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Credentials hint */}
        <div className="mt-4 p-4 bg-card/50 border border-card-border rounded-xl text-xs text-muted-foreground space-y-1.5">
          <p className="font-semibold text-foreground mb-2">Default Credentials</p>
          <div className="space-y-1 font-mono">
            <p><span className="text-primary">Super Admin:</span> admin@shikshaalok.com / Admin@1234</p>
            <p><span className="text-violet-400">Sub Admin:</span> subadmin@shikshaalok.com / Sub@1234</p>
            <p><span className="text-green-400">Moderator:</span> mod@shikshaalok.com / Mod@1234</p>
          </div>
        </div>
      </div>
    </div>
  );
}
