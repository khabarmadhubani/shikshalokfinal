import { AnimatedTabScreen } from "@/components/AnimatedTabScreen";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import * as Linking from "expo-linking";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CategoryPill } from "@/components/CategoryPill";
import { CourseCard } from "@/components/CourseCard";
import { XPBar } from "@/components/XPBar";
import { useApp, type EducatorInfo } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

const SCREEN_W = Dimensions.get("window").width;

function isColorDark(hex: string): boolean {
  try {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b < 128;
  } catch {
    return true;
  }
}

interface HeroSection {
  id: string;
  enabled: boolean;
  type: "gradient" | "image";
  imageUrl?: string;
  badge: string;
  title: string;
  subtitle: string;
  cta: string;
  ctaUrl?: string;
  courseId?: string;
  gradientFrom: string;
  gradientMid: string;
  gradientTo: string;
}

const CATEGORIES = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "CS", "English"];

const AVATAR_PALETTE = [
  "#818cf8", "#fb923c", "#34d399", "#f472b6",
  "#60a5fa", "#fbbf24", "#a78bfa", "#2dd4bf",
];

function educatorColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

interface EducatorCardProps {
  info: EducatorInfo;
  courseCount: number;
  avgRating: number;
  onPress: () => void;
}

function EducatorCard({ info, courseCount, avgRating, onPress }: EducatorCardProps) {
  const colors = useColors();
  const fullName = `${info.name} ${info.lastName}`.trim();
  const accent = educatorColor(fullName);
  const initial = info.name.charAt(0).toUpperCase();
  const displayName = fullName.length > 18 ? fullName.split(" ").slice(0, 2).join(" ") : fullName;
  const avatarUri = info.avatar
    ? (info.avatar.startsWith("/") ? `${API_BASE}${info.avatar}` : info.avatar)
    : null;
  const followers = info.followersCount >= 1000
    ? `${(info.followersCount / 1000).toFixed(1)}k`
    : String(info.followersCount);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: "center",
        width: 92,
        marginRight: 14,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {/* Avatar */}
      <View style={{
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: accent + "22",
        borderWidth: 2.5,
        borderColor: accent + "80",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
        overflow: "hidden",
        shadowColor: accent,
        shadowOpacity: 0.25,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 4,
      }}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={{ width: 68, height: 68, borderRadius: 34 }} resizeMode="cover" />
        ) : (
          <Text style={{ fontSize: 26, fontWeight: "900", color: accent }}>{initial}</Text>
        )}
      </View>

      <Text numberOfLines={2} style={{ fontSize: 12, fontWeight: "700", color: "#ffffff", textAlign: "center", lineHeight: 16 }}>
        {displayName}
      </Text>

      {/* Stats row */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
        <Text style={{ fontSize: 10, color: "#FBBF24", fontWeight: "700" }}>
          ★ {avgRating > 0 ? avgRating.toFixed(1) : "—"}
        </Text>
        <Text style={{ fontSize: 10, color: colors.mutedForeground }}>·</Text>
        <Text style={{ fontSize: 10, color: colors.mutedForeground }}>{followers} followers</Text>
      </View>

      <Text style={{ fontSize: 10, color: colors.mutedForeground, marginTop: 2 }}>
        {courseCount} {courseCount === 1 ? "course" : "courses"}
      </Text>
    </Pressable>
  );
}

interface Testimonial {
  id: string;
  name: string;
  role: string;
  text: string;
  avatar: string;
  rating: number;
}

function StarRow({ rating }: { rating: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 2, marginBottom: 8 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Text key={s} style={{ fontSize: 12, color: s <= rating ? "#FBBF24" : "#374151" }}>★</Text>
      ))}
    </View>
  );
}

function TestimonialCard({ t, colors }: { t: Testimonial; colors: ReturnType<typeof useColors> }) {
  const accentColors = ["#818cf8", "#34d399", "#fb923c", "#f472b6", "#60a5fa", "#fbbf24"];
  const accent = accentColors[t.name.charCodeAt(0) % accentColors.length];
  const initial = t.name.charAt(0).toUpperCase();
  return (
    <View style={{
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: accent + "30",
      shadowColor: accent,
      shadowOpacity: 0.10,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    }}>
      <Text style={{ fontSize: 22, color: accent + "55", lineHeight: 20, fontWeight: "900", marginBottom: 2 }}>"</Text>
      <StarRow rating={t.rating ?? 5} />
      <Text
        numberOfLines={3}
        style={{ fontSize: 12, color: colors.foreground, lineHeight: 18, fontStyle: "italic", marginBottom: 12, flex: 1 }}
      >
        {t.text}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {t.avatar ? (
          <Image source={{ uri: t.avatar }} style={{ width: 30, height: 30, borderRadius: 15 }} />
        ) : (
          <View style={{
            width: 30, height: 30, borderRadius: 15,
            backgroundColor: accent + "25",
            borderWidth: 1.5, borderColor: accent + "60",
            alignItems: "center", justifyContent: "center",
          }}>
            <Text style={{ fontSize: 13, fontWeight: "900", color: accent }}>{initial}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "800", color: colors.foreground }}>{t.name}</Text>
          <Text numberOfLines={1} style={{ fontSize: 10, color: colors.mutedForeground, marginTop: 1 }}>{t.role}</Text>
        </View>
      </View>
    </View>
  );
}

function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const colors = useColors();
  const [pageIdx, setPageIdx] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const pageRef = useRef(0);

  // Group into pairs
  const pages: Testimonial[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    pages.push(items.slice(i, i + 2));
  }

  const advance = useCallback((next: number) => {
    pageRef.current = next;
    Animated.timing(fadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => {
      setPageIdx(next);
      Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }).start();
    });
  }, [fadeAnim]);

  useEffect(() => {
    if (pages.length <= 1) return;
    const timer = setInterval(() => {
      const next = (pageRef.current + 1) % pages.length;
      advance(next);
    }, 4500);
    return () => clearInterval(timer);
  }, [pages.length, advance]);

  if (items.length === 0) return null;
  const pair = pages[pageIdx] ?? [];

  return (
    <View style={{ marginHorizontal: 20, marginBottom: 20 }}>
      {/* Heading */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: "#ffffff", letterSpacing: -0.3 }}>
          Happy Students 🎉
        </Text>
        {/* Page dots */}
        {pages.length > 1 && (
          <View style={{ flexDirection: "row", gap: 5, alignItems: "center" }}>
            {pages.map((_, i) => (
              <Pressable key={i} onPress={() => advance(i)} hitSlop={6}>
                <View style={{
                  width: i === pageIdx ? 16 : 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: i === pageIdx ? colors.primary : colors.primary + "30",
                }} />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Two cards side by side */}
      <Animated.View style={{ opacity: fadeAnim, flexDirection: "row", gap: 10 }}>
        {pair.map((t, i) => (
          <TestimonialCard key={`${pageIdx}-${i}`} t={t} colors={colors} />
        ))}
        {/* If odd number and last page has only 1 card, fill with empty space */}
        {pair.length === 1 && <View style={{ flex: 1 }} />}
      </Animated.View>
    </View>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function HeroCarousel({ sections, primaryColor }: { sections: HeroSection[]; primaryColor: string }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const cardW = Math.min(SCREEN_W - 40, 600);

  const visible = sections.filter(s => s.enabled);
  if (visible.length === 0) return null;

  const handleScroll = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (cardW + 12));
    setActiveIdx(Math.max(0, Math.min(idx, visible.length - 1)));
  };

  const handleCta = (section: HeroSection) => {
    if (section.courseId) {
      router.push(`/course/${section.courseId}` as never);
    } else if (section.ctaUrl) {
      Linking.openURL(section.ctaUrl).catch(() => {});
    }
  };

  return (
    <View style={{ marginBottom: 20 }}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardW + 12}
        snapToAlignment="start"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {visible.map((section) => {
          const hasImage = section.type === "image" && section.imageUrl;
          const hasAction = !!(section.courseId || section.ctaUrl);
          return (
            <View key={section.id} style={{ width: cardW }}>
              {hasImage ? (
                <View style={{ borderRadius: 20, overflow: "hidden", height: 160 }}>
                  <Image
                    source={{ uri: section.imageUrl }}
                    style={{ width: cardW, height: 160, position: "absolute" }}
                    resizeMode="cover"
                  />
                  <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.42)" }} />
                  <View style={{ padding: 20, flex: 1, justifyContent: "flex-end" }}>
                    {section.badge ? (
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>
                        {section.badge}
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 20, fontWeight: "900", color: "#fff", lineHeight: 26 }}>
                      {section.title}{section.subtitle ? "\n" + section.subtitle : ""}
                    </Text>
                    {section.cta ? (
                      <View style={{ marginTop: 12, flexDirection: "row" }}>
                        <Pressable
                          onPress={() => handleCta(section)}
                          style={({ pressed }) => ({
                            backgroundColor: pressed ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.25)",
                            paddingHorizontal: 16,
                            paddingVertical: 8,
                            borderRadius: 24,
                            opacity: hasAction ? 1 : 0.7,
                          })}
                        >
                          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>{section.cta}</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : (
                <LinearGradient
                  colors={[section.gradientFrom || "#6C5CE7", section.gradientMid || "#a855f7", section.gradientTo || "#ec4899"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ borderRadius: 20, padding: 20, overflow: "hidden", height: 160 }}
                >
                  {section.badge ? (
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "rgba(255,255,255,0.7)", textTransform: "uppercase", letterSpacing: 1 }}>
                      {section.badge}
                    </Text>
                  ) : null}
                  <Text style={{ fontSize: 20, fontWeight: "900", color: "#fff", marginTop: 4, lineHeight: 26 }}>
                    {section.title}{section.subtitle ? "\n" + section.subtitle : ""}
                  </Text>
                  {section.cta ? (
                    <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14 }}>
                      <Pressable
                        onPress={() => handleCta(section)}
                        style={({ pressed }) => ({
                          backgroundColor: pressed ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.2)",
                          paddingHorizontal: 16,
                          paddingVertical: 8,
                          borderRadius: 24,
                          opacity: hasAction ? 1 : 0.7,
                        })}
                      >
                        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>{section.cta}</Text>
                      </Pressable>
                    </View>
                  ) : null}
                  <View style={{ position: "absolute", right: -20, top: -20, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.07)" }} />
                  <View style={{ position: "absolute", right: 20, bottom: -30, width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.07)" }} />
                </LinearGradient>
              )}
            </View>
          );
        })}
      </ScrollView>
      {visible.length > 1 && (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 }}>
          {visible.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === activeIdx ? 18 : 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: i === activeIdx ? primaryColor : primaryColor + "40",
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

interface LiveSession {
  id: string;
  title: string;
  thumbnail: string;
  educatorName: string;
  subject: string;
  status: "scheduled" | "live" | "ended";
  viewerCount: number;
  scheduledAt: string | null;
}

function LiveDot() {
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.15, duration: 600, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={{
        width: 22, height: 22, borderRadius: 11,
        backgroundColor: "#ef4444",
        opacity: blink,
        alignItems: "center", justifyContent: "center",
      }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" }} />
      </Animated.View>
    </View>
  );
}

function LiveBadge() {
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={{
      opacity: blink,
      flexDirection: "row", alignItems: "center", gap: 5,
      backgroundColor: "#ef4444",
      paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
    }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff" }} />
      <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>LIVE</Text>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const { user, courses, recentCourses, toggleBookmark, dailyGoal, dailyProgress, refreshCourses, coursesLoading, appSettings, refreshSettings, educatorsList } = useApp();
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchText, setSearchText] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [allSessions, setAllSessions] = useState<LiveSession[]>([]);
  const [recordings, setRecordings] = useState<{ id: string; title: string; thumbnail?: string; educatorName?: string; duration: number; createdAt: string }[]>([]);
  const [notifUnread, setNotifUnread] = useState(0);
  const [lastNotifViewedAt, setLastNotifViewedAt] = useState(0);

  // Load last-viewed timestamp from storage on mount
  useEffect(() => {
    AsyncStorage.getItem("lastNotifViewedAt")
      .then((v) => { if (v) setLastNotifViewedAt(parseInt(v, 10)); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/live-sessions?limit=20`);
        if (!res.ok) return;
        const data = await res.json() as LiveSession[];
        if (mounted) setAllSessions(Array.isArray(data) ? data : []);
      } catch { /* ignore */ }
    };
    load();
    const timer = setInterval(load, 15000);

    fetch(`${API_BASE}/api/recordings`)
      .then(r => r.ok ? r.json() : [])
      .then((d: typeof recordings) => { if (mounted) setRecordings(Array.isArray(d) ? d : []); })
      .catch(() => {});

    return () => { mounted = false; clearInterval(timer); };
  }, []);

  const liveSessions = allSessions.filter(s => s.status === "live");
  const upcomingSessions = allSessions.filter(s => s.status === "scheduled");

  // Re-fetch notification unread count whenever tab is focused
  // Only count notifications created AFTER the user last viewed them
  useFocusEffect(
    useCallback(() => {
      fetch(`${API_BASE}/api/notifications?limit=50`)
        .then(r => r.ok ? r.json() : [])
        .then((data: Array<{ createdAt: string }>) => {
          if (!Array.isArray(data)) { setNotifUnread(0); return; }
          const count = lastNotifViewedAt === 0
            ? data.length
            : data.filter(n => new Date(n.createdAt).getTime() > lastNotifViewedAt).length;
          setNotifUnread(count);
        })
        .catch(() => {});
    }, [lastNotifViewedAt])
  );

  // Re-fetch settings whenever the home tab is focused → picks up admin changes live
  useFocusEffect(
    useCallback(() => {
      refreshSettings();
    }, [refreshSettings])
  );

  // Parse testimonials from websiteConfig
  const testimonials: Testimonial[] = React.useMemo(() => {
    try {
      const cfg = JSON.parse(appSettings.websiteConfig || "{}");
      return Array.isArray(cfg.testimonials) ? cfg.testimonials : [];
    } catch {
      return [];
    }
  }, [appSettings.websiteConfig]);

  let heroSections: HeroSection[] = [];
  try {
    heroSections = JSON.parse(appSettings.heroSections || "[]");
  } catch {
    heroSections = [];
  }

  const filteredCourses = courses.filter((c) => {
    const matchCat = selectedCategory === "All" || c.category.includes(selectedCategory);
    const matchSearch = !searchText || c.title.toLowerCase().includes(searchText.toLowerCase()) || c.instructor.toLowerCase().includes(searchText.toLowerCase());
    return matchCat && matchSearch;
  });

  // Build educators list from real API data, enriched with per-educator course stats
  const educators = React.useMemo(() => {
    return educatorsList
      .map((info) => {
        const fullName = `${info.name} ${info.lastName}`.trim();
        const edCourses = courses.filter(
          (c) => c.instructor.toLowerCase() === fullName.toLowerCase() ||
                 c.instructor.toLowerCase() === info.name.toLowerCase()
        );
        const ratedCourses = edCourses.filter((c) => c.rating > 0);
        const avgRating = ratedCourses.length > 0
          ? ratedCourses.reduce((s, c) => s + c.rating, 0) / ratedCourses.length
          : 0;
        return { info, courseCount: edCourses.length, avgRating };
      })
      .filter((e) => e.courseCount > 0);
  }, [educatorsList, courses]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshCourses();
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const bgColor = appSettings.appBgColor || colors.background;
  const cardColor = appSettings.appCardColor || colors.card;
  const headerBgDark = isColorDark(bgColor);
  const greetingColor = headerBgDark ? "#f8f8ff" : "#0d0d0d";
  const taglineColor = headerBgDark ? "rgba(255,255,255,0.65)" : "#7c7c9a";
  const sectionTitleColor = headerBgDark ? "#f8f8ff" : "#0d0d0d";
  const sectionMutedColor = headerBgDark ? "rgba(255,255,255,0.5)" : "#7c7c9a";

  return (
    <AnimatedTabScreen>
    <View style={{ flex: 1, backgroundColor: bgColor }}>
      {/* Header */}
      <View style={{ paddingTop: topPad, paddingHorizontal: 20, paddingBottom: 14, backgroundColor: bgColor }}>
        {/* Top row: avatar | greeting (center) | bell */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          {/* Avatar — taps to profile */}
          <Pressable onPress={() => router.push("/(tabs)/profile")} style={{ width: 42, height: 42 }}>
            <View style={{
              width: 42, height: 42, borderRadius: 21,
              backgroundColor: appSettings.appPrimaryColor || colors.primary,
              alignItems: "center", justifyContent: "center",
              overflow: "hidden",
              borderWidth: 2, borderColor: (appSettings.appPrimaryColor || colors.primary) + "60",
            }}>
              {user?.avatar ? (
                <Image source={{ uri: user.avatar }} style={{ width: 42, height: 42, borderRadius: 21 }} />
              ) : (
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#fff" }}>
                  {(user?.name || "L").charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
          </Pressable>

          {/* Centered greeting */}
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 13, color: greetingColor, fontWeight: "700" }}>
              {getGreeting()}
            </Text>
            {appSettings.homeTagline ? (
              <Text style={{ fontSize: 11, color: taglineColor, marginTop: 1, fontWeight: "600" }}>
                {appSettings.homeTagline}
              </Text>
            ) : null}
          </View>

          {/* Bell */}
          <Pressable
            onPress={() => {
              const now = Date.now();
              AsyncStorage.setItem("lastNotifViewedAt", String(now)).catch(() => {});
              setLastNotifViewedAt(now);
              setNotifUnread(0);
              router.push("/notifications");
            }}
            style={{
              width: 42, height: 42, borderRadius: 21,
              backgroundColor: colors.card,
              alignItems: "center", justifyContent: "center",
              borderWidth: 1, borderColor: colors.border,
            }}
          >
            <Ionicons
              name="notifications"
              size={22}
              color={notifUnread > 0
                ? (appSettings.appPrimaryColor || colors.primary)
                : isColorDark(colors.card) ? "#9090a8" : "#8888aa"}
            />
            {notifUnread > 0 && (
              <View style={{
                position: "absolute", top: 5, right: 5,
                minWidth: 16, height: 16, borderRadius: 8,
                backgroundColor: "#ef4444",
                alignItems: "center", justifyContent: "center",
                paddingHorizontal: 3,
                borderWidth: 1.5, borderColor: bgColor,
              }}>
                <Text style={{ fontSize: 9, fontWeight: "900", color: "#fff", lineHeight: 12 }}>
                  {notifUnread > 99 ? "99+" : notifUnread}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Search bar */}
        <View style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.card,
          borderRadius: 14,
          paddingHorizontal: 14,
          height: 50,
          borderWidth: 1.5,
          borderColor: searchText ? colors.primary + "99" : colors.border,
          gap: 10,
        }}>
          <Text style={{ fontSize: 16, color: searchText ? colors.primary : colors.mutedForeground }}>🔍</Text>
          <TextInput
            style={{ flex: 1, fontSize: 14, color: colors.cardForeground }}
            placeholder="Search courses, topics, exams..."
            placeholderTextColor={colors.mutedForeground}
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText("")} hitSlop={8} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.mutedForeground, lineHeight: 16 }}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 110 : 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* XP bar */}
        {user && (
          <View style={{ paddingHorizontal: 20, marginBottom: 4 }}>
            <XPBar xp={user.xp} level={user.level} />
          </View>
        )}

        {/* Testimonial carousel — replaces streak banner */}
        {testimonials.length > 0 && !searchText && selectedCategory === "All" && (
          <TestimonialCarousel items={testimonials} />
        )}

        {/* Category chips */}
        {appSettings.showCategoryFilter && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}
          >
            {CATEGORIES.map((cat) => (
              <CategoryPill
                key={cat}
                label={cat}
                selected={selectedCategory === cat}
                onPress={() => setSelectedCategory(cat)}
              />
            ))}
          </ScrollView>
        )}

        {/* Hero Carousel (when no search) */}
        {!searchText && selectedCategory === "All" && heroSections.length > 0 && (
          <HeroCarousel sections={heroSections} primaryColor={appSettings.appPrimaryColor} />
        )}

        {/* Live Now strip */}
        {liveSessions.length > 0 && !searchText && selectedCategory === "All" && (
          <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <LiveBadge />
                <Text style={{ fontSize: 18, fontWeight: "800", color: sectionTitleColor, letterSpacing: -0.3 }}>Live Now</Text>
              </View>
              <Text style={{ fontSize: 12, color: sectionMutedColor }}>{liveSessions.length} live</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {liveSessions.map(ls => (
                <Pressable
                  key={ls.id}
                  onPress={() => router.push(`/live/${ls.id}` as never)}
                  style={({ pressed }) => ({
                    width: 220,
                    backgroundColor: colors.card,
                    borderRadius: 16,
                    overflow: "hidden",
                    borderWidth: 1.5,
                    borderColor: "#ef4444" + "60",
                    opacity: pressed ? 0.8 : 1,
                    shadowColor: "#ef4444",
                    shadowOpacity: 0.18,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 4,
                  })}
                >
                  <View style={{ width: "100%", height: 110, backgroundColor: "#1a0a0a" }}>
                    {ls.thumbnail ? (
                      <Image source={{ uri: ls.thumbnail }} style={{ width: "100%", height: 110 }} resizeMode="cover" />
                    ) : (
                      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                        <Text style={{ fontSize: 36 }}>📡</Text>
                      </View>
                    )}
                    {ls.thumbnail && <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.3)" }} />}
                    <View style={{ position: "absolute", top: 8, left: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#ef4444", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 14 }}>
                      <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: "white" }} />
                      <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>LIVE</Text>
                    </View>
                    <View style={{ position: "absolute", bottom: 6, right: 8, flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 }}>
                      <Text style={{ color: "#fff", fontSize: 10 }}>👁</Text>
                      <Text style={{ color: "#fff", fontSize: 10, fontWeight: "600" }}>{ls.viewerCount}</Text>
                    </View>
                  </View>
                  <View style={{ padding: 10 }}>
                    <Text numberOfLines={2} style={{ color: colors.foreground, fontWeight: "700", fontSize: 13, lineHeight: 18 }}>{ls.title}</Text>
                    {ls.educatorName ? <Text numberOfLines={1} style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 3 }}>{ls.educatorName}</Text> : null}
                    {ls.subject ? <Text numberOfLines={1} style={{ color: "#ef4444", fontSize: 10, fontWeight: "700", marginTop: 2 }}>{ls.subject}</Text> : null}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Upcoming Sessions strip */}
        {upcomingSessions.length > 0 && !searchText && selectedCategory === "All" && (
          <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <LiveDot />
                <Text style={{ fontSize: 18, fontWeight: "800", color: sectionTitleColor, letterSpacing: -0.3 }}>Upcoming Live Classes</Text>
              </View>
              <Text style={{ fontSize: 12, color: sectionMutedColor }}>{upcomingSessions.length} scheduled</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {upcomingSessions.map(ls => (
                <Pressable
                  key={ls.id}
                  onPress={() => router.push(`/live/${ls.id}` as never)}
                  style={({ pressed }) => ({
                    width: 220,
                    backgroundColor: colors.card,
                    borderRadius: 16,
                    overflow: "hidden",
                    borderWidth: 1.5,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                    shadowColor: "#000",
                    shadowOpacity: 0.08,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 2,
                  })}
                >
                  <View style={{ width: "100%", height: 110, backgroundColor: colors.background }}>
                    {ls.thumbnail ? (
                      <Image source={{ uri: ls.thumbnail }} style={{ width: "100%", height: 110 }} resizeMode="cover" />
                    ) : (
                      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                        <Text style={{ fontSize: 36 }}>📡</Text>
                      </View>
                    )}
                    {ls.thumbnail && <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.25)" }} />}
                    <View style={{ position: "absolute", top: 8, left: 8, backgroundColor: "#1e3a5f", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 14 }}>
                      <Text style={{ color: "#93c5fd", fontSize: 10, fontWeight: "800" }}>UPCOMING</Text>
                    </View>
                  </View>
                  <View style={{ padding: 10 }}>
                    <Text numberOfLines={2} style={{ color: colors.foreground, fontWeight: "700", fontSize: 13, lineHeight: 18 }}>{ls.title}</Text>
                    {ls.educatorName ? <Text numberOfLines={1} style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 3 }}>{ls.educatorName}</Text> : null}
                    {ls.scheduledAt ? (
                      <Text numberOfLines={1} style={{ color: "#60a5fa", fontSize: 10, fontWeight: "700", marginTop: 4 }}>
                        🕐 {new Date(ls.scheduledAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Course list */}
        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", color: sectionTitleColor, letterSpacing: -0.3 }}>
              {searchText ? "Search Results" : selectedCategory === "All" ? "All Courses" : selectedCategory}
            </Text>
            {!searchText && (
              <Text style={{ fontSize: 12, color: sectionMutedColor }}>
                {filteredCourses.length} courses
              </Text>
            )}
          </View>

          {filteredCourses.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: 50 }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: sectionTitleColor }}>No courses found</Text>
              <Text style={{ fontSize: 13, color: sectionMutedColor, marginTop: 6 }}>
                Try different keywords or categories
              </Text>
            </View>
          ) : (
            filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onPress={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
                onBookmark={() => toggleBookmark(course.id)}
                isBookmarked={user?.bookmarks.includes(course.id)}
              />
            ))
          )}
        </View>

        {/* Recorded Lectures strip */}
        {recordings.length > 0 && !searchText && selectedCategory === "All" && (
          <View style={{ marginBottom: 24, marginTop: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 18 }}>🎥</Text>
                <Text style={{ fontSize: 18, fontWeight: "800", color: sectionTitleColor, letterSpacing: -0.3 }}>Recorded Lectures</Text>
              </View>
              <Text style={{ fontSize: 12, color: sectionMutedColor }}>{recordings.length} recording{recordings.length !== 1 ? "s" : ""}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {recordings.map(rec => (
                <Pressable
                  key={rec.id}
                  onPress={() => router.push(`/recording/${rec.id}` as never)}
                  style={({ pressed }) => ({
                    width: 200,
                    backgroundColor: colors.card,
                    borderRadius: 16,
                    overflow: "hidden",
                    borderWidth: 1.5,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                    shadowColor: "#000",
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: 5,
                  })}
                >
                  <View style={{ width: "100%", height: 100, backgroundColor: colors.secondary }}>
                    {rec.thumbnail ? (
                      <Image source={{ uri: rec.thumbnail }} style={{ width: "100%", height: 100 }} resizeMode="cover" />
                    ) : (
                      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                        <Text style={{ fontSize: 32 }}>🎬</Text>
                      </View>
                    )}
                    {rec.thumbnail && <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.35)" }} />}
                    <View style={{ position: "absolute", top: 7, left: 8, backgroundColor: "#5b21b6cc", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 14 }}>
                      <Text style={{ color: "#ddd6fe", fontSize: 9, fontWeight: "800" }}>RECORDED</Text>
                    </View>
                    {rec.duration > 0 && (
                      <View style={{ position: "absolute", bottom: 6, right: 8, backgroundColor: "rgba(0,0,0,0.7)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 }}>
                        <Text style={{ color: "#fff", fontSize: 10, fontWeight: "600" }}>
                          {Math.floor(rec.duration / 60)}:{String(rec.duration % 60).padStart(2, "0")}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={{ padding: 10 }}>
                    <Text numberOfLines={2} style={{ color: colors.foreground, fontWeight: "700", fontSize: 12, lineHeight: 17 }}>{rec.title}</Text>
                    {rec.educatorName ? <Text numberOfLines={1} style={{ color: colors.mutedForeground, fontSize: 10, marginTop: 3 }}>{rec.educatorName}</Text> : null}
                    <Text style={{ color: "#a78bfa", fontSize: 9, fontWeight: "600", marginTop: 4 }}>
                      {new Date(rec.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Educators strip ── */}
        {educators.length > 0 && !searchText && (
          <View style={{ marginTop: 28, marginBottom: 8 }}>
            {/* Section header */}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 18 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: sectionTitleColor, letterSpacing: -0.3 }}>
                Our Educators
              </Text>
              <Text style={{ fontSize: 12, color: sectionMutedColor }}>
                {educators.length} instructors
              </Text>
            </View>

            {/* Horizontal avatar scroll */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }}
            >
              {educators.map(({ info, courseCount, avgRating }) => {
                const fullName = `${info.name} ${info.lastName}`.trim();
                return (
                  <EducatorCard
                    key={info.id}
                    info={info}
                    courseCount={courseCount}
                    avgRating={avgRating}
                    onPress={() =>
                      router.push({
                        pathname: "/educator/[name]",
                        params: { name: fullName },
                      })
                    }
                  />
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Continue Learning */}
        {user && user.enrolledCourses.length > 0 && !searchText && selectedCategory === "All" && (
          <View style={{ marginTop: 28, marginBottom: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: sectionTitleColor, letterSpacing: -0.3 }}>
                Continue Learning
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/courses")}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.primary }}>See all</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
              {recentCourses
                .filter((c) => user.enrolledCourses.includes(c.id))
                .map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    compact
                    onPress={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
                    onBookmark={() => toggleBookmark(course.id)}
                    isBookmarked={user?.bookmarks.includes(course.id)}
                  />
                ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </View>
    </AnimatedTabScreen>
  );
}
