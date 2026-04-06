import { useState } from "react";
import { useBroadcastNotification } from "@workspace/api-client-react";
import { Send, Bell, Users, BookOpen, Shield, CheckCircle } from "lucide-react";
import type { BroadcastNotificationBody } from "@workspace/api-client-react";

const NOTIFICATION_TYPES = [
  { value: "announcement", label: "Announcement", description: "General platform news and updates" },
  { value: "reminder", label: "Reminder", description: "Study reminders and nudges" },
  { value: "promotion", label: "Promotion", description: "Offers and discounts" },
  { value: "alert", label: "Alert", description: "Urgent system alerts" },
];

const TARGET_ROLES = [
  { value: "student", label: "Students", icon: Users, desc: "All enrolled students" },
  { value: "educator", label: "Educators", icon: BookOpen, desc: "All course instructors" },
  { value: "admin", label: "Admins", icon: Shield, desc: "Admin users only" },
  { value: "all", label: "Everyone", icon: Bell, desc: "All platform users" },
];

const RECENT_BROADCASTS = [
  { title: "Exam Season Offer", message: "Get 30% off on all JEE courses this week!", targetRole: "student", type: "promotion", time: "2 hours ago" },
  { title: "New Courses Added", message: "10 new courses have been published. Explore now!", targetRole: "all", type: "announcement", time: "1 day ago" },
  { title: "Maintenance Notice", message: "Scheduled maintenance on Sunday 2-4 AM IST.", targetRole: "all", type: "alert", time: "3 days ago" },
];

export default function Notifications() {
  const broadcast = useBroadcastNotification();
  const [form, setForm] = useState({ title: "", message: "", targetRole: "student", type: "announcement" });
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await broadcast.mutateAsync({ data: form as BroadcastNotificationBody });
    setSent(true);
    setForm({ title: "", message: "", targetRole: "student", type: "announcement" });
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-foreground">Notifications</h1>
        <p className="text-sm text-muted-foreground mt-1">Broadcast messages to users</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Compose */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-5">Compose Broadcast</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Notification Title</label>
              <input
                required
                className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter a clear, concise title..."
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Message</label>
              <textarea
                required
                className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                rows={4}
                placeholder="Write your message here..."
                value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Notification Type</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {NOTIFICATION_TYPES.map(type => (
                  <label key={type.value} className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${form.type === type.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                    <input type="radio" name="type" value={type.value} checked={form.type === type.value} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="sr-only" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">{type.label}</p>
                      <p className="text-xs text-muted-foreground">{type.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Target Audience</label>
              <div className="mt-2 space-y-2">
                {TARGET_ROLES.map(({ value, label, icon: Icon, desc }) => (
                  <label key={value} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${form.targetRole === value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                    <input type="radio" name="targetRole" value={value} checked={form.targetRole === value} onChange={e => setForm(f => ({ ...f, targetRole: e.target.value }))} className="sr-only" />
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${form.targetRole === value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={broadcast.isPending || !form.title || !form.message}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {sent ? <CheckCircle className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              {sent ? "Notification Sent!" : broadcast.isPending ? "Sending..." : "Send Notification"}
            </button>
          </form>
        </div>

        {/* Recent broadcasts */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-5">Recent Broadcasts</h2>
          <div className="space-y-3">
            {RECENT_BROADCASTS.map((notif, i) => {
              const targetInfo = TARGET_ROLES.find(r => r.value === notif.targetRole);
              const typeInfo = NOTIFICATION_TYPES.find(t => t.value === notif.type);
              return (
                <div key={i} className="p-4 rounded-lg border border-border space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{notif.title}</p>
                    <span className="text-xs text-muted-foreground flex-shrink-0">{notif.time}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{notif.message}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{typeInfo?.label ?? notif.type}</span>
                    <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{targetInfo?.label ?? notif.targetRole}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-xs font-medium text-primary mb-1">Notification Tips</p>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              <li>Keep titles under 60 characters for best display</li>
              <li>Personalize messages for higher engagement</li>
              <li>Send announcements during peak usage hours</li>
              <li>Use alerts sparingly for truly urgent matters</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
