import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator, Animated, Image, Pressable, ScrollView,
  StyleSheet, Text, View, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiFetch, apiPost, API_BASE } from "@/lib/api";
import { useApp } from "@/context/AppContext";

interface Question {
  id: string; subjectId: string; questionText: string;
  options: string[]; correctIndex: number; explanation?: string;
  difficulty: string; imageUrl?: string | null;
}

const DIFF_COLOR: Record<string, string> = { easy: "#22c55e", medium: "#f59e0b", hard: "#ef4444" };

export default function PracticeMode() {
  const { subjectId, subjectName, mode, subCatId, subCatName } = useLocalSearchParams<{ subjectId: string; subjectName: string; mode: string; subCatId?: string; subCatName?: string }>();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { user } = useApp();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set());
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(1));

  const load = useCallback(async () => {
    if (!subjectId) return;
    try {
      const params = new URLSearchParams({ subjectId, limit: "100" });
      if (subCatId) params.set("subCategoryId", subCatId);
      const data = await apiFetch<{ questions: Question[] }>(`/api/qbank/questions?${params}`);
      const qs = data.questions ?? [];
      const shuffled = mode === "random" ? qs.sort(() => Math.random() - 0.5).slice(0, 10) : qs;
      setQuestions(shuffled);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [subjectId, subCatId, mode]);

  useEffect(() => { load(); }, [load]);

  const current = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;

  const animateTransition = (fn: () => void) => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
      fn();
      setSelected(null); setShowExplanation(false);
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
  };

  const handleAnswer = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    setShowExplanation(true);
    if (current) setAnswers(prev => ({ ...prev, [current.id]: idx }));
  };

  const next = () => {
    if (isLast) { submitResults(); return; }
    animateTransition(() => setCurrentIndex(i => i + 1));
  };

  const prev = () => {
    if (currentIndex === 0) return;
    animateTransition(() => setCurrentIndex(i => i - 1));
  };

  const submitResults = async () => {
    setFinished(true);
    const correctCount = Object.entries(answers).filter(([qid, ans]) => {
      const q = questions.find(q => q.id === qid);
      return q && ans === q.correctIndex;
    }).length;
    try {
      await apiPost("/api/qbank/attempts", {
        userId: user?.id ?? 0, subjectId, mode: mode || "practice",
        answers, totalQuestions: questions.length, correctCount, timeTaken: 0,
      });
    } catch { /* ignore */ }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 16,
      backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    backBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary + "20", alignItems: "center", justifyContent: "center", flexShrink: 0 },
    backArrow: { fontSize: 24, fontWeight: "700", color: colors.primary, lineHeight: 28, marginLeft: -1 },
    headerTitle: { flex: 1, fontSize: 15, fontWeight: "800", color: colors.cardForeground },
    progress: { fontSize: 13, color: colors.mutedForeground, fontWeight: "600" },
    bookmarkBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" },
    bookmarkIcon: { fontSize: 16 },
    progressBarBg: { height: 4, backgroundColor: colors.muted, borderRadius: 2, marginTop: 12 },
    progressBarFill: { height: 4, backgroundColor: colors.primary, borderRadius: 2 },
    scroll: { flex: 1, padding: 20 },
    diffBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, marginBottom: 12 },
    diffText: { fontSize: 11, fontWeight: "700", color: "#fff" },
    questionImage: { width: "100%", aspectRatio: 4 / 3, borderRadius: 10, marginBottom: 14, backgroundColor: colors.muted },
    questionText: { fontSize: 17, fontWeight: "700", color: colors.cardForeground, lineHeight: 26, marginBottom: 20 },
    optionBtn: {
      borderRadius: 12, borderWidth: 2, padding: 14, marginBottom: 10,
      flexDirection: "row", alignItems: "center", gap: 12,
    },
    optionLetter: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
    optionLetterText: { fontSize: 13, fontWeight: "800" },
    optionText: { flex: 1, fontSize: 14, lineHeight: 20 },
    explanationBox: { marginTop: 16, borderRadius: 12, padding: 14, backgroundColor: colors.muted + "60" },
    explanationLabel: { fontSize: 12, fontWeight: "700", color: colors.primary, marginBottom: 4 },
    explanationText: { fontSize: 13, color: colors.cardForeground, lineHeight: 20 },
    navRow: { flexDirection: "row", padding: 20, gap: 12, paddingBottom: Platform.OS === "web" ? 20 : Math.max(insets.bottom, 20) },
    navBtn: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: "center", borderWidth: 2 },
    navBtnText: { fontSize: 14, fontWeight: "700" },
    resultWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30 },
    resultEmoji: { fontSize: 56, marginBottom: 16 },
    resultTitle: { fontSize: 24, fontWeight: "800", color: colors.cardForeground, marginBottom: 8 },
    resultScore: { fontSize: 18, color: colors.primary, fontWeight: "700", marginBottom: 20 },
    resultText: { fontSize: 14, color: colors.mutedForeground, textAlign: "center", lineHeight: 22 },
    doneBtn: { marginTop: 28, backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 40, paddingVertical: 14 },
    doneBtnText: { fontSize: 16, fontWeight: "800", color: colors.primaryForeground },
  });

  if (loading) {
    return <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (questions.length === 0) {
    return (
      <View style={[s.container, { alignItems: "center", justifyContent: "center", padding: 30 }]}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>📭</Text>
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.cardForeground }}>No questions yet</Text>
        <Pressable style={[s.doneBtn, { marginTop: 20 }]} onPress={() => router.back()}>
          <Text style={s.doneBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  if (finished) {
    const correctCount = Object.entries(answers).filter(([qid, ans]) => {
      const q = questions.find(q => q.id === qid);
      return q && ans === q.correctIndex;
    }).length;
    const pct = Math.round((correctCount / questions.length) * 100);
    const emoji = pct >= 80 ? "🎉" : pct >= 50 ? "👍" : "💪";
    return (
      <View style={s.container}>
        <View style={[s.header, { paddingTop: insets.top + 12 }]}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.cardForeground }}>Session Complete!</Text>
        </View>
        <View style={s.resultWrap}>
          <Text style={s.resultEmoji}>{emoji}</Text>
          <Text style={s.resultTitle}>Practice Done!</Text>
          <Text style={s.resultScore}>{correctCount} / {questions.length} Correct</Text>
          <Text style={{ fontSize: 28, fontWeight: "800", color: pct >= 70 ? "#22c55e" : pct >= 40 ? "#f59e0b" : "#ef4444", marginBottom: 12 }}>{pct}%</Text>
          <Text style={s.resultText}>Keep practicing to improve your score.{"\n"}Every attempt makes you stronger!</Text>
          <Pressable style={s.doneBtn} onPress={() => router.back()}>
            <Text style={s.doneBtnText}>Back to Subject</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!current) return null;

  const getOptionStyle = (i: number) => {
    if (selected === null) return { borderColor: colors.border, backgroundColor: colors.card };
    if (i === current.correctIndex) return { borderColor: "#22c55e", backgroundColor: "#22c55e15" };
    if (i === selected && i !== current.correctIndex) return { borderColor: "#ef4444", backgroundColor: "#ef444415" };
    return { borderColor: colors.border, backgroundColor: colors.card };
  };
  const getLetterStyle = (i: number) => {
    if (selected === null) return { backgroundColor: colors.muted };
    if (i === current.correctIndex) return { backgroundColor: "#22c55e" };
    if (i === selected && i !== current.correctIndex) return { backgroundColor: "#ef4444" };
    return { backgroundColor: colors.muted };
  };
  const getLetterTextColor = (i: number) => {
    if (selected !== null && (i === current.correctIndex || i === selected)) return "#fff";
    return colors.mutedForeground;
  };

  const progressPct = ((currentIndex + 1) / questions.length) * 100;

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <Pressable style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backArrow}>‹</Text>
          </Pressable>
          <Text style={s.headerTitle} numberOfLines={1}>{subCatName || subjectName || "Practice"}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <Pressable style={s.bookmarkBtn} onPress={() => { const bm = new Set(bookmarked); bm.has(current.id) ? bm.delete(current.id) : bm.add(current.id); setBookmarked(bm); }}>
              <Text style={[s.bookmarkIcon, { color: bookmarked.has(current.id) ? colors.primary : colors.mutedForeground }]}>
                {bookmarked.has(current.id) ? "🔖" : "🔖"}
              </Text>
            </Pressable>
            <Text style={s.progress}>{currentIndex + 1}/{questions.length}</Text>
          </View>
        </View>
        <View style={s.progressBarBg}>
          <View style={[s.progressBarFill, { width: `${progressPct}%` as unknown as number }]} />
        </View>
      </View>

      <Animated.ScrollView style={[s.scroll, { opacity: fadeAnim }]} showsVerticalScrollIndicator={false}>
        {current.difficulty && (
          <View style={[s.diffBadge, { backgroundColor: DIFF_COLOR[current.difficulty] ?? "#6366f1" }]}>
            <Text style={s.diffText}>{current.difficulty.toUpperCase()}</Text>
          </View>
        )}
        {current.imageUrl && (
          <Image
            source={{ uri: current.imageUrl }}
            style={s.questionImage}
            resizeMode="contain"
            accessibilityLabel="Question image"
          />
        )}
        <Text style={s.questionText}>{current.questionText}</Text>
        {current.options.map((opt, i) => (
          <Pressable key={i} style={[s.optionBtn, getOptionStyle(i)]} onPress={() => handleAnswer(i)}>
            <View style={[s.optionLetter, getLetterStyle(i)]}>
              <Text style={[s.optionLetterText, { color: getLetterTextColor(i) }]}>{String.fromCharCode(65 + i)}</Text>
            </View>
            <Text style={[s.optionText, { color: colors.cardForeground }]}>{opt}</Text>
            {selected !== null && i === current.correctIndex && <Text style={{ fontSize: 18, color: "#22c55e", fontWeight: "700" }}>✓</Text>}
            {selected !== null && i === selected && i !== current.correctIndex && <Text style={{ fontSize: 18, color: "#ef4444", fontWeight: "700" }}>✕</Text>}
          </Pressable>
        ))}
        {showExplanation && current.explanation && (
          <View style={s.explanationBox}>
            <Text style={s.explanationLabel}>💡 Explanation</Text>
            <Text style={s.explanationText}>{current.explanation}</Text>
          </View>
        )}
        <View style={{ height: 20 }} />
      </Animated.ScrollView>

      <View style={s.navRow}>
        <Pressable style={[s.navBtn, { borderColor: colors.border, opacity: currentIndex === 0 ? 0.4 : 1 }]} onPress={prev} disabled={currentIndex === 0}>
          <Text style={[s.navBtnText, { color: colors.cardForeground }]}>← Prev</Text>
        </Pressable>
        <Pressable style={[s.navBtn, { borderColor: colors.primary, backgroundColor: colors.primary }]} onPress={next}>
          <Text style={[s.navBtnText, { color: colors.primaryForeground }]}>{isLast ? "Finish ✓" : "Next →"}</Text>
        </Pressable>
      </View>
    </View>
  );
}
