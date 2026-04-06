import React, { createContext, useContext, useState, useCallback } from "react";

export interface EducatorUser {
  id: string;
  educatorId: string | null;
  name: string;
  lastName: string;
  email: string;
  mobile: string;
  role: string;
  qualification?: string;
  subject?: string;
  bio?: string;
  experience?: string;
  avatar?: string;
  xp: number;
  level: number;
  streakDays: number;
}

interface AuthContextValue {
  user: EducatorUser | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateUser: (updates: Partial<EducatorUser>) => void;
}

const STORAGE_KEY = "edu_educator_user";

const AuthContext = createContext<AuthContextValue | null>(null);

function loadUser(): EducatorUser | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const u: EducatorUser = JSON.parse(raw);
      localStorage.setItem("edu_live_broadcaster", JSON.stringify({ role: "educator", id: u.id, name: u.name, lastName: u.lastName ?? "" }));
      return u;
    }
    return null;
  } catch {
    return null;
  }
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const DOMAIN = typeof window !== "undefined" ? window.location.origin : "";
const API_BASE = `${DOMAIN}`;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<EducatorUser | null>(loadUser);

  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error ?? "Login failed" };
      }
      if (data.role !== "educator" && data.role !== "teacher") {
        return { success: false, error: "This portal is only for educators. Please use the student mobile app." };
      }
      const edu: EducatorUser = {
        id: data.id,
        educatorId: data.educatorId ?? null,
        name: data.name,
        lastName: data.lastName ?? "",
        email: data.email,
        mobile: data.mobile ?? "",
        role: data.role,
        qualification: data.qualification,
        subject: data.subject,
        bio: data.bio,
        experience: data.experience,
        avatar: data.avatar,
        xp: data.xp ?? 0,
        level: data.level ?? 1,
        streakDays: data.streakDays ?? 0,
      };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(edu));
      localStorage.setItem("edu_live_broadcaster", JSON.stringify({ role: "educator", id: edu.id, name: edu.name, lastName: edu.lastName ?? "" }));
      setUser(edu);
      return { success: true };
    } catch {
      return { success: false, error: "Network error. Please check your connection." };
    }
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("edu_live_broadcaster");
    setUser(null);
  }, []);

  const updateUser = useCallback((updates: Partial<EducatorUser>) => {
    setUser(prev => {
      if (!prev) return null;
      const next = { ...prev, ...updates };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { API_BASE };
