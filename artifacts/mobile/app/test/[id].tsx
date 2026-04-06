import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QuizOption } from "@/components/QuizOption";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

interface ApiQuestion {
  id: string;
  testId: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  subject?: string;
  orderIndex: number;
}

const FALLBACK_QUESTIONS: ApiQuestion[] = [
  { id: "fq1", testId: "0", text: "What is the derivative of sin(x)?", options: ["cos(x)", "-cos(x)", "-sin(x)", "tan(x)"], correctIndex: 0, explanation: "The derivative of sin(x) is cos(x).", subject: "Mathematics", orderIndex: 0 },
  { id: "fq2", testId: "0", text: "Which organelle is the powerhouse of the cell?", options: ["Nucleus", "Ribosome", "Mitochondria", "Golgi apparatus"], correctIndex: 2, explanation: "Mitochondria produces ATP.", subject: "Biology", orderIndex: 1 },
  { id: "fq3", testId: "0", text: "Hybridization of carbon in ethylene (C₂H₄)?", options: ["sp³", "sp²", "sp", "dsp²"], correctIndex: 1, explanation: "Double bond → sp² hybridized.", subject: "Chemistry", orderIndex: 2 },
  { id: "fq4", testId: "0", text: "Newton's second law: F = ?", options: ["ma", "mv", "m/a", "a/m"], correctIndex: 0, explanation: "Force = mass × acceleration.", subject: "Physics", orderIndex: 3 },
  { id: "fq5", testId: "0", text: "sin(90°) = ?", options: ["0", "1", "√2/2", "√3/2"], correctIndex: 1, explanation: "sin(90°) = 1.", subject: "Mathematics", orderIndex: 4 },
];

export default function TestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { addXP } = useApp();
  const insets = useSafeAreaInsets();

  const [questions, setQuestions] = useState<ApiQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const progressAnim = useRef(new Animated.Value(1)).current;
  const totalTime = useRef(15 * 60);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    if (!id) return;
    setQuestionsLoading(true);
    apiFetch<{ questions: ApiQuestion[] }>(`/api/tests/${id}/questions`)
      .then((data) => {
        if (!isMounted.current) return;
        const qs = data.questions.length > 0 ? data.questions : FALLBACK_QUESTIONS;
        setQuestions(qs);
        setAnswers(new Array(qs.length).fill(null));
        const testDuration = qs.length * 60;
        totalTime.current = testDuration;
        setTimeLeft(testDuration);
      })
      .catch(() => {
        if (!isMounted.current) return;
        setQuestions(FALLBACK_QUESTIONS);
        setAnswers(new Array(FALLBACK_QUESTIONS.length).fill(null));
      })
      .finally(() => {
        if (isMounted.current) setQuestionsLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (questionsLoading || showResult) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          submitTest();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [questionsLoading, showResult]);

  useEffect(() => {
    if (totalTime.current === 0) return;
    Animated.timing(progressAnim, {
      toValue: timeLeft / totalTime.current,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [timeLeft]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const handleAnswer = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQ] = optionIndex;
    setAnswers(newAnswers);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const submitTest = () => {
    clearInterval(timerRef.current);
    const correct = answers.filter((a, i) => a === questions[i]?.correctIndex).length;
    const wrong = answers.filter((a, i) => a !== null && a !== questions[i]?.correctIndex).length;
    const score = correct * 4 - wrong * 1;
    addXP(Math.max(0, score * 5));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowResult(true);
  };

  const correct = answers.filter((a, i) => a === questions[i]?.correctIndex).length;
  const wrong = answers.filter((a, i) => a !== null && a !== questions[i]?.correctIndex).length;
  const skipped = answers.filter((a) => a === null).length;
  const score = correct * 4 - wrong * 1;
  const maxScore = questions.length * 4;

  const timePercent = totalTime.current > 0 ? timeLeft / totalTime.current : 1;
  const timerColor = timePercent < 0.2 ? colors.destructive : timePercent < 0.4 ? colors.warning : colors.success;
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  if (questionsLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.mutedForeground, marginTop: 12 }}>Loading test questions...</Text>
      </View>
    );
  }

  const q = questions[currentQ];

  if (showResult) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 24, paddingBottom: 40, alignItems: "center" }}>
          <Text style={{ fontSize: 64, fontWeight: "900", color: score >= maxScore * 0.6 ? colors.gold : colors.primary }}>
            {score >= maxScore * 0.6 ? "1st" : "OK"}
          </Text>
          <Text style={{ fontSize: 28, fontWeight: "900", color: colors.foreground, marginTop: 16 }}>
            {score >= maxScore * 0.7 ? "Excellent!" : score >= maxScore * 0.4 ? "Good Job!" : "Keep Practicing"}
          </Text>
          <Text style={{ fontSize: 48, fontWeight: "900", color: colors.primary, marginTop: 12 }}>
            {score}/{maxScore}
          </Text>
          <View
            style={{
              flexDirection: "row",
              gap: 24,
              marginTop: 24,
              backgroundColor: colors.card,
              padding: 20,
              borderRadius: colors.radius,
              width: "100%",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 24, fontWeight: "800", color: colors.success }}>{correct}</Text>
              <Text style={{ fontSize: 12, color: colors.mutedForeground }}>Correct</Text>
            </View>
            <View style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 24, fontWeight: "800", color: colors.destructive }}>{wrong}</Text>
              <Text style={{ fontSize: 12, color: colors.mutedForeground }}>Wrong</Text>
            </View>
            <View style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 24, fontWeight: "800", color: colors.mutedForeground }}>{skipped}</Text>
              <Text style={{ fontSize: 12, color: colors.mutedForeground }}>Skipped</Text>
            </View>
          </View>

          {questions.map((q, i) => {
            const userAns = answers[i];
            const isCorrect = userAns === q.correctIndex;
            return (
              <View
                key={q.id}
                style={{
                  width: "100%",
                  backgroundColor: colors.card,
                  borderRadius: colors.radius,
                  padding: 16,
                  marginTop: 12,
                  borderWidth: 1,
                  borderColor: isCorrect ? colors.success + "40" : colors.destructive + "40",
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 8 }}>
                  Q{i + 1}: {q.text}
                </Text>
                <Text style={{ fontSize: 13, color: isCorrect ? colors.success : colors.destructive, marginBottom: 4 }}>
                  {isCorrect ? "Correct" : userAns === null ? "Skipped" : "Wrong"}
                </Text>
                {!isCorrect && userAns !== null && (
                  <Text style={{ fontSize: 12, color: colors.mutedForeground }}>
                    Correct answer: {q.options[q.correctIndex]}
                  </Text>
                )}
                {q.explanation && (
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 4, fontStyle: "italic" }}>
                    {q.explanation}
                  </Text>
                )}
              </View>
            );
          })}

          <Pressable
            style={{ marginTop: 24, backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: colors.radius, width: "100%", alignItems: "center" }}
            onPress={() => router.back()}
          >
            <Text style={{ color: "white", fontWeight: "700", fontSize: 16 }}>Back to Tests</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: topPad, paddingHorizontal: 20, paddingBottom: 16, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
    qCounter: { fontSize: 14, fontWeight: "700", color: colors.foreground },
    timer: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: timerColor + "18", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 50 },
    timerText: { fontSize: 15, fontWeight: "800", color: timerColor },
    progressBar: { height: 5, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden" },
    content: { flex: 1, padding: 20 },
    subjectTag: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: colors.secondary, marginBottom: 12 },
    subjectText: { fontSize: 12, fontWeight: "700", color: colors.primary },
    question: { fontSize: 17, fontWeight: "700", color: colors.foreground, lineHeight: 26, marginBottom: 24 },
    navRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 10), paddingTop: 12, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
    navBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: colors.radius, borderWidth: 1.5, borderColor: colors.border },
    navBtnText: { fontSize: 15, fontWeight: "600", color: colors.mutedForeground },
    submitBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: colors.radius, backgroundColor: colors.destructive },
    submitText: { fontSize: 15, fontWeight: "700", color: "white" },
    answerPills: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
    answerPill: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1.5 },
    answerPillText: { fontSize: 11, fontWeight: "700" },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <Text style={s.qCounter}>
            Question {currentQ + 1} of {questions.length}
          </Text>
          <View style={s.timer}>
            <Text style={s.timerText}>{formatTime(timeLeft)}</Text>
          </View>
        </View>
        <View style={s.progressBar}>
          <Animated.View
            style={[
              { height: "100%", backgroundColor: timerColor, borderRadius: 3 },
              {
                width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
              },
            ]}
          />
        </View>
        <View style={s.answerPills}>
          {questions.map((_, i) => {
            const isAnswered = answers[i] !== null;
            const isCurrent = i === currentQ;
            return (
              <Pressable
                key={i}
                style={[s.answerPill, {
                  backgroundColor: isCurrent ? colors.primary : isAnswered ? colors.success + "20" : colors.card,
                  borderColor: isCurrent ? colors.primary : isAnswered ? colors.success : colors.border,
                }]}
                onPress={() => setCurrentQ(i)}
              >
                <Text style={[s.answerPillText, { color: isCurrent ? "white" : isAnswered ? colors.success : colors.mutedForeground }]}>
                  {i + 1}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView style={s.content} showsVerticalScrollIndicator={false}>
        {q?.subject && (
          <View style={s.subjectTag}>
            <Text style={s.subjectText}>{q.subject}</Text>
          </View>
        )}
        <Text style={s.question}>{q?.text}</Text>
        {q?.options.map((opt, i) => (
          <QuizOption
            key={i}
            text={opt}
            index={i}
            selected={answers[currentQ] === i}
            onSelect={() => handleAnswer(i)}
          />
        ))}
      </ScrollView>

      <View style={s.navRow}>
        {currentQ > 0 ? (
          <Pressable style={s.navBtn} onPress={() => setCurrentQ((p) => p - 1)}>
            <Text style={s.navBtnText}>Previous</Text>
          </Pressable>
        ) : (
          <View />
        )}
        {currentQ < questions.length - 1 ? (
          <Pressable
            style={[s.navBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
            onPress={() => setCurrentQ((p) => p + 1)}
          >
            <Text style={[s.navBtnText, { color: "white" }]}>Next</Text>
          </Pressable>
        ) : (
          <Pressable style={s.submitBtn} onPress={submitTest}>
            <Text style={s.submitText}>Submit Test</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
