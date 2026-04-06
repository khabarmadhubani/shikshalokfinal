import { AnimatedTabScreen } from "@/components/AnimatedTabScreen";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CategoryPill } from "@/components/CategoryPill";
import { CourseCard } from "@/components/CourseCard";
import { PageHero } from "@/components/PageHero";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const CATEGORIES = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science", "English"];

export default function CoursesScreen() {
  const colors = useColors();
  const { courses, user, toggleBookmark, enrollCourse, appSettings } = useApp();
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchText, setSearchText] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const pageCfg = useMemo(() => {
    try {
      const parsed = JSON.parse(appSettings.pageConfigs);
      return parsed.courses ?? {};
    } catch { return {}; }
  }, [appSettings.pageConfigs]);
  const pageBg = pageCfg.bgColor || colors.background;
  const pageText = pageCfg.textColor || colors.foreground;

  const filteredCourses = courses.filter((c) => {
    const matchCat = selectedCategory === "All" || c.category === selectedCategory;
    const matchSearch = !searchText || c.title.toLowerCase().includes(searchText.toLowerCase()) || c.instructor.toLowerCase().includes(searchText.toLowerCase());
    const matchPrice = priceFilter === "all" || (priceFilter === "free" && c.isFree) || (priceFilter === "paid" && !c.isFree);
    return matchCat && matchSearch && matchPrice;
  });

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: pageBg },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 16,
      backgroundColor: pageBg,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14,
    },
    title: {
      fontSize: 26,
      fontWeight: "900",
      color: pageText,
    },
    filterBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 50,
      borderWidth: 1.5,
      borderColor: showFilter ? colors.primary : colors.border,
      backgroundColor: showFilter ? colors.primary + "10" : colors.card,
    },
    filterBtnText: {
      fontSize: 13,
      fontWeight: "600",
      color: showFilter ? colors.primary : colors.mutedForeground,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      paddingHorizontal: 14,
      height: 46,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 14,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: colors.foreground,
      marginLeft: 8,
    },
    filterPanel: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.mutedForeground,
      marginBottom: 8,
      textTransform: "uppercase",
    },
    filterPills: {
      flexDirection: "row",
      gap: 8,
    },
    pill: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 50,
      borderWidth: 1.5,
    },
    pillText: {
      fontSize: 13,
      fontWeight: "600",
    },
    content: { paddingHorizontal: 20, paddingBottom: Platform.OS === "web" ? 100 : 120, backgroundColor: pageBg },
    countText: {
      fontSize: 13,
      color: colors.mutedForeground,
      marginBottom: 12,
    },
  });

  return (
    <AnimatedTabScreen>
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.titleRow}>
          <Text style={s.title}>Courses</Text>
          <Pressable style={s.filterBtn} onPress={() => setShowFilter((p) => !p)}>
            <Text style={s.filterBtnText}>Filter</Text>
          </Pressable>
        </View>
        <View style={s.searchBar}>
          <Text style={{ fontSize: 16, color: searchText ? colors.primary : colors.mutedForeground }}>🔍</Text>
          <TextInput
            style={s.searchInput}
            placeholder="Search courses or instructors..."
            placeholderTextColor={colors.mutedForeground}
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText("")} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.mutedForeground, lineHeight: 16 }}>✕</Text>
            </Pressable>
          )}
        </View>
        {showFilter && (
          <View style={s.filterPanel}>
            <Text style={s.filterLabel}>Price</Text>
            <View style={s.filterPills}>
              {(["all", "free", "paid"] as const).map((p) => (
                <Pressable
                  key={p}
                  style={[
                    s.pill,
                    {
                      backgroundColor: priceFilter === p ? colors.primary : "transparent",
                      borderColor: priceFilter === p ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setPriceFilter(p)}
                >
                  <Text
                    style={[
                      s.pillText,
                      { color: priceFilter === p ? colors.primaryForeground : colors.mutedForeground },
                    ]}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIES.map((cat) => (
            <CategoryPill
              key={cat}
              label={cat}
              selected={selectedCategory === cat}
              onPress={() => setSelectedCategory(cat)}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: pageBg }}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <PageHero
          config={pageCfg}
          onCtaPress={pageCfg.heroCourseId ? () => router.push({ pathname: "/course/[id]", params: { id: pageCfg.heroCourseId } }) : undefined}
        />
        <Text style={s.countText}>{filteredCourses.length} courses found</Text>
        {filteredCourses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            onPress={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
            onBookmark={() => toggleBookmark(course.id)}
            isBookmarked={user?.bookmarks.includes(course.id)}
          />
        ))}
      </ScrollView>
    </View>
    </AnimatedTabScreen>
  );
}
