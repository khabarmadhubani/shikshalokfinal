import { router } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CourseCard } from "@/components/CourseCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function BookmarksScreen() {
  const colors = useColors();
  const { user, courses, toggleBookmark } = useApp();
  const insets = useSafeAreaInsets();
  const bookmarked = courses.filter((c) => user?.bookmarks.includes(c.id));
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    title: { fontSize: 22, fontWeight: "800", color: colors.foreground },
    content: { paddingHorizontal: 20, paddingBottom: Platform.OS === "web" ? 100 : 90 },
    empty: { alignItems: "center", paddingVertical: 80 },
    emptyText: { fontSize: 16, fontWeight: "600", color: colors.mutedForeground, marginTop: 12 },
    emptySub: { fontSize: 13, color: colors.mutedForeground, marginTop: 4, textAlign: "center" },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={{ paddingRight: 4 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground }}>←</Text>
        </Pressable>
        <Text style={s.title}>Saved Courses</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {bookmarked.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>No saved courses yet</Text>
            <Text style={s.emptySub}>Bookmark courses you want to{"\n"}revisit later</Text>
          </View>
        ) : (
          bookmarked.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onPress={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
              onBookmark={() => toggleBookmark(course.id)}
              isBookmarked
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
