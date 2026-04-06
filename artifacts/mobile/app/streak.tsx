import { router } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const MILESTONES = [
  { id: "1", title: "First Spark", days: 1, icon: "🔥", color: "#FF6B2B" },
  { id: "2", title: "7-Day Warrior", days: 7, icon: "⚔️", color: "#FF6B2B" },
  { id: "3", title: "30-Day Champion", days: 30, icon: "🏆", color: "#FFD700" },
  { id: "4", title: "60-Day Master", days: 60, icon: "💎", color: "#06b6d4" },
  { id: "5", title: "100-Day Legend", days: 100, icon: "👑", color: "#9B8DFF" },
  { id: "6", title: "365-Day Immortal", days: 365, icon: "🌟", color: "#FF4E8D" },
];

export default function StreakScreen() {
  const colors = useColors();
  const { user, dailyProgress, dailyGoal } = useApp();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const streakDays = user?.streakDays ?? 0;
  const xp = user?.xp ?? 0;
  const level = user?.level ?? 1;

  const today = new Date().getDay();
  const todayIdx = today === 0 ? 6 : today - 1;

  const last7Active = Array.from({ length: 7 }, (_, i) => {
    const dayOffset = 6 - i;
    const dayIdx = (todayIdx - dayOffset + 7) % 7;
    const isActive = dayOffset < streakDays;
    return { dayLabel: SHORT_DAYS[dayIdx], active: isActive, isToday: dayOffset === 0 };
  });

  const goalPct = dailyGoal > 0 ? Math.min((dailyProgress / dailyGoal) * 100, 100) : 0;
  const goalDone = dailyProgress >= dailyGoal;

  const earned = MILESTONES.filter(m => streakDays >= m.days);
  const nextMilestone = MILESTONES.find(m => streakDays < m.days);
  const nextDaysNeeded = nextMilestone ? nextMilestone.days - streakDays : 0;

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
    streakCard: {
      backgroundColor: colors.streak + "15",
      borderRadius: colors.radius * 1.5,
      padding: 24,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.streak + "40",
      marginBottom: 20,
    },
    streakNum: { fontSize: 72, fontWeight: "900", color: colors.streak, lineHeight: 80 },
    streakLabel: { fontSize: 16, fontWeight: "700", color: colors.foreground, marginBottom: 4 },
    streakSub: { fontSize: 13, color: colors.mutedForeground },
    nextCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.primary + "10",
      borderRadius: colors.radius,
      padding: 12,
      marginTop: 12,
      borderWidth: 1,
      borderColor: colors.primary + "25",
    },
    nextText: { fontSize: 13, color: colors.primary, fontWeight: "600", flex: 1 },
    weekRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dayItem: { alignItems: "center", gap: 8 },
    dayLabel: { fontSize: 11, fontWeight: "600" },
    dayCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    section: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.foreground, marginBottom: 12 },
    goalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    goalLabel: { fontSize: 14, color: colors.foreground },
    goalVal: { fontSize: 14, fontWeight: "700", color: goalDone ? colors.success : colors.primary },
    goalBar: { height: 10, backgroundColor: colors.muted, borderRadius: 5, overflow: "hidden" },
    goalFill: { height: "100%", borderRadius: 5 },
    statsRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
    statBox: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    statVal: { fontSize: 22, fontWeight: "900", color: colors.foreground },
    statLabel: { fontSize: 11, color: colors.mutedForeground, marginTop: 2 },
    achievementCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    achieveIcon: {
      width: 50,
      height: 50,
      borderRadius: 25,
      alignItems: "center",
      justifyContent: "center",
    },
    achieveTitle: { fontSize: 15, fontWeight: "700", color: colors.foreground },
    achieveSub: { fontSize: 12, color: colors.mutedForeground },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 50 },
    badgeText: { fontSize: 12, fontWeight: "700" },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={{ paddingRight: 4 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground }}>←</Text>
        </Pressable>
        <Text style={s.title}>Streak & Goals</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.streakCard}>
          <Text style={s.streakNum}>{streakDays}</Text>
          <Text style={s.streakLabel}>Day Streak 🔥</Text>
          <Text style={s.streakSub}>
            {streakDays === 0
              ? "Start studying today to begin your streak!"
              : streakDays >= 30
              ? "Incredible dedication! You're a legend!"
              : streakDays >= 7
              ? "You're on fire! Keep the momentum going!"
              : "Great start! Keep studying daily!"}
          </Text>
          {nextMilestone && (
            <View style={s.nextCard}>
              <Text style={{ fontSize: 20 }}>{nextMilestone.icon}</Text>
              <Text style={s.nextText}>
                {nextDaysNeeded} more {nextDaysNeeded === 1 ? "day" : "days"} to unlock "{nextMilestone.title}"
              </Text>
            </View>
          )}
        </View>

        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={[s.statVal, { color: colors.gold }]}>{xp.toLocaleString()}</Text>
            <Text style={s.statLabel}>Total XP</Text>
          </View>
          <View style={s.statBox}>
            <Text style={[s.statVal, { color: colors.primary }]}>Lv {level}</Text>
            <Text style={s.statLabel}>Level</Text>
          </View>
        </View>

        <View style={s.weekRow}>
          {last7Active.map((d, i) => (
            <View key={i} style={s.dayItem}>
              <Text style={[s.dayLabel, { color: d.isToday ? colors.primary : colors.mutedForeground }]}>
                {d.dayLabel}
              </Text>
              <View style={[s.dayCircle, {
                backgroundColor: d.active
                  ? colors.streak
                  : d.isToday
                  ? colors.streak + "30"
                  : colors.muted,
              }]}>
                {d.active && <Text style={{ fontSize: 14, color: "white" }}>✓</Text>}
                {d.isToday && !d.active && <Text style={{ fontSize: 12, color: colors.streak, fontWeight: "900" }}>•</Text>}
              </View>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Daily Goal</Text>
          <View style={s.goalRow}>
            <Text style={s.goalLabel}>Study Time</Text>
            <Text style={s.goalVal}>{dailyProgress}/{dailyGoal} min {goalDone ? "✓" : ""}</Text>
          </View>
          <View style={s.goalBar}>
            <View style={[s.goalFill, {
              width: `${goalPct}%`,
              backgroundColor: goalDone ? colors.success : colors.primary,
            }]} />
          </View>
          <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 8 }}>
            {goalDone
              ? "Goal complete! Great work today! 🎉"
              : `${dailyGoal - dailyProgress} minutes remaining to hit your daily goal`}
          </Text>
        </View>

        <Text style={[s.sectionTitle, { marginBottom: 12 }]}>Achievements</Text>
        {MILESTONES.map((m) => {
          const isEarned = streakDays >= m.days;
          const pct = isEarned ? 100 : Math.round((streakDays / m.days) * 100);
          return (
            <View key={m.id} style={[s.achievementCard, isEarned && { borderColor: m.color + "50" }]}>
              <View style={[s.achieveIcon, { backgroundColor: isEarned ? m.color + "20" : colors.muted + "80" }]}>
                <Text style={{ fontSize: 22 }}>{isEarned ? m.icon : "🔒"}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.achieveTitle, !isEarned && { color: colors.mutedForeground }]}>{m.title}</Text>
                <Text style={s.achieveSub}>
                  {isEarned ? `Earned at ${m.days} days` : `${m.days - streakDays} days remaining (${pct}%)`}
                </Text>
                {!isEarned && (
                  <View style={{ height: 4, backgroundColor: colors.muted, borderRadius: 2, marginTop: 6, overflow: "hidden" }}>
                    <View style={{ height: "100%", width: `${pct}%`, backgroundColor: m.color, borderRadius: 2 }} />
                  </View>
                )}
              </View>
              <View style={[s.badge, { backgroundColor: isEarned ? m.color + "20" : colors.muted }]}>
                <Text style={[s.badgeText, { color: isEarned ? m.color : colors.mutedForeground }]}>
                  {isEarned ? "Earned" : "Locked"}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
