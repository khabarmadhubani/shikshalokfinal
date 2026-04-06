import { router } from "expo-router";
import React, { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator, Platform, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

interface Subject {
  id: string; name: string; icon: string; description?: string;
  color: string; totalQuestions: number; status: string;
}

export default function QBankHome() {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ subjects: Subject[] }>("/api/qbank/subjects");
      setSubjects(data.subjects ?? []);
    } catch { /* ignore */ } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 20,
      backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    backBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
    backText: { fontSize: 14, color: colors.primary, fontWeight: "600" },
    title: { fontSize: 26, fontWeight: "800", color: colors.cardForeground },
    subtitle: { fontSize: 13, color: colors.mutedForeground, marginTop: 4 },
    grid: { padding: 16, flexDirection: "row", flexWrap: "wrap", gap: 12 },
    card: {
      width: "47%", borderRadius: 16, padding: 16, backgroundColor: colors.card,
      borderWidth: 1, borderColor: colors.border,
    },
    iconBg: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 10 },
    emoji: { fontSize: 24 },
    cardName: { fontSize: 15, fontWeight: "700", color: colors.cardForeground },
    cardCount: { fontSize: 12, color: colors.mutedForeground, marginTop: 2 },
    cardDesc: { fontSize: 11, color: colors.mutedForeground, marginTop: 4 },
    emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },
    emptyIcon: { fontSize: 48, marginBottom: 12 },
    emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.cardForeground },
    emptyText: { fontSize: 13, color: colors.mutedForeground, marginTop: 4, textAlign: "center", paddingHorizontal: 30 },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Text style={{ fontSize: 20, fontWeight: "700", color: colors.primary, lineHeight: 22 }}>‹</Text>
          <Text style={s.backText}>Back</Text>
        </Pressable>
        <Text style={s.title}>📚 Question Bank</Text>
        <Text style={s.subtitle}>Practice by subject or take a timed quiz</Text>
      </View>

      {loading ? (
        <View style={s.emptyWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : subjects.length === 0 ? (
        <View style={s.emptyWrap}>
          <Text style={s.emptyIcon}>📭</Text>
          <Text style={s.emptyTitle}>No subjects yet</Text>
          <Text style={s.emptyText}>Ask your admin to add subjects and questions.</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[s.grid, { paddingBottom: Platform.OS === "web" ? 40 : 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          {subjects.map(sub => (
            <Pressable key={sub.id} style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]} onPress={() => router.push({ pathname: "/qbank/[subjectId]", params: { subjectId: sub.id, subjectName: sub.name } } as never)}>
              <View style={[s.iconBg, { backgroundColor: (sub.color || "#6366f1") + "20" }]}>
                <Text style={s.emoji}>{sub.icon || "📚"}</Text>
              </View>
              <Text style={s.cardName}>{sub.name}</Text>
              <Text style={s.cardCount}>{sub.totalQuestions} questions</Text>
              {sub.description ? <Text style={s.cardDesc} numberOfLines={2}>{sub.description}</Text> : null}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
