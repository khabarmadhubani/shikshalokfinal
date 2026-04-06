import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator, Platform, Pressable, ScrollView,
  StyleSheet, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

interface SubCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  description?: string;
  totalQuestions: number;
  status: string;
}

export default function SubjectDetail() {
  const { subjectId, subjectName, subjectIcon, subjectColor } =
    useLocalSearchParams<{ subjectId: string; subjectName: string; subjectIcon?: string; subjectColor?: string }>();

  const insets = useSafeAreaInsets();
  const colors = useColors();

  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [loading,       setLoading]       = useState(true);

  const accentColor = subjectColor ?? colors.primary;

  const load = useCallback(async () => {
    if (!subjectId) return;
    try {
      const scRes = await apiFetch<{ subCategories: SubCategory[] }>(`/api/qbank/sub-categories?subjectId=${subjectId}`);
      setSubCategories((scRes.subCategories ?? []).filter(sc => sc.status !== "archived"));
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [subjectId]);

  useEffect(() => { load(); }, [load]);

  const goToPractice = (subCatId: string, subCatName: string) => {
    router.push({
      pathname: "/qbank/practice/[subjectId]",
      params: { subjectId, subjectName, mode: "practice", subCatId, subCatName },
    } as never);
  };

  const s = StyleSheet.create({
    container:  { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 14,
      backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
      flexDirection: "row", alignItems: "center", gap: 10,
    },
    backBtn:    { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary + "20", alignItems: "center", justifyContent: "center" },
    backArrow:  { fontSize: 26, fontWeight: "700", color: colors.primary, lineHeight: 30, marginTop: -2 },
    subjectIconWrap: {
      width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center",
    },
    subjectIconText: { fontSize: 20 },
    headerText: { flex: 1 },
    title:      { fontSize: 16, fontWeight: "800", color: colors.cardForeground, lineHeight: 20 },
    subtitle:   { fontSize: 12, color: colors.mutedForeground, marginTop: 1 },
    scroll:     { flex: 1, padding: 16 },
    section:    { marginBottom: 24 },

    /* Sub-category card — horizontal list item */
    scCard: {
      backgroundColor: colors.card, borderRadius: 16, padding: 16,
      marginBottom: 10, borderWidth: 1, borderColor: colors.border,
      flexDirection: "row", alignItems: "center", gap: 12,
    },
    scIconWrap: {
      width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center",
    },
    scIcon:     { fontSize: 22 },
    scInfo:     { flex: 1 },
    scName:     { fontSize: 15, fontWeight: "700", color: colors.cardForeground },
    scDesc:     { fontSize: 12, color: colors.mutedForeground, marginTop: 2 },
    scMeta:     { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 5 },
    scPill: {
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
      backgroundColor: colors.muted,
    },
    scPillText: { fontSize: 11, fontWeight: "600", color: colors.mutedForeground },
    scChevron:  { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" },
    scChevronText: { fontSize: 18, fontWeight: "700", color: colors.mutedForeground, lineHeight: 24, marginLeft: 1 },

    emptyText: { fontSize: 13, color: colors.mutedForeground, textAlign: "center", marginTop: 8 },
  });

  if (loading) {
    return (
      <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backArrow}>‹</Text>
        </Pressable>
        <View style={[s.subjectIconWrap, { backgroundColor: accentColor + "22" }]}>
          <Text style={s.subjectIconText}>{subjectIcon ?? "📚"}</Text>
        </View>
        <View style={s.headerText}>
          <Text style={s.title} numberOfLines={1}>{subjectName}</Text>
          <Text style={s.subtitle}>Question Bank</Text>
        </View>
      </View>

      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 40 : 80 }}
      >
        {/* ── Sub-Categories ── */}
        {subCategories.length > 0 && (
          <View style={s.section}>
            {subCategories.map(sc => (
              <Pressable
                key={sc.id}
                style={({ pressed }) => [s.scCard, pressed && { opacity: 0.75 }]}
                onPress={() => goToPractice(sc.id, sc.name)}
              >
                <View style={[s.scIconWrap, { backgroundColor: sc.color + "22" }]}>
                  <Text style={s.scIcon}>{sc.icon}</Text>
                </View>
                <View style={s.scInfo}>
                  <Text style={s.scName}>{sc.name}</Text>
                  {sc.description ? (
                    <Text style={s.scDesc} numberOfLines={1}>{sc.description}</Text>
                  ) : null}
                  {sc.totalQuestions > 0 && (
                    <View style={s.scMeta}>
                      <View style={s.scPill}>
                        <Text style={s.scPillText}>{sc.totalQuestions} {sc.totalQuestions === 1 ? "question" : "questions"}</Text>
                      </View>
                    </View>
                  )}
                </View>
                <View style={s.scChevron}><Text style={s.scChevronText}>›</Text></View>
              </Pressable>
            ))}
          </View>
        )}

        {subCategories.length === 0 && (
          <Text style={s.emptyText}>No sub-categories added to this subject yet.</Text>
        )}
      </ScrollView>
    </View>
  );
}
