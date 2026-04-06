import { useEffect, useRef } from "react";
import { usePathname } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useApp } from "@/context/AppContext";
import { API_BASE } from "@/lib/api";

const SESSION_KEY = "edu_analytics_sid";

async function getSessionId(): Promise<string> {
  try {
    let id = await AsyncStorage.getItem(SESSION_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      await AsyncStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2);
  }
}

export function useAnalytics() {
  const pathname = usePathname();
  const { user } = useApp();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    getSessionId().then((id) => { sessionIdRef.current = id; });
  }, []);

  useEffect(() => {
    const send = async () => {
      const sessionId = sessionIdRef.current ?? await getSessionId();
      fetch(`${API_BASE}/api/analytics/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userId: user?.id ? String(user.id) : null,
          userName: user?.name ?? null,
          platform: "mobile",
          page: pathname || "/",
        }),
      }).catch(() => {});
    };

    send();

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(send, 30_000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [pathname, user?.id]);
}
