import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, ClipboardList,
  BarChart3, Settings, Bell, LogOut, Menu, X, DollarSign,
  Building2, Brain, Shield, Zap, Smartphone, CreditCard, Wallet, Film, Globe, Award,
  Star, MessageSquare, Radio, Video, BookMarked, Activity,
} from "lucide-react";
import { useState } from "react";
import { useAuth, ROLE_ALLOWED_ROUTES } from "@/context/AuthContext";
import type { AdminRole } from "@/context/AuthContext";

type NavItem = { href: string; label: string; icon: React.ElementType };
type NavGroup = { label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/users", label: "Users", icon: Users },
      { href: "/educators", label: "Educators", icon: GraduationCap },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/courses", label: "Courses", icon: BookOpen },
      { href: "/reels", label: "Short Reels", icon: Film },
      { href: "/tests", label: "Mock Tests", icon: ClipboardList },
      { href: "/qbank", label: "QBank", icon: BookMarked },
      { href: "/certificates", label: "Certificates", icon: Award },
      { href: "/live-sessions", label: "Live Sessions", icon: Radio },
      { href: "/recordings", label: "Recordings", icon: Video },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/feedback", label: "Feedback", icon: Star },
      { href: "/doubts", label: "Doubts & Chat", icon: MessageSquare },
    ],
  },
  {
    label: "Business",
    items: [
      { href: "/finance", label: "Finance", icon: DollarSign },
      { href: "/payouts", label: "Educator Payouts", icon: Wallet },
      { href: "/payout-requests", label: "Payout Requests", icon: ClipboardList },
      { href: "/tenants", label: "Tenants (SaaS)", icon: Building2 },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/live-users", label: "Live Users", icon: Activity },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { href: "/ai-control", label: "AI Control", icon: Brain },
      { href: "/automation", label: "Automation", icon: Zap },
    ],
  },
  {
    label: "Mobile App",
    items: [
      { href: "/app-customizer", label: "App Customizer", icon: Smartphone },
      { href: "/website-customizer", label: "Website Customizer", icon: Globe },
      { href: "/payment-gateways", label: "Payment Gateways", icon: CreditCard },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/security", label: "Security", icon: Shield },
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

function filterNavGroups(groups: NavGroup[], role: AdminRole): NavGroup[] {
  const allowed = ROLE_ALLOWED_ROUTES[role];
  return groups
    .map(g => ({ ...g, items: g.items.filter(item => allowed.includes(item.href)) }))
    .filter(g => g.items.length > 0);
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-60 flex flex-col bg-sidebar border-r border-sidebar-border transition-transform duration-300 lg:relative lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-sidebar-border flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-4 h-4 text-sidebar-primary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sidebar-foreground font-semibold text-sm leading-none">ShikshaLok</p>
            <p className="text-sidebar-foreground/50 text-xs mt-0.5 capitalize">{user?.role?.replace("_", " ") ?? "Admin"}</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto scrollbar-thin">
          {filterNavGroups(NAV_GROUPS, user?.role ?? "moderator").map(group => (
            <div key={group.label}>
              <p className="text-sidebar-foreground/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active = location === href || (href !== "/" && location.startsWith(href));
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 group",
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                          : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                      )}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 flex-shrink-0",
                          active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"
                        )}
                      />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom: admin user */}
        <div className="px-3 py-3 border-t border-sidebar-border flex-shrink-0">
          <div className="flex items-center gap-3 px-3 py-2 mb-1">
            <div className="w-8 h-8 rounded-full bg-sidebar-primary flex items-center justify-center flex-shrink-0">
              <span className="text-sidebar-primary-foreground text-xs font-bold">
                {user?.name?.slice(0, 2).toUpperCase() ?? "SA"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sidebar-foreground text-xs font-medium truncate">{user?.name ?? "Admin"}</p>
              <p className="text-sidebar-foreground/40 text-xs truncate">{user?.email ?? ""}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2 w-full rounded-lg text-sm text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-4 px-6 py-4 border-b border-card-border bg-background flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-muted-foreground hover:text-foreground transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-muted-foreground hidden sm:block">All systems operational</span>
          </div>
          <button className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-colors">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-primary rounded-full" />
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
