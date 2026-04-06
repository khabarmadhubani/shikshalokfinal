import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  ActivityIndicator, Image, Platform, Pressable, ScrollView,
  StyleSheet, Text, View, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiFetch, apiPost, API_BASE } from "@/lib/api";
import { useApp } from "@/context/AppContext";

interface Question {
  id: string; questionText: string; options: string[];
  correctIndex: number; explanation?: string; difficulty: string; imageUrl?: string | null;
}

function pad2(n: number) { return String(n).padStart(2, "0"); }

export default function QuizMode() {
  const { quizId, quizTitle, timer, subjectId, subjectName } = useLocalSearchParams<{
    quizId: string; quizTitle: string; timer: string; subjectId: string; subjectName: string;
  }>();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { user } = useApp();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(Number(timer ?? 30) * 60);
  const startTime = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    if (!quizId) return;
    try {
      const data = await apiPost<{ questions: Question[] }>("/api/qbank/quiz/start", { quizId });
      setQuestions(data.questions ?? []);
      setTimeLeft(Number(timer ?? 30) * 60);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [quizId, timer]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (loading || submitted) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); handleSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [loading, submitted]);

  const handleSubmit = useCallback(async (auto = false) => {
    if (!auto) {
      const answered = Object.keys(answers).length;
      if (answered < questions.length) {
        Alert.alert("Submit Quiz?", `You have answered ${answered}/${questions.length} questions.`, [
          { text: "Continue", style: "cancel" },
          { text: "Submit", style: "destructive", onPress: () => doSubmit() },
        ]);
        return;
      }
    }
    doSubmit();
  }, [answers, questions.length]);

  const doSubmit = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitted(true);
    const correctCount = Object.entries(answers).filter(([qid, ans]) => {
      const q = questions.find(q => q.id === qid);
      return q && ans === q.correctIndex;
    }).length;
    const timeTaken = Math.floor((Date.now() - startTime.current) / 1000);
    try {
      await apiPost("/api/qbank/attempts", {
        userId: user?.id ?? 0, quizId, subjectId, mode: "quiz",
        answers, totalQuestions: questions.length, correctCount, timeTaken,
      });
    } catch { /* ignore */ }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 14,
      backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
      flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    },
    headerLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1, marginRight: 8 },
    headerTitle: { fontSize: 15, fontWeight: "800", color: colors.cardForeground, flex: 1, flexShrink: 1 },
    timer: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: timeLeft < 60 ? "#ef444415" : colors.muted, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
    timerText: { fontSize: 14, fontWeight: "800", color: timeLeft < 60 ? "#ef4444" : colors.cardForeground, fontVariant: ["tabular-nums"] },
    timerIcon: { fontSize: 13 },
    questionNav: { flexDirection: "row", padding: 12, flexWrap: "wrap", gap: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
    navDot: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2 },
    navDotText: { fontSize: 12, fontWeight: "700" },
    scroll: { flex: 1, padding: 20 },
    questionImage: { width: "100%", aspectRatio: 4 / 3, borderRadius: 10, marginBottom: 14, backgroundColor: colors.muted },
    questionText: { fontSize: 17, fontWeight: "700", color: colors.cardForeground, lineHeight: 26, marginBottom: 20 },
    optionBtn: { borderRadius: 12, borderWidth: 2, padding: 14, marginBottom: 10, flexDirection: "row", alignItems: "center", gap: 12 },
    optionLetter: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
    optionLetterText: { fontSize: 13, fontWeight: "800" },
    optionText: { flex: 1, fontSize: 14, lineHeight: 20 },
    bottomRow: { flexDirection: "row", padding: 16, gap: 10, paddingBottom: Platform.OS === "web" ? 20 : Math.max(insets.bottom, 16) },
    navBtn: { flex: 1, borderRadius: 12, paddingVertical: 13, alignItems: "center", borderWidth: 2 },
    navBtnText: { fontSize: 14, fontWeight: "700" },
    submitBtn: { flex: 1, borderRadius: 12, paddingVertical: 13, alignItems: "center", backgroundColor: "#ef4444" },
    submitText: { fontSize: 14, fontWeight: "700", color: "#fff" },
    resultWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30 },
    resultEmoji: { fontSize: 56, marginBottom: 16 },
    resultTitle: { fontSize: 24, fontWeight: "800", color: colors.cardForeground, marginBottom: 4 },
    resultQuizName: { fontSize: 14, color: colors.mutedForeground, marginBottom: 20 },
    scoreBox: { borderRadius: 20, padding: 28, alignItems: "center", borderWidth: 2, borderColor: colors.border, marginBottom: 20, width: "100%" },
    scoreNum: { fontSize: 52, fontWeight: "800" },
    scoreLabel: { fontSize: 14, color: colors.mutedForeground, marginTop: 4 },
    resultRows: { width: "100%", gap: 10 },
    resultRow: { flexDirection: "row", justifyContent: "space-between", padding: 14, borderRadius: 12, backgroundColor: colors.muted },
    resultRowLabel: { fontSize: 13, color: colors.mutedForeground },
    resultRowValue: { fontSize: 13, fontWeight: "700", color: colors.cardForeground },
    doneBtn: { marginTop: 20, backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 40, paddingVertical: 14 },
    doneBtnText: { fontSize: 16, fontWeight: "800", color: colors.primaryForeground },
    reviewSection: { width: "100%", marginTop: 28 },
    reviewHeading: { fontSize: 16, fontWeight: "800", color: colors.cardForeground, marginBottom: 14, textAlign: "left" },
    reviewCard: { borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, padding: 16, marginBottom: 14 },
    reviewQNum: { fontSize: 11, fontWeight: "700", color: colors.mutedForeground, marginBottom: 4 },
    reviewQText: { fontSize: 14, fontWeight: "700", color: colors.cardForeground, lineHeight: 22, marginBottom: 12 },
    reviewQImage: { width: "100%", aspectRatio: 4 / 3, borderRadius: 8, marginBottom: 10, backgroundColor: colors.muted },
    reviewOpt: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: 10, borderWidth: 1.5, marginBottom: 7 },
    reviewOptLetter: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    reviewOptLetterText: { fontSize: 11, fontWeight: "800" },
    reviewOptText: { flex: 1, fontSize: 13, lineHeight: 19 },
    explanationBox: { marginTop: 10, backgroundColor: "#f0fdf4", borderRadius: 10, padding: 12, borderLeftWidth: 3, borderLeftColor: "#22c55e" },
    explanationLabel: { fontSize: 11, fontWeight: "800", color: "#16a34a", marginBottom: 4 },
    explanationText: { fontSize: 13, color: "#166534", lineHeight: 19 },
  });

  if (loading) {
    return <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!loading && questions.length === 0) {
    return (
      <View style={[s.container, { alignItems: "center", justifyContent: "center", padding: 32 }]}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>📭</Text>
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.cardForeground, textAlign: "center" }}>No Questions Available</Text>
        <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 8, textAlign: "center" }}>
          This quiz has no questions yet. Ask your admin to add questions for this subject.
        </Text>
        <Pressable style={{ marginTop: 24, backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 28, paddingVertical: 12 }} onPress={() => router.back()}>
          <Text style={{ color: colors.primaryForeground, fontWeight: "700", fontSize: 15 }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  if (submitted) {
    const correctCount = Object.entries(answers).filter(([qid, ans]) => {
      const q = questions.find(q => q.id === qid);
      return q && ans === q.correctIndex;
    }).length;
    const pct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
    const emoji = pct >= 80 ? "🏆" : pct >= 60 ? "🎉" : pct >= 40 ? "👍" : "💪";
    const timeTaken = Math.floor((Date.now() - startTime.current) / 1000);
    return (
      <View style={s.container}>
        <View style={s.header}>
          <Text style={s.headerTitle}>Quiz Results</Text>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={s.resultWrap}>
            <Text style={s.resultEmoji}>{emoji}</Text>
            <Text style={s.resultTitle}>Quiz Complete!</Text>
            <Text style={s.resultQuizName}>{quizTitle}</Text>
            <View style={[s.scoreBox, { borderColor: pct >= 60 ? "#22c55e" : pct >= 40 ? "#f59e0b" : "#ef4444" }]}>
              <Text style={[s.scoreNum, { color: pct >= 60 ? "#22c55e" : pct >= 40 ? "#f59e0b" : "#ef4444" }]}>{pct}%</Text>
              <Text style={s.scoreLabel}>{correctCount} / {questions.length} correct</Text>
            </View>
            <View style={s.resultRows}>
              <View style={s.resultRow}>
                <Text style={s.resultRowLabel}>✅ Correct</Text>
                <Text style={[s.resultRowValue, { color: "#22c55e" }]}>{correctCount}</Text>
              </View>
              <View style={s.resultRow}>
                <Text style={s.resultRowLabel}>❌ Wrong</Text>
                <Text style={[s.resultRowValue, { color: "#ef4444" }]}>{questions.length - correctCount}</Text>
              </View>
              <View style={s.resultRow}>
                <Text style={s.resultRowLabel}>⏱ Time Taken</Text>
                <Text style={s.resultRowValue}>{pad2(Math.floor(timeTaken / 60))}:{pad2(timeTaken % 60)}</Text>
              </View>
              <View style={s.resultRow}>
                <Text style={s.resultRowLabel}>📊 Score</Text>
                <Text style={s.resultRowValue}>{pct}%</Text>
              </View>
            </View>
            <Pressable style={s.doneBtn} onPress={() => router.replace({ pathname: "/qbank/[subjectId]", params: { subjectId, subjectName } } as never)}>
              <Text style={s.doneBtnText}>Done</Text>
            </Pressable>

            {/* ── Answer Review ── */}
            <View style={s.reviewSection}>
              <Text style={s.reviewHeading}>📋 Answer Review</Text>
              {questions.map((q, qi) => {
                const userAns = answers[q.id] ?? null;
                const isCorrect = userAns === q.correctIndex;
                const skipped = userAns === null;
                return (
                  <View key={q.id} style={[s.reviewCard, { borderColor: skipped ? colors.border : isCorrect ? "#22c55e" : "#ef4444" }]}>
                    <Text style={s.reviewQNum}>Q{qi + 1} · {skipped ? "Skipped" : isCorrect ? "Correct ✓" : "Wrong ✗"}</Text>
                    {q.imageUrl && (
                      <Image source={{ uri: q.imageUrl }} style={s.reviewQImage} resizeMode="contain" />
                    )}
                    <Text style={s.reviewQText}>{q.questionText}</Text>
                    {q.options.map((opt, oi) => {
                      const isCorrectOpt = oi === q.correctIndex;
                      const isUserWrong = oi === userAns && !isCorrect;
                      const bg = isCorrectOpt ? "#f0fdf4" : isUserWrong ? "#fef2f2" : colors.card;
                      const border = isCorrectOpt ? "#22c55e" : isUserWrong ? "#ef4444" : colors.border;
                      const letterBg = isCorrectOpt ? "#22c55e" : isUserWrong ? "#ef4444" : colors.muted;
                      const letterColor = (isCorrectOpt || isUserWrong) ? "#fff" : colors.mutedForeground;
                      return (
                        <View key={oi} style={[s.reviewOpt, { backgroundColor: bg, borderColor: border }]}>
                          <View style={[s.reviewOptLetter, { backgroundColor: letterBg }]}>
                            <Text style={[s.reviewOptLetterText, { color: letterColor }]}>{String.fromCharCode(65 + oi)}</Text>
                          </View>
                          <Text style={[s.reviewOptText, { color: isCorrectOpt ? "#166534" : isUserWrong ? "#991b1b" : colors.cardForeground }]}>{opt}</Text>
                          {isCorrectOpt && <Text style={{ fontSize: 16, color: "#22c55e", fontWeight: "700" }}>✓</Text>}
                          {isUserWrong && <Text style={{ fontSize: 16, color: "#ef4444", fontWeight: "700" }}>✕</Text>}
                        </View>
                      );
                    })}
                    {q.explanation ? (
                      <View style={s.explanationBox}>
                        <Text style={s.explanationLabel}>💡 Explanation</Text>
                        <Text style={s.explanationText}>{q.explanation}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  const current = questions[currentIndex];
  const answered = answers[current?.id ?? ""] ?? null;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  const getDotStyle = (i: number) => {
    if (answers[questions[i]?.id ?? ""] !== undefined) return { borderColor: colors.primary, backgroundColor: colors.primary };
    if (i === currentIndex) return { borderColor: colors.primary, backgroundColor: colors.primary + "20" };
    return { borderColor: colors.border, backgroundColor: colors.card };
  };
  const getDotTextColor = (i: number) => {
    if (answers[questions[i]?.id ?? ""] !== undefined || i === currentIndex) return i === currentIndex ? colors.primary : colors.primaryForeground;
    return colors.mutedForeground;
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Pressable onPress={() => router.back()} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary + "20", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 24, fontWeight: "700", color: colors.primary, lineHeight: 28, marginLeft: -1 }}>‹</Text>
            </Pressable>
          <Text style={s.headerTitle} numberOfLines={1}>{quizTitle || "Quiz"}</Text>
        </View>
        <View style={s.timer}>
          <Text style={[s.timerIcon, { color: timeLeft < 60 ? "#ef4444" : colors.cardForeground }]}>⏱</Text>
          <Text style={s.timerText}>{pad2(mins)}:{pad2(secs)}</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.questionNav}>
        {questions.map((_, i) => (
          <Pressable key={i} style={[s.navDot, getDotStyle(i)]} onPress={() => setCurrentIndex(i)}>
            <Text style={[s.navDotText, { color: getDotTextColor(i) }]}>{i + 1}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {current && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          {current.imageUrl && (
            <Image
              source={{ uri: current.imageUrl }}
              style={s.questionImage}
              resizeMode="contain"
              accessibilityLabel="Question image"
            />
          )}
          <Text style={s.questionText}>{currentIndex + 1}. {current.questionText}</Text>
          {current.options.map((opt, i) => {
            const isSelected = answered === i;
            return (
              <Pressable key={i} style={[s.optionBtn, { borderColor: isSelected ? colors.primary : colors.border, backgroundColor: isSelected ? colors.primary + "15" : colors.card }]}
                onPress={() => setAnswers(prev => ({ ...prev, [current.id]: i }))}>
                <View style={[s.optionLetter, { backgroundColor: isSelected ? colors.primary : colors.muted }]}>
                  <Text style={[s.optionLetterText, { color: isSelected ? colors.primaryForeground : colors.mutedForeground }]}>{String.fromCharCode(65 + i)}</Text>
                </View>
                <Text style={[s.optionText, { color: colors.cardForeground }]}>{opt}</Text>
                {isSelected && <Text style={{ fontSize: 14, color: colors.primary, fontWeight: "700" }}>●</Text>}
              </Pressable>
            );
          })}
          <View style={{ height: 20 }} />
        </ScrollView>
      )}

      <View style={s.bottomRow}>
        <Pressable style={[s.navBtn, { borderColor: colors.border, opacity: currentIndex === 0 ? 0.4 : 1 }]} onPress={() => setCurrentIndex(i => Math.max(0, i - 1))} disabled={currentIndex === 0}>
          <Text style={[s.navBtnText, { color: colors.cardForeground }]}>← Prev</Text>
        </Pressable>
        {currentIndex < questions.length - 1 ? (
          <Pressable style={[s.navBtn, { borderColor: colors.primary, backgroundColor: colors.primary }]} onPress={() => setCurrentIndex(i => i + 1)}>
            <Text style={[s.navBtnText, { color: colors.primaryForeground }]}>Next →</Text>
          </Pressable>
        ) : (
          <Pressable style={s.submitBtn} onPress={() => handleSubmit()}>
            <Text style={s.submitText}>Submit Quiz</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
