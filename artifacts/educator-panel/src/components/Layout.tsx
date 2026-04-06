import { Link, useLocation, useSearch } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, BookOpen, Users, TrendingUp, User, LogOut,
  Menu, GraduationCap, ChevronRight, DollarSign, Film, Award,
  Star, MessageSquare, Radio, BookMarked, Send, BarChart2,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const search = useSearch();
  const fullLocation = search ? `${location}?${search}` : location;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { features } = useFeatures();

  const navGroups = [
    {
      label: "Overview",
      items: [
        { href: "/", label: "Dashboard", icon: LayoutDashboard, visible: true },
      ],
    },
    {
      label: "Teaching",
      items: [
        { href: "/courses", label: "My Courses", icon: BookOpen, visible: true },
        { href: "/live-sessions", label: "Live Sessions", icon: Radio, visible: features.canAccessLiveSessions !== false },
        { href: "/qbank", label: "QBank", icon: BookMarked, visible: features.canAccessQBank !== false },
        { href: "/reels", label: "Short Reels", icon: Film, visible: features.canUploadReels !== false },
        { href: "/students", label: "My Students", icon: Users, visible: features.canViewStudents },
        { href: "/certificates", label: "Certificates", icon: Award, visible: features.canIssueCertificates !== false },
      ],
    },
    {
      label: "Business",
      items: [
        { href: "/my-earnings", label: "Earnings", icon: BarChart2, visible: features.canViewEarnings },
        { href: "/earnings?tab=requests", label: "Payout Setup", icon: DollarSign, visible: features.canViewEarnings },
      ],
    },
    {
      label: "Community",
      items: [
        { href: "/feedback", label: "Feedback", icon: Star, visible: features.canReceiveFeedback !== false },
        { href: "/doubts", label: "Doubts & Chat", icon: MessageSquare, visible: features.canReceiveDoubts !== false },
      ],
    },
    {
      label: "Account",
      items: [
        { href: "/profile", label: "Profile", icon: User, visible: features.canEditProfile || features.canChangePassword },
      ],
    },
  ].map(g => ({ ...g, items: g.items.filter(i => i.visible) })).filter(g => g.items.length > 0);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-60 flex flex-col bg-sidebar border-r border-sidebar-border transition-transform duration-300 lg:relative lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-sidebar-border flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-4 h-4 text-sidebar-primary-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-sidebar-foreground truncate">Educator Panel</p>
            <p className="text-xs text-sidebar-foreground/50 truncate">ShikshaLok</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-3 px-3 space-y-5">
          {navGroups.map(group => (
            <div key={group.label}>
              <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-2 mb-1">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map(item => {
                  const active = fullLocation === item.href || (!item.href.includes("?") && item.href !== "/" && location.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 px-2 py-2 rounded-md text-sm font-medium transition-colors",
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground"
                          : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                      )}
                    >
                      <item.icon className="w-4 h-4 flex-shrink-0" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {active && <ChevronRight className="w-3 h-3 flex-shrink-0 opacity-60" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-sidebar-border p-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
            <div className="w-7 h-7 rounded-full bg-sidebar-primary/20 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-sidebar-primary">
                {user?.name?.[0]?.toUpperCase() ?? "E"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.name} {user?.lastName}</p>
              <p className="text-xs text-sidebar-foreground/40 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md text-sm text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 border-b border-border bg-background flex items-center px-4 gap-3 lg:hidden flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 rounded-md hover:bg-accent transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            <span className="font-semibold text-sm">Educator Panel</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
