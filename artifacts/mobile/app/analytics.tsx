import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

interface Enrollment {
  id: string;
  courseId: number;
  courseTitle: string;
  paidAmount: number;
  createdAt: string;
}

const PALETTE = ["#5C4EFF", "#FF6B2B", "#00B896", "#FF4E8D", "#F59E0B", "#22c55e", "#ef4444", "#06b6d4"];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export default function AnalyticsScreen() {
  const colors = useColors();
  const { user, courses } = useApp();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) { setLoading(false); return; }
    fetch(`${API_BASE}/api/enrollments?userId=${user.id}`)
      .then(r => r.json())
      .then((data: unknown) => {
        const list = Array.isArray(data) ? data : (data as { enrollments?: Enrollment[] }).enrollments ?? [];
        setEnrollments(list as Enrollment[]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  const streak = user?.streakDays ?? 0;
  const xp = user?.xp ?? 0;
  const level = user?.level ?? 1;
  const lessonsCompleted = user?.completedLessons?.length ?? 0;
  const coursesEnrolled = enrollments.length;

  const xpForLevel = (l: number) => l * 1000;
  const xpProgress = xp % 1000;
  const xpNeeded = 1000;
  const xpPct = Math.min((xpProgress / xpNeeded) * 100, 100);

  const streakWeek = Array.from({ length: 7 }, (_, i) => {
    const daysAgo = 6 - i;
    return daysAgo < streak;
  });

  const enrolledCourses = enrollments.map((e, i) => {
    const course = courses.find(c => String(c.id) === String(e.courseId));
    const completed = user?.completedLessons?.filter(l => l.startsWith(`${e.courseId}-`)).length ?? 0;
    return {
      id: e.id,
      title: e.courseTitle || course?.title || "Course",
      completed,
      total: course?.lessonsCount ?? 0,
      color: PALETTE[i % PALETTE.length],
      enrolledAt: e.createdAt,
    };
  });

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    title: { fontSize: 22, fontWeight: "800", color: colors.foreground },
    content: { paddingHorizontal: 20, paddingBottom: Platform.OS === "web" ? 100 : 90 },
    statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 20 },
    statCard: {
      flex: 1,
      minWidth: "45%",
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statVal: { fontSize: 24, fontWeight: "900", marginBottom: 2 },
    statLabel: { fontSize: 12, color: colors.mutedForeground },
    section: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionTitle: { fontSize: 16, fontWeight: "800", color: colors.foreground, marginBottom: 16 },
    weekRow: { flexDirection: "row", gap: 8, justifyContent: "space-between" },
    dayCol: { flex: 1, alignItems: "center", gap: 6 },
    dayDot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
    dayLabel: { fontSize: 11, color: colors.mutedForeground, fontWeight: "600" },
    levelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
    levelLabel: { fontSize: 14, fontWeight: "600", color: colors.foreground },
    levelVal: { fontSize: 14, fontWeight: "700", color: colors.primary },
    progressTrack: { height: 10, backgroundColor: colors.muted, borderRadius: 5, overflow: "hidden" },
    progressFill: { height: "100%", borderRadius: 5 },
    courseRow: { marginBottom: 12 },
    courseTopRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
    courseName: { fontSize: 13, fontWeight: "600", color: colors.foreground, flex: 1, marginRight: 8 },
    coursePct: { fontSize: 13, fontWeight: "700" },
    courseBar: { height: 6, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden" },
    emptyText: { fontSize: 14, color: colors.mutedForeground, textAlign: "center", paddingVertical: 20 },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={{ paddingRight: 4 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground }}>←</Text>
        </Pressable>
        <Text style={s.title}>Performance Analytics</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.statsGrid}>
          {[
            { label: "Total XP", value: xp.toLocaleString(), color: colors.gold },
            { label: "Current Level", value: `Lv ${level}`, color: colors.primary },
            { label: "Day Streak", value: `${streak}d`, color: colors.streak },
            { label: "Lessons Done", value: lessonsCompleted, color: colors.success },
            { label: "Courses Enrolled", value: coursesEnrolled, color: "#06b6d4" },
          ].map((item) => (
            <View key={item.label} style={s.statCard}>
              <Text style={[s.statVal, { color: item.color }]}>{item.value}</Text>
              <Text style={s.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Level Progress</Text>
          <View style={s.levelRow}>
            <Text style={s.levelLabel}>Level {level} → Level {level + 1}</Text>
            <Text style={s.levelVal}>{xpProgress} / {xpNeeded} XP</Text>
          </View>
          <View style={s.progressTrack}>
            <View style={[s.progressFill, { width: `${xpPct}%`, backgroundColor: colors.primary }]} />
          </View>
          <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 6 }}>
            {xpNeeded - xpProgress} XP to reach Level {level + 1}
          </Text>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Last 7 Days Activity</Text>
          <View style={s.weekRow}>
            {DAYS.map((day, i) => {
              const active = streakWeek[i];
              const isToday = i === 6;
              return (
                <View key={i} style={s.dayCol}>
                  <Text style={[s.dayLabel, isToday && { color: colors.primary }]}>{day}</Text>
                  <View style={[
                    s.dayDot,
                    {
                      backgroundColor: active
                        ? colors.streak
                        : isToday
                        ? colors.streak + "30"
                        : colors.muted,
                    },
                  ]}>
                    {active && <Text style={{ fontSize: 14, color: "white" }}>✓</Text>}
                    {isToday && !active && <Text style={{ fontSize: 12, color: colors.streak }}>•</Text>}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Enrolled Courses Progress</Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : enrolledCourses.length === 0 ? (
            <Text style={s.emptyText}>No enrolled courses yet.{"\n"}Start learning to track your progress!</Text>
          ) : (
            enrolledCourses.map((c) => {
              const pct = c.total > 0 ? Math.round((c.completed / c.total) * 100) : 0;
              return (
                <View key={c.id} style={s.courseRow}>
                  <View style={s.courseTopRow}>
                    <Text style={s.courseName} numberOfLines={1}>{c.title}</Text>
                    <Text style={[s.coursePct, { color: c.color }]}>{pct}%</Text>
                  </View>
                  <View style={s.courseBar}>
                    <View style={[{ height: "100%", borderRadius: 3, backgroundColor: c.color, width: `${pct}%` }]} />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}
