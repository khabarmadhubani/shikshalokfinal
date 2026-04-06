import React, { createContext, useContext, useState, useCallback } from "react";

export type AdminRole = "super_admin" | "sub_admin" | "moderator";

interface AdminUser {
  email: string;
  name: string;
  role: AdminRole;
}

export const ROLE_ALLOWED_ROUTES: Record<AdminRole, string[]> = {
  super_admin: ["/", "/users", "/educators", "/courses", "/reels", "/tests", "/qbank", "/live-sessions", "/recordings", "/finance", "/tenants", "/analytics", "/live-users", "/ai-control", "/security", "/automation", "/notifications", "/settings", "/app-customizer", "/website-customizer", "/payment-gateways", "/payouts", "/payout-requests", "/certificates", "/feedback", "/doubts"],
  sub_admin:   ["/", "/users", "/educators", "/courses", "/reels", "/tests", "/qbank", "/live-sessions", "/recordings", "/analytics", "/live-users", "/notifications", "/settings", "/app-customizer", "/website-customizer", "/payment-gateways", "/payout-requests", "/certificates", "/feedback", "/doubts"],
  moderator:   ["/", "/courses", "/reels", "/tests", "/qbank", "/live-sessions", "/recordings", "/notifications", "/feedback", "/doubts"],
};

export const ROLE_CAN_MANAGE: Record<AdminRole, boolean> = {
  super_admin: true,
  sub_admin:   true,
  moderator:   false,
};

interface AuthContextValue {
  user: AdminUser | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const CREDENTIALS: Record<string, { password: string; user: AdminUser }> = {
  "admin@shikshaalok.com": {
    password: "Admin@1234",
    user: { email: "admin@shikshaalok.com", name: "Super Admin", role: "super_admin" },
  },
  "subadmin@shikshaalok.com": {
    password: "Sub@1234",
    user: { email: "subadmin@shikshaalok.com", name: "Sub Admin", role: "sub_admin" },
  },
  "mod@shikshaalok.com": {
    password: "Mod@1234",
    user: { email: "mod@shikshaalok.com", name: "Moderator", role: "moderator" },
  },
};

const STORAGE_KEY = "edu_admin_user";

const AuthContext = createContext<AuthContextValue | null>(null);

function loadUser(): AdminUser | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const u: AdminUser = JSON.parse(raw);
      localStorage.setItem("edu_live_broadcaster", JSON.stringify({ role: "admin", id: u.email, name: u.name, lastName: "" }));
      return u;
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(loadUser);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    await new Promise(r => setTimeout(r, 600));
    const entry = CREDENTIALS[email.toLowerCase().trim()];
    if (entry && entry.password === password) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entry.user));
      localStorage.setItem("edu_live_broadcaster", JSON.stringify({ role: "admin", id: entry.user.email, name: entry.user.name, lastName: "" }));
      setUser(entry.user);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("edu_live_broadcaster");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
