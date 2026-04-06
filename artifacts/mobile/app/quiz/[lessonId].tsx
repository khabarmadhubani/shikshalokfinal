import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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

interface LessonQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface ApiLesson {
  id: string;
  courseId: string;
  title: string;
  type: string;
  duration: string;
  content?: LessonQuestion[] | null;
}

export default function QuizLessonScreen() {
  const { lessonId, courseId } = useLocalSearchParams<{ lessonId: string; courseId: string }>();
  const colors = useColors();
  const { addXP } = useApp();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState("Practice Quiz");
  const [questions, setQuestions] = useState<LessonQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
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
    if (!lessonId || !courseId) return;
    setLoading(true);
    apiFetch<ApiLesson>(`/api/courses/${courseId}/lessons/${lessonId}`)
      .then((lesson) => {
        if (!isMounted.current) return;
        setTitle(lesson.title || "Practice Quiz");
        const qs: LessonQuestion[] = Array.isArray(lesson.content) && lesson.content.length > 0
          ? lesson.content.map((q, i) => ({
              id: q.id ?? String(i),
              text: q.text,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            }))
          : [];
        if (qs.length === 0) {
          setLoadError("This quiz has no questions yet. Ask your admin to add questions.");
          setLoading(false);
          return;
        }
        setQuestions(qs);
        setAnswers(new Array(qs.length).fill(null));
        const dur = qs.length * 90;
        totalTime.current = dur;
        setTimeLeft(dur);
        setLoading(false);
      })
      .catch(() => {
        if (!isMounted.current) return;
        setLoadError("Failed to load quiz. Please try again.");
        setLoading(false);
      });
  }, [lessonId, courseId]);

  useEffect(() => {
    if (loading || showResult || questions.length === 0) return;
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
  }, [loading, showResult, questions.length]);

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

  const handleAnswer = (idx: number) => {
    const updated = [...answers];
    updated[currentQ] = idx;
    setAnswers(updated);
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

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.mutedForeground, marginTop: 12 }}>Loading quiz questions...</Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", padding: 32 }}>
        <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: "700", marginTop: 16, textAlign: "center" }}>
          No Questions Found
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 8, textAlign: "center", lineHeight: 22 }}>
          {loadError}
        </Text>
        <Pressable
          style={{ marginTop: 24, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: colors.radius }}
          onPress={() => router.back()}
        >
          <Text style={{ color: "white", fontWeight: "700" }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const q = questions[currentQ];

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: topPad, paddingHorizontal: 20, paddingBottom: 16, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
    qCounter: { fontSize: 14, fontWeight: "700", color: colors.foreground },
    timer: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: timerColor + "18", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 50 },
    timerText: { fontSize: 15, fontWeight: "800", color: timerColor },
    progressBar: { height: 5, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden" },
    content: { flex: 1, padding: 20 },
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
          <View style={{
            flexDirection: "row", gap: 24, marginTop: 24, backgroundColor: colors.card,
            padding: 20, borderRadius: colors.radius, width: "100%", justifyContent: "center",
            borderWidth: 1, borderColor: colors.border,
          }}>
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

          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.foreground, marginTop: 28, alignSelf: "flex-start" }}>
            Review — {title}
          </Text>

          {questions.map((q, i) => {
            const userAns = answers[i];
            const isCorrect = userAns === q.correctIndex;
            return (
              <View key={q.id} style={{
                width: "100%", backgroundColor: colors.card, borderRadius: colors.radius,
                padding: 16, marginTop: 12, borderWidth: 1,
                borderColor: isCorrect ? colors.success + "40" : colors.destructive + "40",
              }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 8 }}>
                  Q{i + 1}: {q.text}
                </Text>
                <Text style={{ fontSize: 13, color: isCorrect ? colors.success : colors.destructive, marginBottom: 4 }}>
                  {isCorrect ? "Correct" : userAns === null ? "Skipped" : "Wrong"}
                </Text>
                {!isCorrect && userAns !== null && (
                  <Text style={{ fontSize: 12, color: colors.mutedForeground }}>
                    Your answer: {q.options[userAns ?? 0]}
                  </Text>
                )}
                <Text style={{ fontSize: 12, color: colors.success, marginTop: 2 }}>
                  Correct: {q.options[q.correctIndex]}
                </Text>
                {q.explanation ? (
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 4, fontStyle: "italic" }}>
                    {q.explanation}
                  </Text>
                ) : null}
              </View>
            );
          })}

          <Pressable
            style={{ marginTop: 24, backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: colors.radius, width: "100%", alignItems: "center" }}
            onPress={() => router.back()}
          >
            <Text style={{ color: "white", fontWeight: "700", fontSize: 16 }}>Back to Course</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <Text style={s.qCounter}>Question {currentQ + 1} of {questions.length}</Text>
          <View style={s.timer}>
            <Text style={s.timerText}>{formatTime(timeLeft)}</Text>
          </View>
        </View>
        <View style={s.progressBar}>
          <Animated.View style={[
            { height: "100%", backgroundColor: timerColor, borderRadius: 3 },
            { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) },
          ]} />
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
            <Text style={s.submitText}>Submit Quiz</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
