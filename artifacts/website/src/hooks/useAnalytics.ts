import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { getStudentUser } from "@/lib/session";

const SESSION_KEY = "edu_analytics_sid";

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2);
  }
}

export function useAnalytics() {
  const [location] = useLocation();
  const studentUser = getStudentUser();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const sessionId = getSessionId();

    const send = () => {
      fetch("/api/analytics/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userId: studentUser?.id ? String(studentUser.id) : null,
          userName: studentUser?.name ?? null,
          platform: "web",
          page: location || "/",
        }),
      }).catch(() => {});
    };

    send();

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(send, 30_000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [location, studentUser?.id]);
}
