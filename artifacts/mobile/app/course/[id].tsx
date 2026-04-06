import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import { InlineVideoPlayer } from "@/components/InlineVideoPlayer";
import { FeedbackModal } from "@/components/FeedbackModal";
import { ChatModal } from "@/components/ChatModal";

interface QuizQuestion {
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
  videoUrl?: string;
  pdfUrl?: string;
  duration: string;
  orderIndex: number;
  content?: QuizQuestion[] | null;
}

type CourseTab = "videos" | "pdfs" | "tests" | "about";

const TAB_LABELS: { key: CourseTab; label: string }[] = [
  { key: "videos", label: "Videos" },
  { key: "pdfs", label: "PDFs" },
  { key: "tests", label: "Tests" },
  { key: "about", label: "About" },
];

function LockModal({
  visible,
  courseName,
  price,
  discountedPrice,
  onClose,
  onBuy,
}: {
  visible: boolean;
  courseName: string;
  price: number;
  discountedPrice?: number | null;
  onClose: () => void;
  onBuy: () => void;
}) {
  const colors = useColors();
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}
        onPress={onClose}
      >
        <Pressable onPress={() => {}} style={{
          backgroundColor: colors.background,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          padding: 24,
          paddingBottom: Platform.OS === "ios" ? 40 : 28,
        }}>
          {/* Lock icon */}
          <View style={{ alignItems: "center", marginBottom: 16 }}>
            <View style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: colors.primary + "18",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}>
              <Text style={{ fontSize: 32 }}>🔒</Text>
            </View>
            <Text style={{ fontSize: 20, fontWeight: "800", color: colors.foreground, textAlign: "center" }}>
              Premium Content Locked
            </Text>
            <Text style={{ fontSize: 13, color: colors.mutedForeground, textAlign: "center", marginTop: 6, lineHeight: 20 }}>
              Unlock full access to {"\u201C"}{courseName}{"\u201D"} and get all videos, PDFs and tests.
            </Text>
          </View>

          {/* Benefits */}
          {[
            "Unlimited video access",
            "Downloadable PDFs",
            "Practice tests & quizzes",
            "Lifetime access",
          ].map((b) => (
            <View key={b} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <Text style={{ fontSize: 14, color: colors.success, fontWeight: "700" }}>✓</Text>
              <Text style={{ fontSize: 13, color: colors.foreground }}>{b}</Text>
            </View>
          ))}

          {/* Price */}
          <View style={{
            backgroundColor: colors.card,
            borderRadius: 14,
            padding: 14,
            marginVertical: 14,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Text style={{ fontSize: 13, color: colors.mutedForeground }}>Course Price</Text>
            {discountedPrice ? (
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 22, fontWeight: "900", color: colors.foreground }}>₹{discountedPrice.toLocaleString()}</Text>
                <Text style={{ fontSize: 13, color: colors.mutedForeground, textDecorationLine: "line-through" }}>₹{price.toLocaleString()}</Text>
              </View>
            ) : (
              <Text style={{ fontSize: 22, fontWeight: "900", color: colors.foreground }}>₹{price.toLocaleString()}</Text>
            )}
          </View>

          {/* CTA */}
          <Pressable
            onPress={onBuy}
            style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
          >
            <LinearGradient
              colors={[colors.gradientStart, colors.gradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                height: 52,
                borderRadius: 14,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#fff" }}>
                Buy Now — ₹{(discountedPrice ?? price).toLocaleString()}
              </Text>
            </LinearGradient>
          </Pressable>

          <Pressable onPress={onClose} style={{ alignItems: "center", marginTop: 12 }}>
            <Text style={{ fontSize: 13, color: colors.mutedForeground }}>Maybe later</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { courses, user, toggleBookmark, enrollCourse, addXP, darkMode } = useApp();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<CourseTab>("videos");
  const [lessons, setLessons] = useState<ApiLesson[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [heroVideo, setHeroVideo] = useState<{ url: string; title: string; lessonId?: string } | null>(null);
  const [lockModal, setLockModal] = useState(false);
  const [lessonProgress, setLessonProgress] = useState<Record<string, number>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [reviews, setReviews] = useState<Array<{ id: string; userId: string; userName: string; rating: number; comment: string; createdAt: string }>>([]);
  const progressSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    const course = courses.find((c) => c.id === id);
    if (course?.introVideoUrl && !heroVideo) {
      setHeroVideo({ url: course.introVideoUrl, title: `Intro — ${course.title}` });
    }
  }, [courses, id]);

  const fetchLessons = useCallback(() => {
    if (!id) return;
    setLessonsLoading(true);
    apiFetch<{ lessons: ApiLesson[] }>(`/api/courses/${id}/lessons`)
      .then((data) => { if (isMounted.current) setLessons(data.lessons); })
      .catch(() => {})
      .finally(() => { if (isMounted.current) setLessonsLoading(false); });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      fetchLessons();
    }, [fetchLessons])
  );

  /* Load lesson progress from storage */
  useEffect(() => {
    if (!id) return;
    AsyncStorage.getItem(`lessonProgress_course_${id}`)
      .then((raw) => {
        if (raw) setLessonProgress(JSON.parse(raw));
      })
      .catch(() => {});
  }, [id]);

  /* Load course reviews */
  useEffect(() => {
    if (!id) return;
    apiFetch<Array<{ id: string; userId: string; userName: string; rating: number; comment: string; createdAt: string }>>(`/api/feedback/course/${id}`)
      .then((rows) => { if (isMounted.current) setReviews(rows); })
      .catch(() => {});
  }, [id]);

  /* Save progress callback — throttled to once per 2s */
  const handleVideoProgress = useCallback((currentTime: number, duration: number) => {
    if (!heroVideo?.lessonId || duration <= 0) return;
    const lessonId = heroVideo.lessonId;
    const pct = Math.min(1, currentTime / duration);
    setLessonProgress((prev) => {
      const existing = prev[lessonId] ?? 0;
      if (Math.abs(pct - existing) < 0.01) return prev; // skip tiny updates
      const updated = { ...prev, [lessonId]: pct };
      // Debounce persist
      if (progressSaveTimer.current) clearTimeout(progressSaveTimer.current);
      progressSaveTimer.current = setTimeout(() => {
        AsyncStorage.setItem(`lessonProgress_course_${id}`, JSON.stringify(updated)).catch(() => {});
      }, 2000);
      return updated;
    });
  }, [heroVideo?.lessonId, id]);

  const course = courses.find((c) => c.id === id);
  if (!course) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isEnrolled = user?.enrolledCourses.includes(course.id);
  const isBookmarked = user?.bookmarks.includes(course.id);
  const isPremiumLocked = !course.isFree && !isEnrolled;

  const videoLessons = lessons.filter((l) => l.type === "video");
  const pdfLessons = lessons.filter((l) => l.type === "pdf");
  const quizLessons = lessons.filter((l) => l.type === "quiz");
  const firstVideo = videoLessons[0];

  const heroVideoIndex = heroVideo?.lessonId
    ? videoLessons.findIndex((l) => l.id === heroVideo.lessonId)
    : -1;
  const hasPrev = heroVideoIndex > 0;
  const hasNext = heroVideoIndex >= 0 && heroVideoIndex < videoLessons.length - 1;

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const goToPayment = () => {
    setLockModal(false);
    router.push({ pathname: "/payment/[id]", params: { id: course.id } });
  };

  const handleEnroll = () => {
    if (course.isFree) {
      enrollCourse(course.id);
      addXP(50);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Enrolled!", "You have successfully enrolled in this course.");
    } else {
      goToPayment();
    }
  };

  const handleVideoPress = (lesson: ApiLesson, index: number) => {
    if (isPremiumLocked && (index > 0 || videoLessons.length <= 1)) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLockModal(true);
      return;
    }
    if (lesson.videoUrl) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setHeroVideo({ url: lesson.videoUrl, title: lesson.title, lessonId: lesson.id });
    }
  };

  const handleNextVideo = () => {
    if (heroVideoIndex >= 0 && heroVideoIndex < videoLessons.length - 1) {
      const next = videoLessons[heroVideoIndex + 1];
      handleVideoPress(next, heroVideoIndex + 1);
    }
  };

  const handlePrevVideo = () => {
    if (heroVideoIndex > 0) {
      const prev = videoLessons[heroVideoIndex - 1];
      handleVideoPress(prev, heroVideoIndex - 1);
    }
  };

  const s = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    hero: {
      height: 220,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    backBtn: {
      position: "absolute",
      top: 10,
      left: 16,
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(0,0,0,0.4)",
      alignItems: "center",
      justifyContent: "center",
    },
    bkmBtn: {
      position: "absolute",
      top: 10,
      right: 16,
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(0,0,0,0.4)",
      alignItems: "center",
      justifyContent: "center",
    },
    premiumBadge: {
      position: "absolute",
      top: 10,
      alignSelf: "center",
      backgroundColor: "rgba(255,255,255,0.2)",
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 20,
    },
    playBtn: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: "rgba(255,255,255,0.92)",
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    info: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
    tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.secondary },
    tagText: { fontSize: 11, fontWeight: "600", color: colors.primary },
    title: { fontSize: 20, fontWeight: "800", color: colors.foreground, marginBottom: 6, lineHeight: 28 },
    instructor: { fontSize: 13, color: colors.mutedForeground, marginBottom: 10 },
    statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
    stat: { flexDirection: "row", alignItems: "center", gap: 4 },
    statText: { fontSize: 12, color: colors.mutedForeground },
    ratingText: { fontSize: 12, fontWeight: "700", color: colors.warning },
    tabs: {
      flexDirection: "row",
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    tab: { flex: 1, paddingVertical: 11, alignItems: "center", flexDirection: "column", gap: 3 },
    tabLabel: { fontSize: 11, fontWeight: "600" },
    content: { flex: 1 },
    sectionHeader: {
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    sectionTitle: { fontSize: 14, fontWeight: "700", color: colors.foreground },
    sectionCount: { fontSize: 12, color: colors.mutedForeground },
    empty: { alignItems: "center", paddingVertical: 40 },
    emptyText: { color: colors.mutedForeground, marginTop: 10, fontSize: 14 },
    videoCard: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: colors.radius,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    videoThumb: {
      width: 90,
      height: 64,
      backgroundColor: colors.primary + "30",
      alignItems: "center",
      justifyContent: "center",
    },
    videoInfo: { flex: 1, padding: 12 },
    videoTitle: { fontSize: 13, fontWeight: "700", color: colors.foreground, marginBottom: 4 },
    videoDuration: { fontSize: 11, color: colors.mutedForeground },
    videoChevron: { paddingRight: 12 },
    pdfCard: {
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 20,
      marginBottom: 10,
      borderRadius: colors.radius,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 14,
    },
    pdfIconBox: { width: 44, height: 44, borderRadius: 10, backgroundColor: "#ef444420", alignItems: "center", justifyContent: "center" },
    quizCard: {
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 20,
      marginBottom: 10,
      borderRadius: colors.radius,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 14,
    },
    quizIconBox: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.warning + "20", alignItems: "center", justifyContent: "center" },
    bottomBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 10),
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    bookmarkBtn: {
      width: 48,
      height: 48,
      borderRadius: colors.radius,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    enrollBtn: {
      flex: 1,
      height: 48,
      borderRadius: colors.radius,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
    },
    enrollText: { fontSize: 15, fontWeight: "700", color: "white" },
  }), [darkMode]);

  const renderVideoTab = () => {
    if (lessonsLoading) return <View style={s.empty}><ActivityIndicator size="large" color={colors.primary} /></View>;

    return (
      <>
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Video Lectures</Text>
          <Text style={s.sectionCount}>{videoLessons.length} videos</Text>
          {isPremiumLocked && (
            <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.primary, backgroundColor: colors.primary + "18", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 }}>
                1 Free Preview
              </Text>
            </View>
          )}
        </View>
        {videoLessons.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>No videos available yet</Text>
          </View>
        ) : videoLessons.map((lesson, i) => {
          const isLocked = isPremiumLocked && (i > 0 || videoLessons.length <= 1);
          const isPlaying = heroVideo?.lessonId === lesson.id;
          const lessonPct = lessonProgress[lesson.id] ?? 0;
          const thumbBg = isLocked
            ? colors.muted
            : isPlaying
              ? colors.primary
              : colors.primary + "22";
          return (
            <View key={lesson.id} style={{ marginHorizontal: 20, marginBottom: 10 }}>
              <Pressable
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  borderRadius: colors.radius,
                  backgroundColor: colors.card,
                  borderWidth: isPlaying ? 0 : 1,
                  borderColor: colors.border,
                  borderLeftWidth: isPlaying ? 3 : 1,
                  borderLeftColor: isPlaying ? colors.primary : colors.border,
                  overflow: "hidden",
                  opacity: pressed ? 0.8 : isLocked ? 0.82 : 1,
                })}
                onPress={() => handleVideoPress(lesson, i)}
              >
                {/* Thumbnail */}
                <View style={{
                  width: 90,
                  height: 64,
                  backgroundColor: thumbBg,
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  {isLocked ? (
                    <Text style={{ fontSize: 20 }}>🔒</Text>
                  ) : (
                    <View style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: isPlaying ? "rgba(255,255,255,0.25)" : colors.primary,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: isPlaying ? 1.5 : 0,
                      borderColor: "rgba(255,255,255,0.6)",
                    }}>
                      <Text style={{ fontSize: 13, fontWeight: "900", color: "#fff" }}>▶</Text>
                    </View>
                  )}
                </View>

                <View style={{ flex: 1, minWidth: 0, padding: 12 }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      marginBottom: 4,
                      color: isLocked
                        ? colors.mutedForeground
                        : isPlaying
                          ? colors.primary
                          : colors.foreground,
                    }}
                    numberOfLines={2}
                  >
                    {i + 1}. {lesson.title}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{lesson.duration || "—"}</Text>
                    {isPlaying && (
                      <View style={{ backgroundColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 9, fontWeight: "700", color: "#fff" }}>NOW PLAYING</Text>
                      </View>
                    )}
                    {!isPlaying && i === 0 && isPremiumLocked && (
                      <View style={{ backgroundColor: colors.success, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 9, fontWeight: "700", color: "#fff" }}>FREE</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={{ paddingRight: 12 }}>
                  {isLocked ? (
                    <Text style={{ fontSize: 16, color: colors.mutedForeground }}>🔒</Text>
                  ) : lessonPct >= 0.9 ? (
                    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ color: "#fff", fontSize: 11, fontWeight: "900" }}>✓</Text>
                    </View>
                  ) : (
                    <Text style={{ fontSize: 20, color: colors.mutedForeground }}>›</Text>
                  )}
                </View>
              </Pressable>

              {/* Progress bar */}
              {!isLocked && lessonPct > 0 && (
                <View style={{ height: 3, backgroundColor: colors.border, marginTop: -2, borderBottomLeftRadius: colors.radius, borderBottomRightRadius: colors.radius, overflow: "hidden" }}>
                  <View style={{ height: 3, width: `${lessonPct * 100}%` as never, backgroundColor: lessonPct >= 0.9 ? colors.success : colors.primary, borderRadius: 2 }} />
                </View>
              )}
            </View>
          );
        })}

        {/* Unlock banner for premium courses */}
        {isPremiumLocked && videoLessons.length > 1 && (
          <Pressable
            style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginHorizontal: 20, marginTop: 4 })}
            onPress={goToPayment}
          >
            <LinearGradient
              colors={[colors.gradientStart + "22", colors.gradientEnd + "22"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                borderRadius: colors.radius,
                borderWidth: 1,
                borderColor: colors.primary + "40",
                padding: 14,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Text style={{ fontSize: 24 }}>🔓</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>
                  Unlock {videoLessons.length - 1} more videos
                </Text>
                <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 2 }}>
                  Get full access for ₹{((course as any).discountedPrice ?? course.price).toLocaleString()}
                </Text>
              </View>
              <View style={{ backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: "#fff" }}>Buy</Text>
              </View>
            </LinearGradient>
          </Pressable>
        )}
      </>
    );
  };

  const renderContent = () => {
    if (lessonsLoading) {
      return <View style={s.empty}><ActivityIndicator size="large" color={colors.primary} /></View>;
    }

    if (activeTab === "videos") return renderVideoTab();

    if (activeTab === "pdfs") {
      return (
        <>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>PDF Resources</Text>
            <Text style={s.sectionCount}>{pdfLessons.length} files</Text>
          </View>
          {pdfLessons.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyText}>No PDFs available yet</Text>
            </View>
          ) : pdfLessons.map((lesson) => (
            <Pressable
              key={lesson.id}
              style={[s.pdfCard, isPremiumLocked && { opacity: 0.6 }]}
              onPress={() => {
                if (isPremiumLocked) { setLockModal(true); return; }
                if (lesson.pdfUrl) Linking.openURL(lesson.pdfUrl);
              }}
            >
              <View style={s.pdfIconBox}>
                <Text style={{ fontSize: 14, fontWeight: "800", color: "#ef4444" }}>PDF</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: isPremiumLocked ? colors.mutedForeground : colors.foreground }} numberOfLines={2}>{lesson.title}</Text>
                <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 3 }}>{lesson.duration}</Text>
              </View>
              {isPremiumLocked ? (
                <Text style={{ fontSize: 16 }}>🔒</Text>
              ) : (
                <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: "#ef444418" }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#ef4444" }}>Open</Text>
                </View>
              )}
            </Pressable>
          ))}
          {isPremiumLocked && pdfLessons.length > 0 && (
            <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginHorizontal: 20, marginTop: 4 })} onPress={goToPayment}>
              <View style={{ backgroundColor: colors.primary + "12", borderRadius: colors.radius, borderWidth: 1, borderColor: colors.primary + "40", padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Text style={{ fontSize: 24 }}>🔓</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>Unlock all PDFs</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 2 }}>Get full access for ₹{((course as any).discountedPrice ?? course.price).toLocaleString()}</Text>
                </View>
                <View style={{ backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#fff" }}>Buy</Text>
                </View>
              </View>
            </Pressable>
          )}
        </>
      );
    }

    if (activeTab === "tests") {
      return (
        <>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Practice Tests</Text>
            <Text style={s.sectionCount}>{quizLessons.length} quizzes</Text>
          </View>
          {quizLessons.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyText}>No practice tests yet</Text>
            </View>
          ) : quizLessons.map((lesson) => {
            const qCount = Array.isArray(lesson.content) ? lesson.content.length : 0;
            const dur = lesson.duration ? `${lesson.duration} min` : null;
            return (
              <View key={lesson.id} style={[s.quizCard, isPremiumLocked && { opacity: 0.65 }]}>
                <View style={s.quizIconBox}>
                  <Text style={{ fontSize: 14, fontWeight: "800", color: colors.warning }}>{isPremiumLocked ? "🔒" : "Q"}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: isPremiumLocked ? colors.mutedForeground : colors.foreground }} numberOfLines={2}>{lesson.title}</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 3 }}>
                    {qCount > 0 ? `${qCount} question${qCount !== 1 ? "s" : ""}` : "No questions added"}
                    {dur ? `  ·  ${dur}` : ""}
                  </Text>
                </View>
                <Pressable
                  style={({ pressed }) => [
                    { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: isPremiumLocked ? colors.primary + "18" : colors.warning + "18" },
                    pressed && { opacity: 0.75 },
                    qCount === 0 && !isPremiumLocked && { opacity: 0.4 },
                  ]}
                  onPress={() => {
                    if (isPremiumLocked) { setLockModal(true); return; }
                    if (qCount === 0) { Alert.alert("No Questions", "This quiz has no questions yet."); return; }
                    router.push({ pathname: "/quiz/[lessonId]", params: { lessonId: lesson.id, courseId: id ?? "1" } });
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: isPremiumLocked ? colors.primary : colors.warning }}>
                    {isPremiumLocked ? "Unlock" : "Start"}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </>
      );
    }

    if (activeTab === "about") {
      const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : 0;
      return (
        <>
          <Text style={{ fontSize: 14, color: colors.mutedForeground, lineHeight: 22, padding: 20 }}>{course.description}</Text>
          <View style={{ marginHorizontal: 20, marginBottom: 20 }}>
            <View style={{ backgroundColor: colors.card, borderRadius: colors.radius, padding: 16, borderWidth: 1, borderColor: colors.border }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground, marginBottom: 12 }}>Course Details</Text>
              {[
                { label: "Instructor", value: course.instructor },
                { label: "Category", value: course.category },
                { label: "Duration", value: course.duration },
                { label: "Total Lessons", value: `${lessons.length}` },
                { label: "Video Lectures", value: `${videoLessons.length}` },
                { label: "PDF Resources", value: `${pdfLessons.length}` },
                { label: "Practice Tests", value: `${quizLessons.length}` },
                { label: "Students", value: course.studentsCount.toLocaleString() },
                { label: "Rating", value: `${course.rating} / 5` },
                { label: "Price", value: course.isFree ? "Free" : (course as any).discountedPrice ? `₹${(course as any).discountedPrice} (₹${course.price})` : `₹${course.price}` },
              ].map(({ label, value }) => (
                <View key={label} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <Text style={{ fontSize: 13, color: colors.mutedForeground }}>{label}</Text>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: colors.foreground }}>{value}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Student Reviews */}
          <View style={{ marginHorizontal: 20, marginBottom: 30 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <Text style={{ fontSize: 17, fontWeight: "800", color: colors.foreground }}>Student Reviews</Text>
              {reviews.length > 0 && (
                <View style={{ backgroundColor: colors.warning + "20", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.warning }}>{reviews.length}</Text>
                </View>
              )}
            </View>

            {reviews.length === 0 ? (
              <View style={{ backgroundColor: colors.card, borderRadius: colors.radius, padding: 20, alignItems: "center", borderWidth: 1, borderColor: colors.border, borderStyle: "dashed" }}>
                <Text style={{ fontSize: 24, marginBottom: 8 }}>💬</Text>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 4 }}>No reviews yet</Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground, textAlign: "center" }}>Be the first to review this course after enrolling.</Text>
              </View>
            ) : (
              <>
                {/* Summary */}
                <View style={{ backgroundColor: colors.card, borderRadius: colors.radius, padding: 16, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 14 }}>
                  <View style={{ alignItems: "center" }}>
                    <Text style={{ fontSize: 42, fontWeight: "900", color: colors.foreground, lineHeight: 48 }}>{avgRating.toFixed(1)}</Text>
                    <View style={{ flexDirection: "row", gap: 2, marginTop: 4 }}>
                      {[1,2,3,4,5].map((s) => (
                        <Text key={s} style={{ fontSize: 14, opacity: s <= Math.round(avgRating) ? 1 : 0.2 }}>★</Text>
                      ))}
                    </View>
                    <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 3 }}>{reviews.length} {reviews.length === 1 ? "review" : "reviews"}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 5 }}>
                    {[5,4,3,2,1].map((star) => {
                      const cnt = reviews.filter((r) => r.rating === star).length;
                      const pct = reviews.length ? (cnt / reviews.length) : 0;
                      return (
                        <View key={star} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Text style={{ fontSize: 11, color: colors.mutedForeground, width: 10 }}>{star}</Text>
                          <Text style={{ fontSize: 10, opacity: 0.6 }}>★</Text>
                          <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border }}>
                            <View style={{ width: `${pct * 100}%`, height: 5, borderRadius: 3, backgroundColor: "#FBBF24" }} />
                          </View>
                          <Text style={{ fontSize: 11, color: colors.mutedForeground, width: 16, textAlign: "right" }}>{cnt}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Individual cards */}
                {reviews.slice(0, 6).map((rev) => (
                  <View key={rev.id} style={{ backgroundColor: colors.card, borderRadius: colors.radius, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary + "20", alignItems: "center", justifyContent: "center" }}>
                          <Text style={{ fontSize: 14, fontWeight: "800", color: colors.primary }}>{rev.userName.charAt(0).toUpperCase()}</Text>
                        </View>
                        <View>
                          <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>{rev.userName}</Text>
                          <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                            {new Date(rev.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: "row", gap: 2 }}>
                        {[1,2,3,4,5].map((s) => (
                          <Text key={s} style={{ fontSize: 12, opacity: s <= rev.rating ? 1 : 0.2 }}>★</Text>
                        ))}
                      </View>
                    </View>
                    {rev.comment ? (
                      <Text style={{ fontSize: 13, color: colors.mutedForeground, lineHeight: 20 }}>{rev.comment}</Text>
                    ) : (
                      <Text style={{ fontSize: 12, color: colors.mutedForeground, fontStyle: "italic" }}>No comment added.</Text>
                    )}
                  </View>
                ))}
                {reviews.length > 6 && (
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, textAlign: "center", paddingTop: 4 }}>
                    Showing 6 of {reviews.length} reviews
                  </Text>
                )}
              </>
            )}
          </View>
        </>
      );
    }
    return null;
  };

  return (
    <View style={s.container}>
      <LockModal
        visible={lockModal}
        courseName={course.title}
        price={course.price}
        discountedPrice={(course as any).discountedPrice}
        onClose={() => setLockModal(false)}
        onBuy={goToPayment}
      />

      {/* Hero — safe area wrapper prevents video from bleeding under status bar */}
      <View style={{ backgroundColor: "#000", paddingTop: Platform.OS !== "web" ? insets.top : 0 }}>
      <View style={heroVideo ? [s.hero, { height: 240 }] : s.hero}>
        {heroVideo ? (
          <InlineVideoPlayer
            key={heroVideo.url}
            url={heroVideo.url}
            style={StyleSheet.absoluteFill}
            onProgress={handleVideoProgress}
            onNext={handleNextVideo}
            onPrev={handlePrevVideo}
            hasNext={hasNext}
            hasPrev={hasPrev}
          />
        ) : (
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Back button */}
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Text style={{ fontSize: 18, fontWeight: "900", color: "white" }}>←</Text>
        </Pressable>

        {/* Bookmark */}
        <Pressable style={s.bkmBtn} onPress={() => toggleBookmark(course.id)}>
          <Text style={{ fontSize: 18, fontWeight: "900", color: isBookmarked ? "#fff" : "rgba(255,255,255,0.7)" }}>
            {isBookmarked ? "★" : "☆"}
          </Text>
        </Pressable>

        {!heroVideo && (
          <>
            {!course.isFree && (
              <View style={s.premiumBadge}>
                <Text style={{ fontSize: 10, fontWeight: "800", color: "#fff", textTransform: "uppercase", letterSpacing: 1 }}>
                  Premium
                </Text>
              </View>
            )}

            <Pressable
              style={s.playBtn}
              onPress={() => {
                if (firstVideo?.videoUrl) {
                  setHeroVideo({ url: firstVideo.videoUrl, title: firstVideo.title, lessonId: firstVideo.id });
                } else {
                  Alert.alert("No Video", "No video lessons are available for this course yet.");
                }
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: "900", color: colors.primary }}>Play</Text>
            </Pressable>

            {isPremiumLocked && (
              <Text style={{ position: "absolute", bottom: 12, fontSize: 11, color: "rgba(255,255,255,0.8)", fontWeight: "600" }}>
                Free preview — 1 video
              </Text>
            )}
          </>
        )}
      </View>
      </View>

      {/* Course Info */}
      <View style={s.info}>
        <View style={s.tags}>
          {course.tags.slice(0, 3).map((tag) => (
            <View key={tag} style={s.tag}>
              <Text style={s.tagText}>{tag}</Text>
            </View>
          ))}
          {!course.isFree && (
            <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.primary + "18" }}>
              <Text style={{ fontSize: 11, fontWeight: "600", color: colors.primary }}>Premium</Text>
            </View>
          )}
        </View>
        <Text style={s.title}>{course.title}</Text>
        <Text style={s.instructor}>by {course.instructor}</Text>
        <View style={s.statsRow}>
          <View style={[s.stat, { flexDirection: "row", alignItems: "center", gap: 4 }]}>
            <Text style={[s.ratingText, { color: colors.warning }]}>
              ★ {reviews.length > 0
                ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
                : course.rating}
            </Text>
            {reviews.length > 0 && (
              <Text style={{ fontSize: 11, color: colors.mutedForeground }}>({reviews.length})</Text>
            )}
          </View>
          <View style={s.stat}>
            <Text style={s.statText}>{course.studentsCount.toLocaleString()} students</Text>
          </View>
          <View style={s.stat}>
            <Text style={s.statText}>{course.duration}</Text>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {TAB_LABELS.map(({ key, label }) => {
          const isActive = activeTab === key;
          const count = key === "videos" ? videoLessons.length : key === "pdfs" ? pdfLessons.length : key === "tests" ? quizLessons.length : null;
          return (
            <Pressable key={key} style={s.tab} onPress={() => setActiveTab(key)}>
              <Text style={[s.tabLabel, { color: isActive ? colors.primary : colors.mutedForeground }]}>
                {label}{count !== null ? ` (${count})` : ""}
              </Text>
              {isActive && (
                <View style={{
                  position: "absolute",
                  bottom: 0, left: 8, right: 8,
                  height: 2,
                  backgroundColor: colors.primary,
                  borderRadius: 1,
                }} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Content */}
      <ScrollView style={s.content} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {renderContent()}
      </ScrollView>

      {/* Bottom Bar */}
      <View style={s.bottomBar}>
        {isEnrolled ? (
          <>
            {/* Feedback button */}
            <Pressable
              style={({ pressed }) => ({
                flex: 1,
                height: 48,
                borderRadius: colors.radius,
                borderWidth: 1.5,
                borderColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 6,
                opacity: pressed ? 0.75 : 1,
              })}
              onPress={() => setShowFeedback(true)}
            >
              <Text style={{ fontSize: 16 }}>📝</Text>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.primary }}>Feedback</Text>
            </Pressable>

            {/* Ask a Doubt button */}
            <Pressable
              style={({ pressed }) => ({
                flex: 1,
                height: 48,
                borderRadius: colors.radius,
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 6,
                opacity: pressed ? 0.85 : 1,
              })}
              onPress={() => setShowChat(true)}
            >
              <LinearGradient
                colors={[colors.gradientStart, colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[StyleSheet.absoluteFill, { borderRadius: colors.radius }]}
              />
              <Text style={{ fontSize: 16 }}>❓</Text>
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#fff" }}>Ask a Doubt</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              style={s.bookmarkBtn}
              onPress={() => toggleBookmark(course.id)}
            >
              <Text style={{ fontSize: 20, color: isBookmarked ? colors.primary : colors.mutedForeground }}>
                {isBookmarked ? "★" : "☆"}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [s.enrollBtn, { opacity: pressed ? 0.85 : 1 }]}
              onPress={handleEnroll}
            >
              <LinearGradient
                colors={[colors.gradientStart, colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[StyleSheet.absoluteFill, { borderRadius: colors.radius }]}
              />
              {course.isFree ? (
                <Text style={s.enrollText}>Enroll for Free</Text>
              ) : (
                <Text style={s.enrollText}>Buy Now — ₹{((course as any).discountedPrice ?? course.price).toLocaleString()}</Text>
              )}
            </Pressable>
          </>
        )}
      </View>

      {/* Feedback & Chat Modals */}
      {course && (
        <>
          <FeedbackModal
            visible={showFeedback}
            onClose={() => setShowFeedback(false)}
            userId={user?.id ?? "guest"}
            userName={user?.name ?? "Student"}
            courseId={course.id}
            courseTitle={course.title}
          />
          <ChatModal
            visible={showChat}
            onClose={() => setShowChat(false)}
            userId={user?.id ?? "guest"}
            userName={user?.name ?? "Student"}
            courseId={course.id}
            courseTitle={course.title}
          />
        </>
      )}
    </View>
  );
}
