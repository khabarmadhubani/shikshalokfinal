import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  color: string;
  icon: string;
  link?: string;
}

function timeAgo(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function pickColor(type: string, link?: string | null, primary?: string): string {
  if (link?.includes("/courses/")) return "#5C4EFF";
  if (link?.includes("/live/")) return "#E11D48";
  if (type === "warning") return "#F59E0B";
  if (type === "success") return "#22c55e";
  if (type === "error") return "#ef4444";
  return primary ?? "#7B61FF";
}

function pickIcon(type: string, link?: string | null): string {
  if (link?.includes("/courses/")) return "📚";
  if (link?.includes("/live/")) return "🔴";
  if (type === "warning") return "⚠️";
  if (type === "success") return "✅";
  if (type === "error") return "❌";
  if (type === "announcement") return "📣";
  if (type === "reminder") return "⏰";
  if (type === "promotion") return "🎁";
  return "📢";
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [readSet, setReadSet] = useState<Set<string>>(new Set());

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch(`${API_BASE}/api/notifications?limit=100`);
      if (res.ok) {
        const broadcasts = await res.json() as Array<{
          id: number; title: string; body: string; type: string; createdAt: string; link?: string | null;
        }>;
        const mapped: Notification[] = broadcasts.map(b => ({
          id: String(b.id),
          type: b.type ?? "info",
          title: b.title,
          body: b.body,
          time: timeAgo(new Date(b.createdAt)),
          read: false,
          color: pickColor(b.type, b.link, colors.primary),
          icon: pickIcon(b.type, b.link),
          link: b.link ?? undefined,
        }));
        setNotifications(mapped);
        AsyncStorage.setItem("lastNotifViewedAt", String(Date.now())).catch(() => {});
      }
    } catch { /* ignore */ } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [colors.primary]);

  useEffect(() => { load(); }, [load]);

  function markRead(id: string) {
    setReadSet(prev => { const s = new Set(prev); s.add(id); return s; });
  }

  function navigateToLink(link: string) {
    if (link.includes("/courses/")) {
      const id = link.split("/courses/")[1];
      router.push(`/course/${id}` as never);
    } else if (link.includes("/live/")) {
      const id = link.split("/live/")[1];
      router.push(`/live/${id}` as never);
    }
  }

  const unreadCount = notifications.filter(n => !readSet.has(n.id)).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{
        paddingTop: topPad,
        paddingHorizontal: 20,
        paddingBottom: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable onPress={() => router.back()} style={{ paddingRight: 4 }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground }}>←</Text>
          </Pressable>
          <Text style={{ fontSize: 22, fontWeight: "800", color: colors.foreground }}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={{
              backgroundColor: colors.primary,
              borderRadius: 10,
              paddingHorizontal: 8,
              paddingVertical: 2,
              minWidth: 22,
              alignItems: "center",
            }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: colors.primaryForeground }}>{unreadCount}</Text>
            </View>
          )}
        </View>
        {unreadCount > 0 && (
          <Pressable
            style={{ paddingVertical: 4, paddingHorizontal: 10 }}
            onPress={() => setReadSet(new Set(notifications.map(n => n.id)))}
          >
            <Text style={{ fontSize: 13, color: colors.primary, fontWeight: "600" }}>Mark all read</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Platform.OS === "web" ? 100 : 90 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.primary}
          />
        }
      >
        {loading ? (
          <View style={{ alignItems: "center", paddingVertical: 60 }}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={{ alignItems: "center", paddingVertical: 60 }}>
            <Text style={{ fontSize: 48 }}>🔔</Text>
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.foreground, marginTop: 16 }}>
              No notifications yet
            </Text>
            <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
              {"New courses and live sessions\nwill appear here automatically."}
            </Text>
          </View>
        ) : (
          notifications.map((n) => {
            const isRead = readSet.has(n.id);
            return (
              <Pressable
                key={n.id}
                onPress={() => {
                  markRead(n.id);
                  if (n.link) navigateToLink(n.link);
                }}
                style={({ pressed }) => [
                  {
                    padding: 14,
                    borderRadius: colors.radius,
                    marginBottom: 10,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                  !isRead && { borderLeftWidth: 3, borderLeftColor: n.color },
                  !!n.link && { borderColor: n.color + "40" },
                ]}
              >
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <View style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    backgroundColor: n.color + "20",
                  }}>
                    <Text style={{ fontSize: 20 }}>{n.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 3 }}>
                      {n.title}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.mutedForeground, lineHeight: 18 }}>
                      {n.body}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 4 }}>
                      {n.time}
                    </Text>
                    {n.link && (
                      <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Text style={{ fontSize: 12, fontWeight: "700", color: n.color }}>
                          {n.link.includes("/live/") ? "Tap to Join Session →" : "Tap to View Course →"}
                        </Text>
                      </View>
                    )}
                  </View>
                  {!isRead && (
                    <View style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: n.color,
                      marginTop: 4,
                      flexShrink: 0,
                    }} />
                  )}
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
