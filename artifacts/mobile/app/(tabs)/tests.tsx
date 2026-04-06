import { AnimatedTabScreen } from "@/components/AnimatedTabScreen";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState as RNAppState,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { PageHero } from "@/components/PageHero";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

interface ApiTest {
  id: string;
  title: string;
  subject: string;
  questionCount: number;
  duration: number;
  difficulty: "easy" | "medium" | "hard";
  negativeMarking: boolean;
  maxScore: number;
  attemptedBy: number;
  avgScore: number;
  status: string;
  createdAt: string;
}

interface ApiTestsResponse {
  tests: ApiTest[];
  total: number;
}

const FALLBACK_TESTS: ApiTest[] = [
  {
    id: "t1",
    title: "JEE Mains Full Mock Test 1",
    subject: "All Subjects",
    questionCount: 90,
    duration: 180,
    difficulty: "hard",
    negativeMarking: true,
    maxScore: 300,
    attemptedBy: 12400,
    avgScore: 145,
    status: "active",
    createdAt: "",
  },
  {
    id: "t2",
    title: "Mathematics Chapter Test - Calculus",
    subject: "Mathematics",
    questionCount: 30,
    duration: 60,
    difficulty: "medium",
    negativeMarking: true,
    maxScore: 120,
    attemptedBy: 8900,
    avgScore: 78,
    status: "active",
    createdAt: "",
  },
  {
    id: "t3",
    title: "NEET Biology Quick Quiz",
    subject: "Biology",
    questionCount: 45,
    duration: 45,
    difficulty: "easy",
    negativeMarking: false,
    maxScore: 180,
    attemptedBy: 6200,
    avgScore: 130,
    status: "active",
    createdAt: "",
  },
  {
    id: "t4",
    title: "Physics Electromagnetism Test",
    subject: "Physics",
    questionCount: 25,
    duration: 30,
    difficulty: "hard",
    negativeMarking: true,
    maxScore: 100,
    attemptedBy: 4800,
    avgScore: 52,
    status: "active",
    createdAt: "",
  },
];

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "#22c55e",
  medium: "#f59e0b",
  hard: "#ef4444",
};

const POLL_MS = 30_000;

export default function TestsScreen() {
  const colors = useColors();
  const { appSettings } = useApp();
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [tests, setTests] = useState<ApiTest[]>(FALLBACK_TESTS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMounted = useRef(true);

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const pageCfg = useMemo(() => {
    try { return JSON.parse(appSettings.pageConfigs)?.tests ?? {}; } catch { return {}; }
  }, [appSettings.pageConfigs]);
  const pageBg = pageCfg.bgColor || colors.background;
  const pageText = pageCfg.textColor || colors.foreground;

  const fetchTests = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const data = await apiFetch<ApiTestsResponse>("/api/tests");
      if (isMounted.current && data.tests.length > 0) {
        setTests(data.tests);
      }
    } catch {
    } finally {
      if (showSpinner && isMounted.current) setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTests(false);
    setRefreshing(false);
  }, [fetchTests]);

  useEffect(() => {
    isMounted.current = true;
    fetchTests(true);
    pollRef.current = setInterval(() => fetchTests(false), POLL_MS);
    const sub = RNAppState.addEventListener("change", (next) => {
      if (next === "active") fetchTests(false);
    });
    return () => {
      isMounted.current = false;
      if (pollRef.current) clearInterval(pollRef.current);
      sub.remove();
    };
  }, [fetchTests]);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: pageBg },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 16,
      backgroundColor: pageBg,
    },
    title: {
      fontSize: 26,
      fontWeight: "900",
      color: pageText,
      marginBottom: 4,
    },
    subtitle: {
      fontSize: 13,
      color: colors.mutedForeground,
    },
    leaderboardBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.gold + "18",
      borderRadius: colors.radius,
      paddingHorizontal: 16,
      paddingVertical: 12,
      marginTop: 16,
      borderWidth: 1,
      borderColor: colors.gold + "40",
    },
    leaderboardText: {
      flex: 1,
      fontSize: 15,
      fontWeight: "700",
      color: colors.foreground,
    },
    content: { paddingHorizontal: 20 },
    filterRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
    },
    filter: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 50,
      borderWidth: 1.5,
    },
    filterText: {
      fontSize: 13,
      fontWeight: "600",
    },
    testCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    cardTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.foreground,
      flex: 1,
      lineHeight: 21,
    },
    diffBadge: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 50,
      marginLeft: 8,
    },
    diffText: {
      fontSize: 11,
      fontWeight: "700",
      color: "white",
      textTransform: "capitalize",
    },
    statsRow: {
      flexDirection: "row",
      gap: 16,
      marginBottom: 12,
    },
    stat: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    statText: {
      fontSize: 12,
      color: colors.mutedForeground,
    },
    bottomRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    negMark: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    negText: {
      fontSize: 11,
      color: colors.warning,
      fontWeight: "600",
    },
    avgScore: {
      fontSize: 11,
      color: colors.mutedForeground,
    },
    startBtn: {
      backgroundColor: colors.primary,
      paddingHorizontal: 20,
      paddingVertical: 9,
      borderRadius: colors.radius,
    },
    startText: {
      color: colors.primaryForeground,
      fontWeight: "700",
      fontSize: 13,
    },
  });

  const filters = ["All", "Easy", "Medium", "Hard"];

  const activeTests = tests.filter((t) => t.status !== "archived");
  const filtered = selectedFilter === "All"
    ? activeTests
    : activeTests.filter((t) => t.difficulty === selectedFilter.toLowerCase());

  return (
    <AnimatedTabScreen>
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Mock Tests</Text>
        <Text style={s.subtitle}>Test your knowledge and track progress</Text>
        {appSettings.showLeaderboard && (
          <Pressable style={s.leaderboardBtn} onPress={() => router.push("/leaderboard")}>
            <Text style={s.leaderboardText}>View Leaderboard</Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.mutedForeground }}>›</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[s.content, { paddingBottom: Platform.OS === "web" ? 100 : 120 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <PageHero
          config={pageCfg}
          onCtaPress={pageCfg.heroCourseId ? () => router.push({ pathname: "/course/[id]", params: { id: pageCfg.heroCourseId } }) : undefined}
        />

        <View style={s.filterRow}>
          {filters.map((f) => (
            <Pressable
              key={f}
              style={[
                s.filter,
                {
                  backgroundColor: selectedFilter === f ? colors.primary : colors.card,
                  borderColor: selectedFilter === f ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedFilter(f)}
            >
              <Text
                style={[
                  s.filterText,
                  { color: selectedFilter === f ? colors.primaryForeground : colors.mutedForeground },
                ]}
              >
                {f}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading && filtered.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 40 }}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          filtered.map((test) => (
            <View key={test.id} style={s.testCard}>
              <View style={s.cardTop}>
                <Text style={s.cardTitle}>{test.title}</Text>
                <View style={[s.diffBadge, { backgroundColor: DIFFICULTY_COLORS[test.difficulty] }]}>
                  <Text style={s.diffText}>{test.difficulty}</Text>
                </View>
              </View>
              <View style={s.statsRow}>
                <Text style={s.statText}>{test.questionCount} Qs</Text>
                <Text style={s.statText}>{test.duration} min</Text>
                <Text style={s.statText}>{test.maxScore} marks</Text>
                <Text style={s.statText}>{(test.attemptedBy / 1000).toFixed(1)}k students</Text>
              </View>
              <View style={s.bottomRow}>
                <View>
                  {test.negativeMarking && (
                    <View style={s.negMark}>
                      <Text style={s.negText}>-1/4 Negative Marking</Text>
                    </View>
                  )}
                  <Text style={s.avgScore}>Avg Score: {test.avgScore}/{test.maxScore}</Text>
                </View>
                <Pressable style={s.startBtn} onPress={() => router.push({ pathname: "/test/[id]", params: { id: test.id } })}>
                  <Text style={s.startText}>Start Test</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
    </AnimatedTabScreen>
  );
}
