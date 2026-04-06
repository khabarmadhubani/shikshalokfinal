import { AnimatedTabScreen } from "@/components/AnimatedTabScreen";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageHero } from "@/components/PageHero";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
  description?: string;
  totalQuestions: number;
  status: string;
}

const POLL_MS = 60_000;

export default function QBankScreen() {
  const colors = useColors();
  const { appSettings } = useApp();
  const insets = useSafeAreaInsets();

  const [subjects, setSubjects]   = useState<Subject[]>([]);
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading]       = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const pollRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMounted = useRef(true);

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const pageCfg = useMemo(() => {
    try { return JSON.parse(appSettings.pageConfigs)?.qbank ?? {}; } catch { return {}; }
  }, [appSettings.pageConfigs]);
  const pageBg   = pageCfg.bgColor   || colors.background;
  const pageText = pageCfg.textColor || colors.foreground;

  const fetchData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await apiFetch<{ subjects: Subject[] }>("/api/qbank/subjects");
      if (isMounted.current) setSubjects(res.subjects ?? []);
    } catch {
    } finally {
      if (showSpinner && isMounted.current) setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData(false);
    setRefreshing(false);
  }, [fetchData]);

  useEffect(() => {
    isMounted.current = true;
    fetchData(true);
    pollRef.current = setInterval(() => fetchData(false), POLL_MS);
    return () => {
      isMounted.current = false;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchData]);

  const filtered = useMemo(() => {
    if (!searchText.trim()) return subjects.filter(s => s.status !== "archived");
    const q = searchText.toLowerCase();
    return subjects.filter(s => s.status !== "archived" && s.name.toLowerCase().includes(q));
  }, [subjects, searchText]);

  const openSubject = (s: Subject) => {
    router.push({
      pathname: "/qbank/[subjectId]",
      params: { subjectId: s.id, subjectName: s.name, subjectIcon: s.icon, subjectColor: s.color },
    } as never);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: pageBg },
    header:    { paddingTop: topPad, paddingHorizontal: 20, paddingBottom: 14, backgroundColor: pageBg },
    titleRow:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
    title:     { fontSize: 26, fontWeight: "800", color: pageText, letterSpacing: -0.5 },
    subtitle:  { fontSize: 13, color: colors.mutedForeground, marginTop: 2 },
    searchBox: {
      flexDirection: "row", alignItems: "center", gap: 8,
      backgroundColor: colors.card, borderRadius: 12, borderWidth: 1,
      borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 8,
    },
    searchIcon:  { fontSize: 16 },
    searchInput: { flex: 1, fontSize: 14, color: pageText },
    list:      { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 120 },
    card: {
      backgroundColor: colors.card, borderRadius: 16, padding: 16,
      marginBottom: 12, borderWidth: 1, borderColor: colors.border,
      flexDirection: "row", alignItems: "center", gap: 14,
    },
    iconWrap: {
      width: 52, height: 52, borderRadius: 14,
      alignItems: "center", justifyContent: "center",
    },
    iconText:   { fontSize: 26 },
    info:       { flex: 1 },
    subjectName:{ fontSize: 16, fontWeight: "700", color: colors.foreground },
    desc:       { fontSize: 12, color: colors.mutedForeground, marginTop: 2 },
    metaRow:    { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
    metaPill: {
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
      backgroundColor: colors.muted,
    },
    metaText:   { fontSize: 11, fontWeight: "600", color: colors.mutedForeground },
    chevron:    { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" },
    chevronText:{ fontSize: 20, fontWeight: "700", color: colors.mutedForeground, lineHeight: 26, marginLeft: 1 },
    empty:      { alignItems: "center", paddingTop: 60 },
    emptyIcon:  { fontSize: 48, marginBottom: 12 },
    emptyText:  { fontSize: 16, fontWeight: "600", color: colors.mutedForeground },
    emptySubText: { fontSize: 13, color: colors.mutedForeground, marginTop: 4, textAlign: "center" },
  });

  return (
    <AnimatedTabScreen>
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.titleRow}>
          <View>
            <Text style={s.title}>Question Bank</Text>
            <Text style={s.subtitle}>{subjects.length} subject{subjects.length !== 1 ? "s" : ""} available</Text>
          </View>
        </View>
        <View style={s.searchBox}>
          <Text style={s.searchIcon}>🔍</Text>
          <TextInput
            style={s.searchInput}
            placeholder="Search subjects…"
            placeholderTextColor={colors.mutedForeground}
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText("")}>
              <Text style={{ fontSize: 16, color: colors.mutedForeground }}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Hero banner */}
      {pageCfg.heroEnabled && (
        <PageHero
          config={pageCfg}
          onCtaPress={pageCfg.heroCourseId
            ? () => router.push({ pathname: "/course/[id]", params: { id: pageCfg.heroCourseId } } as never)
            : undefined}
        />
      )}

      {/* Subject list */}
      <ScrollView
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {loading && filtered.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 40 }}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📚</Text>
            <Text style={s.emptyText}>No subjects found</Text>
            <Text style={s.emptySubText}>
              {searchText ? "Try a different search term" : "Check back later"}
            </Text>
          </View>
        ) : (
          filtered.map(subj => (
            <Pressable
              key={subj.id}
              style={({ pressed }) => [s.card, pressed && { opacity: 0.75 }]}
              onPress={() => openSubject(subj)}
            >
              <View style={[s.iconWrap, { backgroundColor: subj.color + "22" }]}>
                <Text style={s.iconText}>{subj.icon}</Text>
              </View>
              <View style={s.info}>
                <Text style={s.subjectName}>{subj.name}</Text>
                {subj.description ? (
                  <Text style={s.desc} numberOfLines={1}>{subj.description}</Text>
                ) : null}
              </View>
              <View style={s.chevron}><Text style={s.chevronText}>›</Text></View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
    </AnimatedTabScreen>
  );
}
