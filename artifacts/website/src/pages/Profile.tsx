import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getStudentUser, clearStudentUser, saveStudentUser } from "@/lib/session";
import { useLocation, Link } from "wouter";
import { useState, useRef, useEffect } from "react";
import {
  LogOut, CheckCircle, AlertCircle, Zap, Flame, Star,
  BookOpen, Camera, ChevronRight, Lock, ImagePlus, Trash2, Loader2
} from "lucide-react";

const AVATAR_COLORS = [
  { bg: "bg-violet-500", label: "Violet" },
  { bg: "bg-blue-500",   label: "Blue"   },
  { bg: "bg-emerald-500",label: "Green"  },
  { bg: "bg-orange-500", label: "Orange" },
  { bg: "bg-rose-500",   label: "Red"    },
  { bg: "bg-indigo-500", label: "Indigo" },
  { bg: "bg-amber-500",  label: "Amber"  },
  { bg: "bg-teal-500",   label: "Teal"   },
];

const AVATAR_COLOR_KEY = "edu_avatar_color";
function getAvatarColor() {
  try { return localStorage.getItem(AVATAR_COLOR_KEY) || "bg-violet-500"; } catch { return "bg-violet-500"; }
}
function persistAvatarColor(c: string) {
  try { localStorage.setItem(AVATAR_COLOR_KEY, c); } catch { /* ignore */ }
}

export default function ProfilePage() {
  const [, setLocation] = useLocation();
  const user = getStudentUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [avatarColor, setAvatarColor] = useState(getAvatarColor());
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar ?? null);
  const [avatarMenu, setAvatarMenu] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);

  const [firstName, setFirstName] = useState(user?.name ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [mobile, setMobile] = useState(user?.mobile ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Close menu on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAvatarMenu(false);
        setShowColorPicker(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Sync latest profile data from API on mount
  useEffect(() => {
    if (!user?.id) return;
    fetch(`/api/users/${user.id}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data: { name?: string; lastName?: string; mobile?: string; avatar?: string | null; xp?: number; level?: number; streakDays?: number } | null) => {
        if (!data) return;
        if (data.name !== undefined) setFirstName(data.name);
        if (data.lastName !== undefined) setLastName(data.lastName);
        if (data.mobile !== undefined) setMobile(data.mobile);
        if (data.avatar !== undefined) setAvatarUrl(data.avatar ?? null);
        const updated = {
          ...user,
          name: data.name ?? user.name,
          lastName: data.lastName ?? user.lastName,
          mobile: data.mobile ?? user.mobile,
          avatar: data.avatar ?? user.avatar,
          xp: data.xp ?? user.xp,
          level: data.level ?? user.level,
          streakDays: data.streakDays ?? user.streakDays,
        };
        saveStudentUser(updated);
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <p className="text-muted-foreground mb-4">Please sign in to view your profile.</p>
          <Link href="/auth"><Button>Sign In</Button></Link>
        </div>
      </Layout>
    );
  }

  const initials = `${user.name[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || "S";
  const activityLog = (() => {
    try { return JSON.parse(localStorage.getItem("edu_activity_log") || "[]"); } catch { return []; }
  })();
  const testsTaken = activityLog.filter((a: any) => a.type === "quiz").length;
  const xpForNextLevel = (user.level || 1) * 500;
  const xpPct = Math.min(100, Math.round(((user.xp || 0) % xpForNextLevel) / xpForNextLevel * 100));

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (!user) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarMenu(false);
    setAvatarUploading(true);
    setAvatarMsg(null);
    try {
      const form = new FormData();
      form.append("image", file);
      const uploadRes = await fetch("/api/upload/image", { method: "POST", body: form });
      if (!uploadRes.ok) throw new Error("Upload failed");
      const { url } = await uploadRes.json();
      // Save to user record
      const updateRes = await fetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: url }),
      });
      if (!updateRes.ok) throw new Error("Save failed");
      setAvatarUrl(url);
      saveStudentUser({ ...user, avatar: url });
      setAvatarMsg("Profile photo updated!");
    } catch {
      setAvatarMsg("Failed to upload photo. Please try again.");
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemovePhoto() {
    if (!user) return;
    setAvatarMenu(false);
    setAvatarUploading(true);
    setAvatarMsg(null);
    try {
      await fetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: null }),
      });
      setAvatarUrl(null);
      const updated = { ...user };
      delete updated.avatar;
      saveStudentUser(updated);
      setAvatarMsg("Photo removed.");
    } catch {
      setAvatarMsg("Failed to remove photo.");
    } finally {
      setAvatarUploading(false);
    }
  }

  function pickColor(bg: string) {
    setAvatarColor(bg);
    persistAvatarColor(bg);
    setShowColorPicker(false);
    setAvatarMenu(false);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setProfileMsg(null);
    if (!firstName.trim()) { setProfileMsg({ type: "error", text: "First name is required." }); return; }
    setProfileSaving(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: firstName.trim(), lastName: lastName.trim(), mobile: mobile.trim() }),
      });
      if (!res.ok) throw new Error("Update failed");
      saveStudentUser({ ...user, name: firstName.trim(), lastName: lastName.trim(), mobile: mobile.trim() });
      setProfileMsg({ type: "success", text: "Profile updated successfully!" });
    } catch {
      setProfileMsg({ type: "error", text: "Failed to update profile. Please try again." });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setPwMsg(null);
    if (!currentPw || !newPw || !confirmPw) { setPwMsg({ type: "error", text: "All password fields are required." }); return; }
    if (newPw.length < 6) { setPwMsg({ type: "error", text: "New password must be at least 6 characters." }); return; }
    if (newPw !== confirmPw) { setPwMsg({ type: "error", text: "New passwords do not match." }); return; }
    setPwSaving(true);
    try {
      const res = await fetch(`/api/users/${user.id}/change-password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPw }),
      });
      if (!res.ok) throw new Error("Failed");
      setPwMsg({ type: "success", text: "Password changed successfully!" });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
    } catch {
      setPwMsg({ type: "error", text: "Failed to change password. Please try again." });
    } finally {
      setPwSaving(false);
    }
  }

  function handleSignOut() {
    clearStudentUser();
    setLocation("/");
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">

        {/* Avatar + Name Header */}
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 mb-8">
          <div className="relative" ref={menuRef}>
            {/* Avatar circle */}
            <div className={`h-24 w-24 rounded-full ${avatarUrl ? "" : avatarColor} flex items-center justify-center text-white text-3xl font-bold shadow-lg overflow-hidden`}>
              {avatarUploading ? (
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              ) : avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>

            {/* Camera button */}
            <button
              onClick={() => { setAvatarMenu(!avatarMenu); setShowColorPicker(false); }}
              className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-card border-2 border-border flex items-center justify-center shadow hover:bg-muted transition-colors"
              title="Change profile photo"
            >
              <Camera className="h-3.5 w-3.5 text-muted-foreground" />
            </button>

            {/* Dropdown menu */}
            {avatarMenu && (
              <div className="absolute top-full left-0 mt-2 w-52 bg-card border rounded-xl shadow-xl z-30 overflow-hidden">
                <button
                  onClick={() => { setAvatarMenu(false); fileInputRef.current?.click(); }}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm hover:bg-muted/60 transition-colors text-left"
                >
                  <ImagePlus className="h-4 w-4 text-primary" />
                  Upload Photo
                </button>
                <button
                  onClick={() => { setShowColorPicker(!showColorPicker); }}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm hover:bg-muted/60 transition-colors text-left"
                >
                  <div className={`h-4 w-4 rounded-full ${avatarColor}`} />
                  Change Color
                </button>
                {avatarUrl && (
                  <button
                    onClick={handleRemovePhoto}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-colors text-left border-t"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove Photo
                  </button>
                )}

                {/* Color picker inline */}
                {showColorPicker && (
                  <div className="border-t px-4 py-3">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Pick a color</p>
                    <div className="grid grid-cols-4 gap-2">
                      {AVATAR_COLORS.map((c) => (
                        <button
                          key={c.bg}
                          onClick={() => pickColor(c.bg)}
                          className={`h-8 w-8 rounded-full ${c.bg} ${avatarColor === c.bg ? "ring-2 ring-offset-2 ring-foreground scale-110" : ""} transition-transform hover:scale-110`}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleImageSelect}
            />
          </div>

          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold">{user.name} {user.lastName}</h1>
            <p className="text-muted-foreground text-sm">{user.email}</p>
            <Badge variant="secondary" className="mt-1">Level {user.level || 1} Student</Badge>
            {avatarMsg && (
              <p className={`text-xs mt-1.5 ${avatarMsg.includes("Failed") ? "text-red-500" : "text-green-600"}`}>
                {avatarMsg}
              </p>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { icon: Zap, label: "XP Points", value: user.xp || 0, color: "text-yellow-500", bg: "bg-yellow-50 dark:bg-yellow-900/20" },
            { icon: Flame, label: "Day Streak", value: user.streakDays || 0, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-900/20" },
            { icon: Star, label: "Tests Taken", value: testsTaken, color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-900/20" },
          ].map((stat) => (
            <Card key={stat.label} className="border-border/50">
              <CardContent className="pt-4 pb-3 text-center">
                <div className={`h-9 w-9 rounded-full ${stat.bg} flex items-center justify-center mx-auto mb-2`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
                <p className="text-xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* XP Progress */}
        <Card className="mb-6 border-border/50">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between mb-2 text-sm">
              <span className="font-medium flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-primary" /> Level {user.level || 1} Progress
              </span>
              <span className="text-muted-foreground">{user.xp || 0} / {(user.level || 1) * 500} XP</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </CardContent>
        </Card>

        {/* Edit Profile */}
        <Card className="mb-6 border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" value={user.email} disabled className="bg-muted/50 cursor-not-allowed" />
                <p className="text-xs text-muted-foreground">Email cannot be changed. Contact support if needed.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input id="mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 9876543210" type="tel" />
              </div>
              {profileMsg && (
                <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${profileMsg.type === "success" ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"}`}>
                  {profileMsg.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  {profileMsg.text}
                </div>
              )}
              <Button type="submit" disabled={profileSaving} className="w-full">
                {profileSaving ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card className="mb-6 border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Lock className="h-4 w-4" /> Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="currentPw">Current Password</Label>
                <Input id="currentPw" type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} placeholder="••••••••" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPw">New Password</Label>
                <Input id="newPw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Min. 6 characters" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPw">Confirm New Password</Label>
                <Input id="confirmPw" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Re-enter new password" />
              </div>
              {pwMsg && (
                <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${pwMsg.type === "success" ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"}`}>
                  {pwMsg.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  {pwMsg.text}
                </div>
              )}
              <Button type="submit" variant="outline" disabled={pwSaving} className="w-full">
                {pwSaving ? "Changing..." : "Change Password"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card className="mb-6 border-border/50">
          <CardContent className="pt-4 pb-2 divide-y">
            {[
              { href: "/dashboard", icon: BookOpen, label: "My Dashboard", sub: "Courses, tests & certificates" },
              { href: "/courses",   icon: Star,     label: "Browse Courses", sub: "Explore new learning" },
            ].map((item) => (
              <Link key={item.href} href={item.href}>
                <div className="flex items-center gap-3 py-3 hover:bg-muted/30 px-1 rounded-lg transition-colors cursor-pointer">
                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <item.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.sub}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Card className="border-red-200 dark:border-red-900/40">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600 dark:text-red-400">Sign Out</p>
                <p className="text-xs text-muted-foreground mt-0.5">You'll need to sign in again to access your courses.</p>
              </div>
              <Button variant="destructive" size="sm" onClick={handleSignOut} className="gap-2 shrink-0">
                <LogOut className="h-4 w-4" /> Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </Layout>
  );
}
