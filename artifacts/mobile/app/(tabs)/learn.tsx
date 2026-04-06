import { AnimatedTabScreen } from "@/components/AnimatedTabScreen";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageHero } from "@/components/PageHero";
import { useApp } from "@/context/AppContext";
import type { Course, EducatorNotification } from "@/context/AppContext";
import { InlineVideoPlayer } from "@/components/InlineVideoPlayer";
import { API_BASE } from "@/lib/api";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

const CATEGORY_SCHEME: Record<string, { top: string; mid: string; bottom: string; accent: string }> = {
  Mathematics:        { top: "#0f0c29", mid: "#302b63", bottom: "#4527a0", accent: "#a78bfa" },
  Physics:            { top: "#1a0500", mid: "#7f0000", bottom: "#c62828", accent: "#fb923c" },
  Chemistry:          { top: "#00170e", mid: "#004d40", bottom: "#00695c", accent: "#34d399" },
  Biology:            { top: "#1a0033", mid: "#6a0572", bottom: "#9c27b0", accent: "#f472b6" },
  "Computer Science": { top: "#001f3f", mid: "#0d47a1", bottom: "#1565c0", accent: "#60a5fa" },
  English:            { top: "#1a0f00", mid: "#e65100", bottom: "#ef6c00", accent: "#fbbf24" },
  default:            { top: "#0d0d1a", mid: "#1a1a3e", bottom: "#2d2b6e", accent: "#818cf8" },
};

function getScheme(category?: string) {
  return CATEGORY_SCHEME[category ?? ""] ?? CATEGORY_SCHEME.default;
}

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1) + "k";
  return String(n);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Unified feed item ────────────────────────────────────────────────────────
type StandaloneReel = {
  kind: "reel";
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  educatorName: string;
  viewsCount: number;
  likesCount: number;
};

type CourseReel = {
  kind: "course";
  course: Course;
};

type FeedItem = StandaloneReel | CourseReel;

// ─── Standalone reel card ─────────────────────────────────────────────────────
function StandaloneReelItem({
  reel,
  isActive,
  screenFocused,
  itemHeight,
}: {
  reel: StandaloneReel;
  isActive: boolean;
  screenFocused: boolean;
  itemHeight: number;
}) {
  const scheme = getScheme();
  const [liked, setLiked] = useState(false);
  const [localLikes, setLocalLikes] = useState(reel.likesCount);
  const viewTracked = useRef(false);

  useEffect(() => {
    if (isActive && !viewTracked.current) {
      viewTracked.current = true;
      fetch(`${API_BASE}/api/reels/${reel.id}/view`, { method: "POST" }).catch(() => {});
    }
    if (!isActive) viewTracked.current = false;
  }, [isActive, reel.id]);

  return (
    <View style={{ width: SCREEN_W, height: itemHeight, overflow: "hidden" }}>
      {reel.videoUrl && isActive && screenFocused ? (
        <InlineVideoPlayer
          url={reel.videoUrl}
          style={StyleSheet.absoluteFill}
          loop
          autoPlay
          isActive={isActive && screenFocused}
          minimalControls
          muted
        />
      ) : reel.thumbnailUrl ? (
        <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: "#000" }}>
          {/* Can't use Image easily here, just show a bg color */}
          <View style={{ flex: 1, backgroundColor: scheme.top }} />
        </View>
      ) : (
        <>
          <View style={{ position: "absolute", inset: 0, backgroundColor: scheme.top }} />
          <View style={{ position: "absolute", top: "25%", left: 0, right: 0, bottom: 0, backgroundColor: scheme.mid, opacity: 0.8 }} />
          <View style={{ position: "absolute", top: "55%", left: 0, right: 0, bottom: 0, backgroundColor: scheme.bottom, opacity: 0.75 }} />
        </>
      )}

      <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.45)" }} pointerEvents="none" />

      {/* "REEL" badge */}
      <View style={{ position: "absolute", top: 20, left: 14, backgroundColor: scheme.accent + "cc", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900", letterSpacing: 1 }}>🎬 SHORT REEL</Text>
      </View>

      {/* Right action buttons */}
      <View style={{ position: "absolute", right: 14, bottom: 160, gap: 22, alignItems: "center" }}>
        <Pressable
          onPress={() => Share.share({ message: `Check out "${reel.title}" on ${appSettings.platformName || "ShikshaLok"}!` })}
          style={{ alignItems: "center", gap: 4 }}
        >
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 22 }}>📤</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700" }}>Share</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            const nowLiked = !liked;
            setLiked(nowLiked);
            setLocalLikes(p => nowLiked ? p + 1 : Math.max(0, p - 1));
            fetch(`${API_BASE}/api/reels/${reel.id}/${nowLiked ? "like" : "unlike"}`, { method: "POST" }).catch(() => {});
          }}
          style={{ alignItems: "center", gap: 4 }}
        >
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 24 }}>{liked ? "❤️" : "🤍"}</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700" }}>
            {formatCount(localLikes)}
          </Text>
        </Pressable>
      </View>

      {/* Bottom info */}
      <View style={{ position: "absolute", bottom: 28, left: 16, right: 76 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: scheme.accent + "35", borderWidth: 2, borderColor: scheme.accent, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 15, fontWeight: "900", color: "#fff" }}>{reel.educatorName.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "900" }}>@{reel.educatorName}</Text>
        </View>

        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", lineHeight: 22, marginBottom: 6 }} numberOfLines={2}>
          {reel.title}
        </Text>
        {reel.description ? (
          <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 12, lineHeight: 17, marginBottom: 8 }} numberOfLines={2}>
            {reel.description}
          </Text>
        ) : null}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 11 }}>👁 {formatCount(reel.viewsCount)} views</Text>
          <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 11 }}>❤️ {formatCount(localLikes)}</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Course reel card ─────────────────────────────────────────────────────────
function CourseReelItem({
  course,
  isActive,
  screenFocused,
  itemHeight,
  following,
  followersCount,
  onEducatorPress,
  onFollow,
  onCoursePress,
}: {
  course: Course;
  isActive: boolean;
  screenFocused: boolean;
  itemHeight: number;
  following: boolean;
  followersCount: number;
  onEducatorPress: (name: string) => void;
  onFollow: (name: string, follow: boolean) => void;
  onCoursePress: (id: string) => void;
}) {
  const scheme = getScheme(course.category);
  const [liked, setLiked] = useState(false);
  const [localLikes, setLocalLikes] = useState(course.likesCount ?? 0);
  const [saved, setSaved] = useState(false);
  const initial = course.instructor.charAt(0).toUpperCase();
  const viewTracked = useRef(false);

  useEffect(() => {
    if (isActive && !viewTracked.current) {
      viewTracked.current = true;
      fetch(`${API_BASE}/api/courses/${course.id}/reel-view`, { method: "POST" }).catch(() => {});
    }
    if (!isActive) viewTracked.current = false;
  }, [isActive, course.id]);

  return (
    <View style={{ width: SCREEN_W, height: itemHeight, overflow: "hidden" }}>
      {course.introVideoUrl && isActive && screenFocused ? (
        <InlineVideoPlayer
          url={course.introVideoUrl}
          style={StyleSheet.absoluteFill}
          loop
          autoPlay
          isActive={isActive && screenFocused}
          minimalControls
          muted
        />
      ) : (
        <>
          <View style={{ position: "absolute", inset: 0, backgroundColor: scheme.top }} />
          <View style={{ position: "absolute", top: "25%", left: 0, right: 0, bottom: 0, backgroundColor: scheme.mid, opacity: 0.8 }} />
          <View style={{ position: "absolute", top: "55%", left: 0, right: 0, bottom: 0, backgroundColor: scheme.bottom, opacity: 0.75 }} />
        </>
      )}

      {!course.introVideoUrl && (
        <>
          <View style={{ position: "absolute", top: itemHeight * 0.08, right: -70, width: 260, height: 260, borderRadius: 130, backgroundColor: scheme.accent + "0e" }} />
          <View style={{ position: "absolute", top: itemHeight * 0.28, left: -55, width: 200, height: 200, borderRadius: 100, backgroundColor: scheme.accent + "09" }} />
        </>
      )}

      {course.introVideoUrl && (
        <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.45)" }} pointerEvents="none" />
      )}

      <View style={{ position: "absolute", right: 14, bottom: 160, gap: 22, alignItems: "center" }}>
        <Pressable
          onPress={() => Share.share({ message: `Check out "${course.title}" by @${course.instructor} on ${appSettings.platformName || "ShikshaLok"}!` })}
          style={{ alignItems: "center", gap: 4 }}
        >
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 22 }}>📤</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700" }}>Share</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            const nowLiked = !liked;
            setLiked(nowLiked);
            setLocalLikes(p => nowLiked ? p + 1 : Math.max(0, p - 1));
            fetch(`${API_BASE}/api/courses/${course.id}/${nowLiked ? "like" : "unlike"}`, { method: "POST" }).catch(() => {});
          }}
          style={{ alignItems: "center", gap: 4 }}
        >
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 24 }}>{liked ? "❤️" : "🤍"}</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700" }}>
            {formatCount(localLikes)}
          </Text>
        </Pressable>

        <Pressable onPress={() => setSaved(p => !p)} style={{ alignItems: "center", gap: 4 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 22 }}>{saved ? "🔖" : "💾"}</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700" }}>Save</Text>
        </Pressable>
      </View>

      <View style={{ position: "absolute", bottom: 28, left: 16, right: 76 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
          <Pressable onPress={() => onEducatorPress(course.instructor)} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: scheme.accent + "35", borderWidth: 2, borderColor: scheme.accent, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 15, fontWeight: "900", color: "#fff" }}>{initial}</Text>
            </View>
            <View>
              <Text style={{ color: "#fff", fontSize: 14, fontWeight: "900" }}>@{course.instructor}</Text>
              <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11 }}>
                {formatCount(followersCount)} followers
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => onFollow(course.instructor, !following)}
            style={{
              backgroundColor: following ? "rgba(255,255,255,0.15)" : scheme.accent,
              borderRadius: 20,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderWidth: 1,
              borderColor: following ? "rgba(255,255,255,0.3)" : scheme.accent + "cc",
            }}
          >
            <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900" }}>
              {following ? "✓ Following" : "+ Follow"}
            </Text>
          </Pressable>
        </View>

        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", lineHeight: 22, marginBottom: 6 }} numberOfLines={2}>
          {course.title}
        </Text>
        <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 12, lineHeight: 17, marginBottom: 12 }} numberOfLines={2}>
          {course.description || `${course.lessonsCount} lessons · ${course.duration}`}
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <View style={{ backgroundColor: course.isFree ? "#10b98130" : scheme.accent + "30", borderWidth: 1, borderColor: course.isFree ? "#10b98160" : scheme.accent + "60", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
            <Text style={{ color: course.isFree ? "#10b981" : scheme.accent, fontSize: 12, fontWeight: "900" }}>
              {course.isFree ? "FREE" : `₹${course.price.toLocaleString()}`}
            </Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 11, flex: 1 }}>
            {course.studentsCount.toLocaleString()} enrolled
          </Text>
          <Pressable
            onPress={() => onCoursePress(course.id)}
            style={{
              backgroundColor: "#fff",
              borderRadius: 20,
              paddingHorizontal: 14,
              paddingVertical: 6,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Text style={{ color: "#000", fontSize: 11, fontWeight: "900" }}>View Course →</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ─── Notification banner ──────────────────────────────────────────────────────
function NotificationBanner({
  notif,
  onDismiss,
  onPress,
}: {
  notif: EducatorNotification;
  onDismiss: () => void;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        position: "absolute",
        top: 0,
        left: 12,
        right: 12,
        zIndex: 100,
        backgroundColor: "rgba(15,15,25,0.97)",
        borderRadius: 14,
        padding: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.12)",
      }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#7B61FF30", borderWidth: 1.5, borderColor: "#7B61FF", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 16 }}>🔔</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: "700", marginBottom: 2 }}>
          {notif.educator} · New Course
        </Text>
        <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }} numberOfLines={1}>
          {notif.courseTitle}
        </Text>
      </View>
      <Pressable onPress={(e) => { e.stopPropagation(); onDismiss(); }} hitSlop={12}>
        <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 18, lineHeight: 18 }}>✕</Text>
      </Pressable>
    </Pressable>
  );
}

// ─── Main screen ───────────────────────────────────────────────────────────────
export default function LearnScreen() {
  const {
    appSettings,
    courses,
    followedEducators,
    educatorFollowersMap,
    educatorNotifications,
    followEducator,
    unfollowEducator,
    dismissEducatorNotification,
  } = useApp();
  const insets = useSafeAreaInsets();
  const [activeIndex, setActiveIndex] = useState(0);
  const [screenFocused, setScreenFocused] = useState(true);
  const flatListRef = useRef<FlatList>(null);
  const [containerHeight, setContainerHeight] = useState(0);

  const pageCfg = useMemo(() => {
    try { return JSON.parse(appSettings.pageConfigs)?.learn ?? {}; } catch { return {}; }
  }, [appSettings.pageConfigs]);

  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, [])
  );

  // Fallback height before layout is measured
  const tabBarHeight = Platform.OS === "web" ? 60 : 80;
  const topBarHeight = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const fallbackHeight = SCREEN_H - tabBarHeight - topBarHeight;
  const itemHeight = containerHeight > 0 ? containerHeight : fallbackHeight;

  // ── Fetch standalone reels — sorted: high likes first, then randomized ────
  const [standaloneReels, setStandaloneReels] = useState<StandaloneReel[]>([]);
  useEffect(() => {
    fetch(`${API_BASE}/api/reels?status=active&limit=50`)
      .then(r => r.json())
      .then((data: { reels: Array<{ id: string; title: string; description: string; videoUrl: string; thumbnailUrl: string | null; educatorName: string; viewsCount: number; likesCount: number }> }) => {
        const all = data.reels.map(r => ({ kind: "reel" as const, ...r }));
        // High-likes reels first (descending), zero-likes reels randomized
        const withLikes = all.filter(r => r.likesCount > 0).sort((a, b) => b.likesCount - a.likesCount);
        const noLikes = shuffle(all.filter(r => r.likesCount === 0));
        setStandaloneReels([...withLikes, ...noLikes]);
      })
      .catch(() => {});
  }, []);

  // ── Stable feed: merge standalone reels + course reels ─────────────────────
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const seenCourseIds = useRef(new Set<string>());

  useEffect(() => {
    const filtered = courses.filter(c => !!c.category);
    if (filtered.length === 0 && standaloneReels.length === 0) return;

    const courseItems: CourseReel[] = [];
    if (seenCourseIds.current.size === 0) {
      const shuffled = shuffle(filtered);
      shuffled.forEach(c => {
        seenCourseIds.current.add(c.id);
        courseItems.push({ kind: "course", course: c });
      });
    } else {
      const newOnes = filtered.filter(c => !seenCourseIds.current.has(c.id));
      newOnes.forEach(c => {
        seenCourseIds.current.add(c.id);
        courseItems.push({ kind: "course", course: c });
      });
    }

    setFeed(prev => {
      const existingCourseIds = new Set(
        prev.filter(f => f.kind === "course").map(f => (f as CourseReel).course.id)
      );
      const newCourseItems = courseItems.filter(c => !existingCourseIds.has(c.course.id));

      const existingReelIds = new Set(
        prev.filter(f => f.kind === "reel").map(f => (f as StandaloneReel).id)
      );
      const newReelItems = standaloneReels.filter(r => !existingReelIds.has(r.id));

      if (newCourseItems.length === 0 && newReelItems.length === 0) return prev;

      if (prev.length === 0) {
        const combined: FeedItem[] = [];
        const courseArr: FeedItem[] = shuffle([...courseItems]);
        const reelArr: FeedItem[] = [...standaloneReels];
        let ci = 0;
        let ri = 0;
        while (ci < courseArr.length || ri < reelArr.length) {
          if (ri < reelArr.length && (ci % 3 === 0 || ci >= courseArr.length)) {
            combined.push(reelArr[ri++]);
          } else if (ci < courseArr.length) {
            combined.push(courseArr[ci++]);
          }
        }
        return combined;
      }

      return [...prev, ...newReelItems, ...newCourseItems];
    });
  }, [courses, standaloneReels]);

  const activeNotif = educatorNotifications[0] ?? null;

  const onScroll = useCallback((e: any) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    const idx = Math.round(offsetY / itemHeight);
    if (idx !== activeIndex && idx >= 0 && idx < feed.length) {
      setActiveIndex(idx);
    }
  }, [activeIndex, itemHeight, feed.length]);

  const handleEducatorPress = (name: string) => {
    router.push({ pathname: "/educator/[name]", params: { name } });
  };

  const handleFollow = (name: string, follow: boolean) => {
    if (follow) followEducator(name);
    else unfollowEducator(name);
  };

  const handleCoursePress = (id: string) => {
    router.push({ pathname: "/course/[id]", params: { id } });
  };

  if (!appSettings.showReels) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 48 }}>📵</Text>
        <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 16 }}>Reels Disabled</Text>
        <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 8, textAlign: "center", paddingHorizontal: 40 }}>
          This feature has been turned off by the admin.
        </Text>
      </View>
    );
  }

  if (feed.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 48 }}>📭</Text>
        <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 16 }}>Loading reels…</Text>
      </View>
    );
  }

  const learnBg = pageCfg.bgColor || "#000";

  return (
    <AnimatedTabScreen>
    <View style={{ flex: 1, backgroundColor: learnBg }}>
      <PageHero
        config={pageCfg}
        onCtaPress={pageCfg.heroCourseId ? () => router.push({ pathname: "/course/[id]", params: { id: pageCfg.heroCourseId } }) : undefined}
      />
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0) setContainerHeight(h);
        }}
      >
      {activeNotif && (
        <View style={{ position: "absolute", top: 56, left: 0, right: 0, zIndex: 100 }}>
          <NotificationBanner
            notif={activeNotif}
            onDismiss={() => dismissEducatorNotification(activeNotif.id)}
            onPress={() => {
              dismissEducatorNotification(activeNotif.id);
              router.push({ pathname: "/course/[id]", params: { id: activeNotif.courseId } });
            }}
          />
        </View>
      )}

      {itemHeight > 0 && (
        <FlatList
          ref={flatListRef}
          data={feed}
          keyExtractor={(item, index) =>
            item.kind === "reel" ? `reel-${item.id}` : `course-${item.course.id}-${index}`
          }
          renderItem={({ item, index }) => {
            if (item.kind === "reel") {
              return (
                <StandaloneReelItem
                  reel={item}
                  isActive={index === activeIndex}
                  screenFocused={screenFocused}
                  itemHeight={itemHeight}
                />
              );
            }
            return (
              <CourseReelItem
                course={item.course}
                isActive={index === activeIndex}
                screenFocused={screenFocused}
                itemHeight={itemHeight}
                following={followedEducators.includes(item.course.instructor)}
                followersCount={educatorFollowersMap[item.course.instructor] ?? item.course.studentsCount}
                onEducatorPress={handleEducatorPress}
                onFollow={handleFollow}
                onCoursePress={handleCoursePress}
              />
            );
          }}
          pagingEnabled
          snapToInterval={itemHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={5}
          contentOffset={{ x: 0, y: 0 }}
          extraData={{ educatorFollowersMap, followedEducators }}
          style={{ flex: 1 }}
        />
      )}
      </View>
    </View>
    </AnimatedTabScreen>
  );
}
