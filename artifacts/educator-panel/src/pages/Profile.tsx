import { useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";
import { apiFetch } from "@/lib/api";
import { User, Save, Loader2, Eye, EyeOff, Key, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { features } = useFeatures();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"profile" | "password">("profile");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: user?.name ?? "",
    lastName: user?.lastName ?? "",
    email: user?.email ?? "",
    mobile: user?.mobile ?? "",
    qualification: user?.qualification ?? "",
    subject: user?.subject ?? "",
    bio: user?.bio ?? "",
    experience: user?.experience ?? "",
  });

  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const eduId = user?.educatorId ?? user?.id;
    if (!eduId) return;
    setSaving(true);
    try {
      const updated = await apiFetch(`/api/educators/${eduId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      updateUser({
        name: form.name,
        lastName: form.lastName,
        qualification: form.qualification,
        subject: form.subject,
        bio: form.bio,
        experience: form.experience,
      });
      toast({ title: "Profile updated", description: "Your changes have been saved." });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const eduId = user?.educatorId ?? user?.id;
    if (!file || !eduId) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${window.location.origin}/api/upload/image`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      const url: string = data.url;
      await apiFetch(`/api/educators/${eduId}`, { method: "PUT", body: JSON.stringify({ ...form, avatar: url }) });
      setAvatarUrl(url);
      updateUser({ avatar: url });
      toast({ title: "Profile photo updated" });
    } catch (err: unknown) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwForm.next !== pwForm.confirm) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (pwForm.next.length < 6) {
      toast({ title: "Password too short", description: "Must be at least 6 characters.", variant: "destructive" });
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch(`${window.location.origin}/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email, currentPassword: pwForm.current, newPassword: pwForm.next }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to change password");
      }
      setPwForm({ current: "", next: "", confirm: "" });
      toast({ title: "Password changed", description: "Your new password is active." });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Profile Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your educator account information.</p>
      </div>

      <div className="flex items-center gap-4 bg-card border border-card-border rounded-xl p-5">
        <div className="relative flex-shrink-0">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-primary">{user?.name?.[0]?.toUpperCase() ?? "E"}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAvatar}
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary/90 transition-colors"
            title="Change profile photo"
          >
            {uploadingAvatar ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Camera className="w-3 h-3" />
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarUpload}
          />
        </div>
        <div>
          <p className="font-semibold text-foreground">{user?.name} {user?.lastName}</p>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Level {user?.level ?? 1} · {(user?.xp ?? 0).toLocaleString()} XP · {user?.streakDays ?? 0} day streak</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border">
        {features.canEditProfile && (
          <button
            onClick={() => setTab("profile")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === "profile" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-2"><User className="w-4 h-4" />Profile</span>
          </button>
        )}
        {features.canChangePassword && (
          <button
            onClick={() => setTab("password")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === "password" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-2"><Key className="w-4 h-4" />Password</span>
          </button>
        )}
        {!features.canEditProfile && !features.canChangePassword && (
          <span className="px-4 py-2.5 text-sm text-muted-foreground">Account Settings</span>
        )}
      </div>

      {!features.canEditProfile && !features.canChangePassword && (
        <div className="bg-card border border-card-border rounded-xl p-10 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
            <EyeOff className="w-6 h-6 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-foreground">Profile editing disabled</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Profile editing and password change have been disabled by the admin.
          </p>
        </div>
      )}

      {tab === "profile" && features.canEditProfile && (
        <form onSubmit={handleSaveProfile} className="bg-card border border-card-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">First Name</Label>
              <Input id="name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} disabled className="bg-muted" />
              <p className="text-xs text-muted-foreground">Email cannot be changed here</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mobile">Mobile</Label>
              <Input id="mobile" value={form.mobile} onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="qualification">Qualification</Label>
              <Input id="qualification" value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))} placeholder="e.g. M.Sc Mathematics" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="subject">Subject Expertise</Label>
              <Input id="subject" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="e.g. Mathematics, Physics" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="experience">Years of Experience</Label>
            <Input id="experience" value={form.experience} onChange={e => setForm(f => ({ ...f, experience: e.target.value }))} placeholder="e.g. 8 years" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio">Bio</Label>
            <textarea
              id="bio"
              value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
              rows={4}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
              placeholder="Tell students about yourself..."
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      )}

      {tab === "password" && features.canChangePassword && (
        <form onSubmit={handleChangePassword} className="bg-card border border-card-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="current">Current Password</Label>
            <div className="relative">
              <Input
                id="current"
                type={showPw.current ? "text" : "password"}
                value={pwForm.current}
                onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))}
                required
                className="pr-10"
              />
              <button type="button" onClick={() => setShowPw(s => ({ ...s, current: !s.current }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPw.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="next">New Password</Label>
            <div className="relative">
              <Input
                id="next"
                type={showPw.next ? "text" : "password"}
                value={pwForm.next}
                onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))}
                required
                minLength={6}
                className="pr-10"
              />
              <button type="button" onClick={() => setShowPw(s => ({ ...s, next: !s.next }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPw.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirm"
                type={showPw.confirm ? "text" : "password"}
                value={pwForm.confirm}
                onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                required
                className="pr-10"
              />
              <button type="button" onClick={() => setShowPw(s => ({ ...s, confirm: !s.confirm }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPw.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={pwSaving} className="gap-2">
              {pwSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
              {pwSaving ? "Changing..." : "Change Password"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
