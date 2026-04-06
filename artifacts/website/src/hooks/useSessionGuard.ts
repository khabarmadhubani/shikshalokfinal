import { useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";

const STUDENT_SESSION_KEY = "edu_student_user";
const POLL_INTERVAL_MS = 10_000;

export function useSessionGuard() {
  const [, setLocation] = useLocation();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const check = useCallback(async () => {
    const raw = localStorage.getItem(STUDENT_SESSION_KEY);
    if (!raw) return;
    let stored: { id?: string; sessionToken?: string; role?: string } | null = null;
    try { stored = JSON.parse(raw); } catch { return; }
    if (!stored?.id || !stored?.sessionToken) return;
    if (stored.role && stored.role !== "student") return;

    try {
      const res = await fetch(
        `/api/auth/validate-session?userId=${encodeURIComponent(stored.id)}&token=${encodeURIComponent(stored.sessionToken)}`
      );
      if (!res.ok) return;
      const data = await res.json() as { valid: boolean };
      if (!data.valid) {
        localStorage.removeItem(STUDENT_SESSION_KEY);
        setLocation("/auth?reason=session_expired");
      }
    } catch {
    }
  }, [setLocation]);

  useEffect(() => {
    const timer = setTimeout(check, 2_000);

    timerRef.current = setInterval(check, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearTimeout(timer);
      if (timerRef.current) clearInterval(timerRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [check]);
}
