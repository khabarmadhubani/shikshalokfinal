import { useEffect, useRef, useState } from "react";
import {
  Monitor, Smartphone, Globe2, Users, Activity, Wifi, WifiOff,
  RefreshCw, Circle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Session {
  sessionId: string;
  userId: string | null;
  userName: string | null;
  platform: "web" | "mobile";
  page: string;
  ip: string;
  userAgent: string;
  lastSeen: number;
  firstSeen: number;
}

interface LiveSnapshot {
  totalOnline: number;
  webCount: number;
  mobileCount: number;
  pages: { page: string; count: number }[];
  sessions: Session[];
  updatedAt: number;
}

function timeSince(ms: number) {
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

function sessionDuration(first: number, last: number) {
  const s = Math.floor((last - first) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

function parseDevice(ua: string): string {
  if (!ua) return "Unknown";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  if (/Mac/.test(ua)) return "Mac";
  if (/Linux/.test(ua)) return "Linux";
  return "Unknown";
}

function parseBrowser(ua: string): string {
  if (!ua) return "";
  if (/Expo/.test(ua)) return "Expo";
  if (/Chrome/.test(ua) && !/Chromium|Edg/.test(ua)) return "Chrome";
  if (/Firefox/.test(ua)) return "Firefox";
  if (/Safari/.test(ua) && !/Chrome/.test(ua)) return "Safari";
  if (/Edg/.test(ua)) return "Edge";
  return "Browser";
}

const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/courses": "Courses",
  "/auth": "Login / Sign Up",
  "/dashboard": "Dashboard",
  "/qbank": "QBank",
  "/profile": "Profile",
};

function friendlyPage(p: string) {
  return PAGE_LABELS[p] ?? p;
}

export default function LiveUsers() {
  const [data, setData] = useState<LiveSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const [filter, setFilter] = useState<"all" | "web" | "mobile">("all");
  const [search, setSearch] = useState("");
  const esRef = useRef<EventSource | null>(null);

  function connect() {
    if (esRef.current) { esRef.current.close(); }
    const es = new EventSource("/api/analytics/live-stream");
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (e) => {
      try {
        const snap = JSON.parse(e.data) as LiveSnapshot;
        setData(snap);
        setLastUpdate(Date.now());
        setConnected(true);
      } catch { /* ignore */ }
    };

    es.onerror = () => {
      setConnected(false);
      es.close();
      setTimeout(connect, 5000);
    };
  }

  useEffect(() => {
    connect();
    return () => esRef.current?.close();
  }, []);

  const sessions = (data?.sessions ?? []).filter((s) => {
    if (filter !== "all" && s.platform !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        (s.userName ?? "").toLowerCase().includes(q) ||
        s.ip.includes(q) ||
        s.page.toLowerCase().includes(q) ||
        s.platform.includes(q)
      );
    }
    return true;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary" />
            Live User Tracking
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Real-time activity across website and mobile app
          </p>
        </div>
        <div className="flex items-center gap-3">
          {connected ? (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
              <Circle className="w-2 h-2 fill-green-500 text-green-500 animate-pulse" />
              Live
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full">
              <WifiOff className="w-3 h-3" />
              Reconnecting...
            </span>
          )}
          {lastUpdate > 0 && (
            <span className="text-xs text-muted-foreground">
              Updated {timeSince(lastUpdate)}
            </span>
          )}
          <button
            onClick={connect}
            className="p-2 rounded-lg border hover:bg-muted transition-colors"
            title="Reconnect"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-muted-foreground">Total Online</span>
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
          </div>
          <div className="text-4xl font-black tabular-nums">{data?.totalOnline ?? 0}</div>
          <div className="text-xs text-muted-foreground mt-1">active in last 90 seconds</div>
        </div>

        <div className="bg-card border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-muted-foreground">Website Users</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Monitor className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div className="text-4xl font-black tabular-nums text-blue-600">{data?.webCount ?? 0}</div>
          <div className="text-xs text-muted-foreground mt-1">on website right now</div>
        </div>

        <div className="bg-card border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-muted-foreground">Mobile App Users</span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <div className="text-4xl font-black tabular-nums text-purple-600">{data?.mobileCount ?? 0}</div>
          <div className="text-xs text-muted-foreground mt-1">on mobile app right now</div>
        </div>
      </div>

      {/* Page distribution */}
      {(data?.pages?.length ?? 0) > 0 && (
        <div className="bg-card border rounded-xl p-5 shadow-sm">
          <h2 className="font-bold text-sm mb-4 flex items-center gap-2 text-muted-foreground uppercase tracking-wide">
            <Globe2 className="w-4 h-4" />
            Active Pages / Screens
          </h2>
          <div className="space-y-2.5">
            {data!.pages.map((p) => {
              const pct = data!.totalOnline > 0 ? Math.round((p.count / data!.totalOnline) * 100) : 0;
              return (
                <div key={p.page}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium truncate max-w-xs">{friendlyPage(p.page)}</span>
                    <span className="text-muted-foreground tabular-nums ml-2">{p.count} user{p.count !== 1 ? "s" : ""} · {pct}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Session list */}
      <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between flex-wrap gap-3">
          <h2 className="font-bold text-sm flex items-center gap-2 text-muted-foreground uppercase tracking-wide">
            <Wifi className="w-4 h-4" />
            Active Sessions ({sessions.length})
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Platform filter */}
            <div className="flex rounded-lg border overflow-hidden text-xs">
              {(["all", "web", "mobile"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 font-medium transition-colors ${filter === f ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                >
                  {f === "all" ? "All" : f === "web" ? "Website" : "Mobile"}
                </button>
              ))}
            </div>
            {/* Search */}
            <input
              type="text"
              placeholder="Search user, IP, page..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-sm border rounded-lg px-3 py-1.5 bg-background focus:outline-none focus:ring-1 focus:ring-primary w-48"
            />
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <Activity className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="font-medium">No active sessions</p>
            <p className="text-sm mt-1">Sessions appear here as users visit the website or mobile app.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Platform</th>
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">User</th>
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Current Page</th>
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">IP Address</th>
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Device</th>
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Duration</th>
                  <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Last Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sessions.map((s) => (
                  <tr key={s.sessionId} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      {s.platform === "web" ? (
                        <Badge variant="outline" className="gap-1 text-blue-600 border-blue-200 bg-blue-50">
                          <Monitor className="w-3 h-3" /> Web
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-purple-600 border-purple-200 bg-purple-50">
                          <Smartphone className="w-3 h-3" /> Mobile
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {s.userName ? (
                        <div>
                          <div className="font-medium">{s.userName}</div>
                          {s.userId && <div className="text-xs text-muted-foreground">ID: {s.userId}</div>}
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic text-xs">Guest</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{friendlyPage(s.page)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-muted-foreground">{s.ip}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {parseDevice(s.userAgent)} · {parseBrowser(s.userAgent)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                      {sessionDuration(s.firstSeen, s.lastSeen)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 text-xs">
                        <Circle className="w-1.5 h-1.5 fill-green-500 text-green-500" />
                        {timeSince(s.lastSeen)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
