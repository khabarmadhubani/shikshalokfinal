import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import type { Course } from "@/context/AppContext";

const EDUCATOR_BIO: Record<string, string> = {
  "Dr. Priya Sharma": "Expert in Mathematics with 12+ years of teaching JEE aspirants. Known for making calculus simple and intuitive.",
  "Rahul Verma": "Physics educator specialising in mechanics and thermodynamics. Trusted by 50,000+ students for JEE & NEET prep.",
  "Dr. Anita Kumar": "Organic Chemistry specialist with a PhD from IIT Delhi. Simplifies reaction mechanisms like no one else.",
  "Prof. S. Mehta": "English language expert with a focus on competitive exam grammar. Over 15 years of classroom experience.",
  "Arjun Patel": "Computer Science instructor and competitive programmer. Helped hundreds crack top tech company interviews.",
  "Dr. Meera Singh": "Biology educator for NEET with deep expertise in cell biology and genetics. Engaging visual teaching style.",
};

const EDUCATOR_SUBJECTS: Record<string, string> = {
  "Dr. Priya Sharma": "Mathematics",
  "Rahul Verma": "Physics",
  "Dr. Anita Kumar": "Chemistry",
  "Prof. S. Mehta": "English",
  "Arjun Patel": "Computer Science",
  "Dr. Meera Singh": "Biology",
};

const SUBJECT_ACCENT: Record<string, string> = {
  Mathematics: "#818cf8",
  Physics: "#fb923c",
  Chemistry: "#34d399",
  Biology: "#e879f9",
  "Computer Science": "#60a5fa",
  English: "#fbbf24",
};

function CourseRow({
  course,
  accent,
  onPress,
  onBuy,
}: {
  course: Course;
  accent: string;
  onPress: () => void;
  onBuy: () => void;
}) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: colors.card,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        opacity: pressed ? 0.88 : 1,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: "row",
        gap: 14,
        alignItems: "flex-start",
      })}
    >
      {/* Icon thumbnail */}
      <View style={{ width: 56, height: 56, borderRadius: 12, backgroundColor: accent + "20", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: accent + "40", flexShrink: 0 }}>
        <Text style={{ fontSize: 24 }}>
          {course.isPremium ? "⭐" : course.isFree ? "🎁" : "📖"}
        </Text>
      </View>

      {/* Details */}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "800", color: colors.foreground, lineHeight: 19, marginBottom: 4 }} numberOfLines={2}>
          {course.title}
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
          <Text style={{ fontSize: 11, color: colors.mutedForeground }}>⭐ {course.rating > 0 ? course.rating.toFixed(1) : "New"}</Text>
          <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{course.lessonsCount} lessons</Text>
          <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{course.duration}</Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 16, fontWeight: "900", color: course.isFree ? colors.success : colors.foreground }}>
            {course.isFree ? "FREE" : `₹${course.price.toLocaleString()}`}
          </Text>
          <Pressable
            onPress={onBuy}
            style={({ pressed }) => ({
              backgroundColor: pressed ? accent + "cc" : accent,
              paddingHorizontal: 16,
              paddingVertical: 7,
              borderRadius: 20,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>
              {course.isFree ? "Enroll Free" : "Buy Now"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export default function EducatorPage() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const colors = useColors();
  const { courses, followedEducators, followEducator, unfollowEducator } = useApp();
  const insets = useSafeAreaInsets();

  const educatorName = decodeURIComponent(name || "");
  const subject = EDUCATOR_SUBJECTS[educatorName] || "Education";
  const accent = SUBJECT_ACCENT[subject] || colors.primary;
  const bio = EDUCATOR_BIO[educatorName] || "An experienced educator dedicated to helping students succeed.";

  const educatorCourses = courses.filter(
    (c) => c.instructor.toLowerCase() === educatorName.toLowerCase()
  );

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;
  const initial = educatorName.charAt(0).toUpperCase();
  const isFollowing = followedEducators.includes(educatorName);

  const totalStudents = educatorCourses.reduce((s, c) => s + c.studentsCount, 0);
  const avgRating = educatorCourses.length > 0
    ? educatorCourses.filter((c) => c.rating > 0).reduce((s, c) => s + c.rating, 0) /
      Math.max(1, educatorCourses.filter((c) => c.rating > 0).length)
    : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 110 : 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero header */}
        <View style={{ backgroundColor: "#0f0f1a", paddingTop: topPad, paddingBottom: 28, paddingHorizontal: 20 }}>
          {/* Back button */}
          <Pressable
            onPress={() => router.back()}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 20, alignSelf: "flex-start" }}
          >
            <Text style={{ fontSize: 16, color: "rgba(255,255,255,0.7)" }}>←</Text>
            <Text style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", fontWeight: "600" }}>Back</Text>
          </Pressable>

          {/* Avatar + name */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 16 }}>
            <View style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: accent + "30",
              borderWidth: 2,
              borderColor: accent,
              alignItems: "center",
              justifyContent: "center",
            }}>
              <Text style={{ fontSize: 28, fontWeight: "900", color: accent }}>{initial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: "900", color: "#fff", lineHeight: 26 }}>{educatorName}</Text>
              <View style={{ backgroundColor: accent + "25", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, alignSelf: "flex-start", marginTop: 4, borderWidth: 1, borderColor: accent + "40" }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: accent }}>{subject}</Text>
              </View>
            </View>
          </View>

          {/* Bio */}
          <Text style={{ fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 19, marginBottom: 20 }}>
            {bio}
          </Text>

          {/* Stats + Follow button row */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", gap: 20 }}>
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 18, fontWeight: "900", color: "#fff" }}>{educatorCourses.length}</Text>
                <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>Courses</Text>
              </View>
              <View style={{ width: 1, backgroundColor: "rgba(255,255,255,0.1)" }} />
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 18, fontWeight: "900", color: "#fff" }}>
                  {totalStudents >= 1000 ? (totalStudents / 1000).toFixed(0) + "k+" : totalStudents}
                </Text>
                <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>Students</Text>
              </View>
              <View style={{ width: 1, backgroundColor: "rgba(255,255,255,0.1)" }} />
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 18, fontWeight: "900", color: "#fff" }}>
                  {avgRating > 0 ? avgRating.toFixed(1) : "—"}
                </Text>
                <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>Rating</Text>
              </View>
            </View>

            {/* Follow / Following button */}
            <Pressable
              onPress={() => isFollowing ? unfollowEducator(educatorName) : followEducator(educatorName)}
              style={({ pressed }) => ({
                backgroundColor: isFollowing ? "rgba(255,255,255,0.1)" : accent,
                borderRadius: 22,
                paddingHorizontal: 18,
                paddingVertical: 10,
                borderWidth: 1.5,
                borderColor: isFollowing ? "rgba(255,255,255,0.25)" : accent,
                opacity: pressed ? 0.8 : 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
              })}
            >
              <Text style={{ fontSize: 12, color: "#fff" }}>{isFollowing ? "✓" : "+"}</Text>
              <Text style={{ color: "#fff", fontSize: 13, fontWeight: "800" }}>
                {isFollowing ? "Following" : "Follow"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Courses section */}
        <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: "900", color: colors.foreground, marginBottom: 16, letterSpacing: -0.3 }}>
            Courses by {educatorName.split(" ")[0]}
          </Text>

          {educatorCourses.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: 50 }}>
              <Text style={{ fontSize: 40 }}>📭</Text>
              <Text style={{ fontSize: 16, fontWeight: "700", color: colors.foreground, marginTop: 12 }}>No courses yet</Text>
              <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 6, textAlign: "center" }}>
                This educator's courses will appear here.
              </Text>
            </View>
          ) : (
            educatorCourses.map((course) => (
              <CourseRow
                key={course.id}
                course={course}
                accent={accent}
                onPress={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
                onBuy={() => router.push({ pathname: "/course/[id]", params: { id: course.id } })}
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
