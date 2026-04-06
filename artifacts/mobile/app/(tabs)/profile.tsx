import { AnimatedTabScreen } from "@/components/AnimatedTabScreen";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageHero } from "@/components/PageHero";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE, apiFetch } from "@/lib/api";

const ALL_MENU_ITEMS = [
  { label: "Edit Profile", route: "/edit-profile", feature: null, highlight: true },
  { label: "Performance Analytics", route: "/analytics", feature: null, highlight: false },
  { label: "Leaderboard", route: "/leaderboard", feature: "showLeaderboard", highlight: false },
  { label: "AI Doubt Solver", route: "/ai-doubt", feature: "showAiDoubt", highlight: false },
  { label: "Streak & Goals", route: "/streak", feature: null, highlight: false },
  { label: "Notifications", route: "/notifications", feature: null, highlight: false },
  { label: "Privacy & Security", route: "/privacy", feature: null, highlight: false },
  { label: "Help & Support", route: "/help", feature: null, highlight: false },
];

export default function ProfileScreen() {
  const colors = useColors();
  const { user, courses, logout, darkMode, toggleDarkMode, appSettings, updateUser } = useApp();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar ?? null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarUpload = async () => {
    if (!user?.id) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission needed", "Allow access to your photos to upload a profile picture.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) return;
      setUploadingAvatar(true);
      const asset = result.assets[0];
      const fd = new FormData();
      if (Platform.OS === "web") {
        const blob = await fetch(asset.uri).then(r => r.blob());
        fd.append("image", blob, "avatar.jpg");
      } else {
        fd.append("image", { uri: asset.uri, name: "avatar.jpg", type: "image/jpeg" } as unknown as Blob);
      }
      const res = await fetch(`${API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json() as { url: string };
      const url = data.url;
      await fetch(`${API_BASE}/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: url }),
      });
      await updateUser({ avatar: url });
      setAvatarUrl(url);
    } catch (e) {
      Alert.alert("Upload failed", String(e));
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Live enrolled course IDs — fetched directly from the DB on every visit
  const [liveEnrolledIds, setLiveEnrolledIds] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return;
      apiFetch<{ enrollments: Array<{ courseId: number }> }>(`/api/enrollments?userId=${user.id}`)
        .then((data) => {
          const ids = data.enrollments.map((e) => String(e.courseId));
          setLiveEnrolledIds(ids);
        })
        .catch(() => {
          // Fall back to locally-known enrollments
          setLiveEnrolledIds(user?.enrolledCourses ?? []);
        });
    }, [user?.id])
  );

  // Use live DB data; fall back to local state while loading
  const enrolledCourseIds = liveEnrolledIds.length > 0 ? liveEnrolledIds : (user?.enrolledCourses ?? []);
  const myCourses = courses.filter((c) => enrolledCourseIds.includes(c.id));

  const ACCOUNT_ITEMS = ALL_MENU_ITEMS.filter(item => item.highlight);
  const LEARNING_ITEMS = ALL_MENU_ITEMS.filter(item => {
    if (item.highlight) return false;
    if (item.feature === "showLeaderboard") return appSettings.showLeaderboard;
    if (item.feature === "showAiDoubt") return appSettings.showAiDoubt;
    return !["Notifications", "Privacy & Security", "Help & Support"].includes(item.label);
  });
  const SETTINGS_ITEMS = ALL_MENU_ITEMS.filter(item =>
    !item.highlight && ["Notifications", "Privacy & Security", "Help & Support"].includes(item.label)
  );
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const pageCfg = useMemo(() => {
    try { return JSON.parse(appSettings.pageConfigs)?.profile ?? {}; } catch { return {}; }
  }, [appSettings.pageConfigs]);
  const pageBg = pageCfg.bgColor || colors.background;
  const pageText = pageCfg.textColor || colors.foreground;

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const xpForNextLevel = (user?.level || 1) * 250;
  const xpInLevel = (user?.xp || 0) % 250;
  const xpPercent = (xpInLevel / 250) * 100;

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: pageBg },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 20,
      backgroundColor: pageBg,
    },
    headerTitle: {
      fontSize: 26,
      fontWeight: "900",
      color: pageText,
      marginBottom: 20,
    },
    profileCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius * 1.5,
      padding: 20,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    avatarText: {
      fontSize: 32,
      fontWeight: "800",
      color: colors.primaryForeground,
    },
    name: {
      fontSize: 20,
      fontWeight: "800",
      color: colors.foreground,
      marginBottom: 2,
    },
    email: {
      fontSize: 13,
      color: colors.mutedForeground,
      marginBottom: 16,
    },
    statsRow: {
      flexDirection: "row",
      gap: 24,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      width: "100%",
      justifyContent: "center",
    },
    stat: { alignItems: "center" },
    statValue: { fontSize: 20, fontWeight: "800", color: colors.foreground },
    statLabel: { fontSize: 11, color: colors.mutedForeground },
    xpSection: {
      width: "100%",
      marginTop: 14,
      padding: 14,
      backgroundColor: colors.secondary,
      borderRadius: colors.radius,
    },
    xpRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    xpLabel: { fontSize: 12, fontWeight: "600", color: colors.foreground },
    xpVal: { fontSize: 12, color: colors.mutedForeground },
    xpBar: { height: 6, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden" },
    xpFill: { height: "100%", backgroundColor: colors.gold, borderRadius: 3 },
    content: { paddingHorizontal: 20, paddingBottom: Platform.OS === "web" ? 100 : 120 },
    sectionLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.mutedForeground,
      letterSpacing: 0.8,
      marginTop: 24,
      marginBottom: 10,
      textTransform: "uppercase",
    },
    menuItem: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    menuLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.foreground },
    darkModeRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    logoutBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      marginTop: 16,
      padding: 14,
      borderRadius: colors.radius,
      borderWidth: 1.5,
      borderColor: colors.destructive + "40",
      backgroundColor: colors.destructive + "0A",
    },
    logoutText: { fontSize: 15, fontWeight: "700", color: colors.destructive },
    /* course card */
    courseCard: {
      width: 160,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      marginRight: 12,
      overflow: "hidden",
    },
    courseThumbnail: {
      width: "100%",
      height: 90,
    },
    courseCardBody: {
      padding: 10,
    },
    courseCardTitle: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.foreground,
      lineHeight: 17,
      marginBottom: 4,
    },
    courseCardInstructor: {
      fontSize: 11,
      color: colors.mutedForeground,
    },
  });

  return (
    <AnimatedTabScreen>
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Profile</Text>
        <View style={s.profileCard}>
          <Pressable onPress={handleAvatarUpload} style={{ position: "relative", marginBottom: 12 }}>
            <View style={[s.avatar, { marginBottom: 0 }]}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={{ width: 80, height: 80, borderRadius: 40 }} />
              ) : (
                <Text style={s.avatarText}>{user?.name?.charAt(0) || "G"}</Text>
              )}
            </View>
            <View style={{ position: "absolute", bottom: 0, right: 0, backgroundColor: colors.primary, borderRadius: 12, width: 24, height: 24, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 12 }}>{uploadingAvatar ? "⏳" : "📷"}</Text>
            </View>
          </Pressable>
          <Text style={s.name}>{[user?.name, user?.lastName].filter(Boolean).join(" ") || "Guest User"}</Text>
          <Text style={s.email}>{user?.email}</Text>
          {user?.mobile ? <Text style={[s.email, { fontSize: 12, marginTop: 2 }]}>{user.mobile}</Text> : null}
          <View style={s.statsRow}>
            <View style={s.stat}>
              <Text style={s.statValue}>{user?.level || 1}</Text>
              <Text style={s.statLabel}>Level</Text>
            </View>
            <View style={s.stat}>
              <Text style={s.statValue}>{user?.streakDays || 0}</Text>
              <Text style={s.statLabel}>Streak</Text>
            </View>
            <View style={s.stat}>
              <Text style={s.statValue}>{myCourses.length}</Text>
              <Text style={s.statLabel}>Courses</Text>
            </View>
            <View style={s.stat}>
              <Text style={s.statValue}>{user?.completedLessons.length || 0}</Text>
              <Text style={s.statLabel}>Lessons</Text>
            </View>
          </View>
          {user && (
            <View style={s.xpSection}>
              <View style={s.xpRow}>
                <Text style={s.xpLabel}>Level {user.level} Scholar</Text>
                <Text style={s.xpVal}>{user.xp.toLocaleString()} XP</Text>
              </View>
              <View style={s.xpBar}>
                <View style={[s.xpFill, { width: `${xpPercent}%` }]} />
              </View>
            </View>
          )}
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <PageHero
          config={pageCfg}
          onCtaPress={pageCfg.heroCourseId ? () => router.push({ pathname: "/course/[id]", params: { id: pageCfg.heroCourseId } }) : undefined}
        />
        {/* Account */}
        <Text style={s.sectionLabel}>Account</Text>
        {ACCOUNT_ITEMS.map((item) => (
          <Pressable
            key={item.route}
            style={[s.menuItem, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}
            onPress={() => router.push(item.route as any)}
          >
            <Text style={{ fontSize: 18, marginRight: 12 }}>✏️</Text>
            <Text style={[s.menuLabel, { color: colors.primary }]}>{item.label}</Text>
            <Text style={{ fontSize: 16, color: colors.primary }}>›</Text>
          </Pressable>
        ))}

        {/* My Courses */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 10 }}>
          <Text style={[s.sectionLabel, { marginTop: 0, marginBottom: 0 }]}>My Courses</Text>
          {myCourses.length > 0 && (
            <Pressable onPress={() => router.push("/courses" as any)}>
              <Text style={{ fontSize: 12, color: colors.primary, fontWeight: "700" }}>See All</Text>
            </Pressable>
          )}
        </View>

        {myCourses.length === 0 ? (
          <Pressable
            style={{
              backgroundColor: colors.card,
              borderRadius: colors.radius,
              borderWidth: 1,
              borderColor: colors.border,
              borderStyle: "dashed",
              padding: 24,
              alignItems: "center",
              marginBottom: 4,
            }}
            onPress={() => router.push("/courses" as any)}
          >
            <Text style={{ fontSize: 28, marginBottom: 8 }}>📚</Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 4 }}>No courses yet</Text>
            <Text style={{ fontSize: 12, color: colors.mutedForeground, textAlign: "center" }}>
              Enroll in a course and it will appear here.
            </Text>
            <View style={{ marginTop: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.primary, borderRadius: colors.radius }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.primaryForeground }}>Browse Courses</Text>
            </View>
          </Pressable>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, paddingHorizontal: 20 }}>
            {myCourses.map((course) => (
              <Pressable
                key={course.id}
                style={({ pressed }) => [s.courseCard, pressed && { opacity: 0.85 }]}
                onPress={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
              >
                {/* Thumbnail */}
                {course.thumbnail ? (
                  <Image
                    source={{ uri: course.thumbnail.startsWith("/") ? `${API_BASE}${course.thumbnail}` : course.thumbnail }}
                    style={s.courseThumbnail}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[s.courseThumbnail, { backgroundColor: colors.primary + "30", alignItems: "center", justifyContent: "center" }]}>
                    <Text style={{ fontSize: 28 }}>🎓</Text>
                  </View>
                )}

                <View style={s.courseCardBody}>
                  {/* Category badge */}
                  {course.category ? (
                    <View style={{ backgroundColor: colors.primary + "18", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, alignSelf: "flex-start", marginBottom: 6 }}>
                      <Text style={{ fontSize: 9, fontWeight: "700", color: colors.primary, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        {course.category}
                      </Text>
                    </View>
                  ) : null}
                  <Text style={s.courseCardTitle} numberOfLines={2}>{course.title}</Text>
                  <Text style={s.courseCardInstructor} numberOfLines={1}>by {course.instructor}</Text>
                  {/* Rating */}
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 3, marginTop: 6 }}>
                    <Text style={{ fontSize: 10, color: "#FBBF24" }}>★</Text>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: colors.foreground }}>{course.rating}</Text>
                    <Text style={{ fontSize: 10, color: colors.mutedForeground }}>· {course.studentsCount.toLocaleString()}</Text>
                  </View>
                </View>
              </Pressable>
            ))}
            {/* Trailing spacer */}
            <View style={{ width: 4 }} />
          </ScrollView>
        )}

        {/* Other Learning items */}
        {LEARNING_ITEMS.length > 0 && (
          <>
            <Text style={s.sectionLabel}>More</Text>
            {LEARNING_ITEMS.map((item) => (
              <Pressable key={item.route} style={s.menuItem} onPress={() => router.push(item.route as any)}>
                <Text style={s.menuLabel}>{item.label}</Text>
                <Text style={{ fontSize: 16, color: colors.mutedForeground }}>›</Text>
              </Pressable>
            ))}
          </>
        )}

        {/* Settings */}
        <Text style={s.sectionLabel}>Settings</Text>
        <View style={s.darkModeRow}>
          <Text style={s.menuLabel}>Dark Mode</Text>
          <Switch
            value={darkMode}
            onValueChange={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleDarkMode();
            }}
            trackColor={{ false: colors.muted, true: colors.primary + "80" }}
            thumbColor={darkMode ? colors.primary : colors.mutedForeground}
          />
        </View>
        {SETTINGS_ITEMS.map((item) => (
          <Pressable key={item.route} style={s.menuItem} onPress={() => router.push(item.route as any)}>
            <Text style={s.menuLabel}>{item.label}</Text>
            <Text style={{ fontSize: 16, color: colors.mutedForeground }}>›</Text>
          </Pressable>
        ))}

        <Pressable style={s.logoutBtn} onPress={handleLogout}>
          <Text style={s.logoutText}>Log Out</Text>
        </Pressable>
      </ScrollView>
    </View>
    </AnimatedTabScreen>
  );
}
