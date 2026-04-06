import { ReactNode, useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useParsedSettings } from "@/hooks/use-settings";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./ui/button";
import { Menu, Search, X, LogOut, LayoutDashboard, Bell } from "lucide-react";
import { Input } from "./ui/input";
import { getStudentUser, clearStudentUser, saveStudentUser } from "@/lib/session";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useSessionGuard } from "@/hooks/useSessionGuard";

interface BroadcastNotif {
  id: number;
  title: string;
  body: string;
  type: string;
  createdAt: string;
  link?: string | null;
}

function timeAgoShort(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function Layout({ children }: { children: ReactNode }) {
  const { settings, config } = useParsedSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [student, setStudent] = useState(getStudentUser());
  const [notifications, setNotifications] = useState<BroadcastNotif[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRead, setNotifRead] = useState<Set<number>>(new Set());
  const notifRef = useRef<HTMLDivElement>(null);
  useAnalytics();
  useSessionGuard();

  useEffect(() => {
    const base = getStudentUser();
    if (!base?.id) return;
    fetch(`/api/users/${base.id}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data: { name?: string; lastName?: string; avatar?: string | null; xp?: number; level?: number; streakDays?: number } | null) => {
        if (!data) return;
        const updated = {
          ...base,
          name: data.name ?? base.name,
          lastName: data.lastName ?? base.lastName,
          avatar: (data.avatar !== undefined ? (data.avatar ?? undefined) : base.avatar),
          xp: data.xp ?? base.xp,
          level: data.level ?? base.level,
          streakDays: data.streakDays ?? base.streakDays,
        };
        saveStudentUser(updated);
        setStudent(updated);
      })
      .catch(() => {});
  }, []);

  // Fetch broadcast notifications
  useEffect(() => {
    fetch("/api/notifications?limit=20")
      .then(r => r.ok ? r.json() : [])
      .then((data: BroadcastNotif[]) => setNotifications(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const [customNavPages, setCustomNavPages] = useState<{ label: string; href: string }[]>([]);
  useEffect(() => {
    fetch("/api/custom-pages?showInNav=true")
      .then(r => r.ok ? r.json() : [])
      .then((data: Array<{ slug: string; navLabel?: string | null; title: string }>) => {
        if (!Array.isArray(data)) return;
        setCustomNavPages(data.map(p => ({ label: p.navLabel || p.title, href: `/p/${p.slug}` })));
      })
      .catch(() => {});
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!notifOpen) return;
    function handle(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [notifOpen]);

  const [, navigate] = useLocation();

  const unreadCount = notifications.filter(n => !notifRead.has(n.id)).length;

  function handleNotifClick(link: string, closePanel: () => void) {
    closePanel();
    navigate(link);
  }

  function openNotifPanel() {
    setNotifOpen(o => !o);
    setNotifRead(new Set(notifications.map(n => n.id)));
  }

  const platformName = settings?.platformName || "ShikshaLok";
  const navLogoUrl = config.branding?.navLogoUrl || settings?.logoUrl || "";
  const footerLogoUrl = config.branding?.footerLogoUrl || navLogoUrl || "";
  const faviconUrl = config.branding?.faviconUrl || "";

  // Apply favicon dynamically
  useEffect(() => {
    if (!faviconUrl) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = faviconUrl;
  }, [faviconUrl]);

  const navLinks: { label: string; href: string }[] = [
    ...(config.nav?.links?.length ? config.nav.links : [{ label: "Courses", href: "/courses" }]),
    ...customNavPages,
  ];
  const studentLoginText: string = config.nav?.studentLoginText || "Student Login";
  const educatorLoginText: string = config.nav?.educatorLoginText || "Educator Login";

  const footerQuickLinksTitle: string = config.footer?.quickLinksTitle || "Quick Links";
  const footerQuickLinks: { title: string; url: string }[] = config.footer?.quickLinks?.length
    ? config.footer.quickLinks
    : [
        { title: "All Courses", url: "/courses" },
        { title: "Dashboard", url: "/dashboard" },
        { title: "Login", url: "/auth" },
      ];
  const footerLegalLinksTitle: string = config.footer?.legalLinksTitle || "Legal";
  const footerLegalLinks: { title: string; url: string }[] = config.footer?.legalLinks?.length
    ? config.footer.legalLinks
    : [
        { title: "About Us", url: "/about" },
        { title: "Contact", url: "/contact" },
        { title: "Terms", url: "/terms" },
        { title: "Privacy", url: "/privacy" },
      ];

  function handleSignOut() {
    clearStudentUser();
    window.location.href = window.location.pathname.split("/").slice(0, 2).join("/") + "/";
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6 md:gap-10">
            <Link href="/" className="flex items-center gap-2">
              {navLogoUrl ? (
                <img src={navLogoUrl} alt={platformName} className="h-8 object-contain" />
              ) : (
                <span className="font-bold text-xl text-primary tracking-tight">{platformName}</span>
              )}
            </Link>
            
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
              {navLinks.map((nl, i) => (
                <Link key={i} href={nl.href} className="transition-colors hover:text-primary">{nl.label}</Link>
              ))}
              {student && <Link href="/dashboard" className="transition-colors hover:text-primary">Dashboard</Link>}
            </nav>
          </div>

          <div className="hidden md:flex items-center flex-1 justify-end gap-4">
            <div className="relative w-full max-w-sm hidden lg:flex items-center">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search courses, educators..."
                className="w-full bg-muted/50 border-none pl-9 h-9"
              />
            </div>

            {/* Notification Bell — only for logged-in users */}
            {student && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={openNotifPanel}
                className="relative flex items-center justify-center w-9 h-9 rounded-full hover:bg-muted transition-colors"
                aria-label="Notifications"
              >
                <Bell className={`h-5 w-5 ${unreadCount > 0 ? "text-primary" : "text-muted-foreground"}`} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white leading-none">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown Panel */}
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-background shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <span className="font-semibold text-sm">Notifications</span>
                    <button onClick={() => setNotifOpen(false)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-border">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-muted-foreground text-sm">
                        <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        No notifications yet
                      </div>
                    ) : (
                      notifications.map(n => {
                        const colorMap: Record<string, string> = {
                          warning: "bg-yellow-500/10 text-yellow-500",
                          success: "bg-green-500/10 text-green-500",
                          error: "bg-red-500/10 text-red-500",
                          info: "bg-primary/10 text-primary",
                        };
                        const dotColor: Record<string, string> = {
                          warning: "bg-yellow-500",
                          success: "bg-green-500",
                          error: "bg-red-500",
                          info: "bg-primary",
                        };
                        const cls = colorMap[n.type] || colorMap.info;
                        const dot = dotColor[n.type] || dotColor.info;
                        const icon = n.link?.includes("/courses/") ? "📚"
                          : n.link?.includes("/live/") ? "🔴"
                          : n.type === "warning" ? "⚠️"
                          : n.type === "success" ? "✅"
                          : n.type === "error" ? "❌" : "📢";
                        const inner = (
                          <>
                            <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${cls}`}>
                              <span className="text-sm">{icon}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start gap-2">
                                <p className="text-sm font-semibold text-foreground leading-tight flex-1">{n.title}</p>
                                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${dot}`} />
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                              <div className="flex items-center justify-between mt-1">
                                <p className="text-xs text-muted-foreground/60">{timeAgoShort(new Date(n.createdAt))}</p>
                                {n.link && (
                                  <span className="text-xs font-semibold text-primary">
                                    {n.link.includes("/live/") ? "Join →" : "View →"}
                                  </span>
                                )}
                              </div>
                            </div>
                          </>
                        );
                        return n.link ? (
                          <div key={n.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleNotifClick(n.link!, () => setNotifOpen(false))}
                            onKeyDown={e => e.key === "Enter" && handleNotifClick(n.link!, () => setNotifOpen(false))}
                            className="flex gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-pointer">
                            {inner}
                          </div>
                        ) : (
                          <div key={n.id} className="flex gap-3 px-4 py-3 hover:bg-muted/40 transition-colors">
                            {inner}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
            )}

            <ThemeToggle />

            {student ? (
              <div className="flex items-center gap-2">
                <Link href="/profile">
                  <Button variant="ghost" size="sm" className="gap-2 font-semibold">
                    <div className="h-7 w-7 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                      {student.avatar
                        ? <img src={student.avatar} alt={student.name} className="w-full h-full object-cover" />
                        : `${student.name[0] ?? ""}${student.lastName?.[0] ?? ""}`.toUpperCase()
                      }
                    </div>
                    {student.name}
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-1.5 font-semibold">
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/auth" className="inline-flex">
                  <Button variant="outline" className="font-semibold">{studentLoginText}</Button>
                </Link>
                <Link href="/educator-auth" className="inline-flex">
                  <Button variant="default" className="font-semibold">{educatorLoginText}</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            {/* Notification Bell (mobile) — only for logged-in users */}
            {student && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={openNotifPanel}
                className="relative flex items-center justify-center w-9 h-9 rounded-full hover:bg-muted transition-colors"
                aria-label="Notifications"
              >
                <Bell className={`h-5 w-5 ${unreadCount > 0 ? "text-primary" : "text-muted-foreground"}`} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white leading-none">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-border bg-background shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <span className="font-semibold text-sm">Notifications</span>
                    <button onClick={() => setNotifOpen(false)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-sm">
                        <Bell className="h-7 w-7 mx-auto mb-2 opacity-30" />
                        No notifications yet
                      </div>
                    ) : notifications.map(n => {
                      const mobileIcon = n.link?.includes("/courses/") ? "📚"
                        : n.link?.includes("/live/") ? "🔴"
                        : n.type === "warning" ? "⚠️"
                        : n.type === "success" ? "✅"
                        : n.type === "error" ? "❌" : "📢";
                      const mobileInner = (
                        <>
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <span className="text-xs">{mobileIcon}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground leading-tight">{n.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                            <div className="flex items-center justify-between mt-1">
                              <p className="text-xs text-muted-foreground/60">{timeAgoShort(new Date(n.createdAt))}</p>
                              {n.link && (
                                <span className="text-xs font-semibold text-primary">
                                  {n.link.includes("/live/") ? "Join →" : "View →"}
                                </span>
                              )}
                            </div>
                          </div>
                        </>
                      );
                      return n.link ? (
                        <div key={n.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleNotifClick(n.link!, () => setMobileMenuOpen(false))}
                          onKeyDown={e => e.key === "Enter" && handleNotifClick(n.link!, () => setMobileMenuOpen(false))}
                          className="flex gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-pointer">
                          {mobileInner}
                        </div>
                      ) : (
                        <div key={n.id} className="flex gap-3 px-4 py-3">
                          {mobileInner}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            )}
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t p-4 bg-background flex flex-col gap-4 animate-in slide-in-from-top-2">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search..."
                className="w-full bg-muted/50 border-none pl-9 h-9"
              />
            </div>
            <nav className="flex flex-col gap-3 font-medium">
              {navLinks.map((nl, i) => (
                <Link key={i} href={nl.href} onClick={() => setMobileMenuOpen(false)} className="px-2 py-1 hover:bg-muted rounded-md">{nl.label}</Link>
              ))}
              {student && <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="px-2 py-1 hover:bg-muted rounded-md">Dashboard</Link>}
            </nav>
            <div className="flex flex-col gap-2">
              {student ? (
                <>
                  <Link href="/profile" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full gap-2 font-semibold">
                      <LayoutDashboard className="h-4 w-4" /> {student.name}'s Profile
                    </Button>
                  </Link>
                  <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full gap-2 font-semibold">
                      <LayoutDashboard className="h-4 w-4" /> Dashboard
                    </Button>
                  </Link>
                  <Button className="w-full gap-2 font-semibold" variant="destructive" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" /> Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/auth" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full font-semibold">{studentLoginText}</Button>
                  </Link>
                  <Link href="/educator-auth" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full font-semibold">{educatorLoginText}</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t bg-muted/20">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4">
                {footerLogoUrl ? (
                  <img src={footerLogoUrl} alt={platformName} className="h-8 object-contain grayscale opacity-70" />
                ) : (
                  <span className="font-bold text-2xl text-foreground tracking-tight">{platformName}</span>
                )}
              </Link>
              <p className="text-muted-foreground text-sm max-w-sm">
                {config.footer?.description || config.seo?.description || "India's premier online learning platform for competitive exams. Transform your future with top educators."}
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">{footerQuickLinksTitle}</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {footerQuickLinks.map((link, i) => (
                  <li key={i}><a href={link.url} className="hover:text-primary">{link.title}</a></li>
                ))}
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">{footerLegalLinksTitle}</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {footerLegalLinks.map((link, i) => (
                  <li key={i}>
                    <a href={link.url} className="hover:text-primary">{link.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          <div className="border-t mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <p>{config.footer?.copyright || `© ${new Date().getFullYear()} ${platformName}. All rights reserved.`}</p>
            <div className="flex gap-3">
              {(() => {
                const sl = config.footer?.socialLinks || {};
                const icons: { key: string; href: string; label: string; svg: ReactNode }[] = [
                  {
                    key: "twitter", href: sl.twitter, label: "Twitter / X",
                    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.742l7.727-8.836L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
                  },
                  {
                    key: "instagram", href: sl.instagram, label: "Instagram",
                    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
                  },
                  {
                    key: "youtube", href: sl.youtube, label: "YouTube",
                    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>,
                  },
                  {
                    key: "telegram", href: sl.telegram, label: "Telegram",
                    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>,
                  },
                  {
                    key: "facebook", href: sl.facebook, label: "Facebook",
                    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>,
                  },
                ];
                return icons
                  .filter(s => s.href && s.href.trim() !== "")
                  .map(s => (
                    <a key={s.key} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}
                      className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors">
                      {s.svg}
                    </a>
                  ));
              })()}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
