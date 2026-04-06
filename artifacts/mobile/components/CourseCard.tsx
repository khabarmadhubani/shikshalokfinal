import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";
import type { Course } from "@/context/AppContext";

interface Props {
  course: Course;
  onPress: () => void;
  onBookmark?: () => void;
  isBookmarked?: boolean;
  compact?: boolean;
}

export function CourseCard({ course, onPress, onBookmark, isBookmarked, compact }: Props) {
  const colors = useColors();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => { scale.value = withSpring(0.97, { damping: 18, stiffness: 200 }); };
  const handlePressOut = () => { scale.value = withSpring(1, { damping: 18, stiffness: 200 }); };

  const ratingColor = course.rating >= 4.8 ? colors.gold : course.rating >= 4.5 ? "#f59e0b" : colors.mutedForeground;

  const formatStudents = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

  if (compact) {
    return (
      <Animated.View style={[animStyle, { marginRight: 14 }]}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{
            width: 210,
            backgroundColor: colors.card,
            borderRadius: colors.radius,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View style={{ width: "100%", height: 115, backgroundColor: colors.muted }}>
            {course.thumbnail ? (
              <Image source={{ uri: course.thumbnail }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <LinearGradient
                colors={[colors.gradientStart + "CC", colors.gradientEnd + "CC"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            )}
            <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.25)" }} />
            <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
              <View style={{ backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#fff", textTransform: "uppercase" }}>{course.category}</Text>
              </View>
            </View>
          </View>
          <View style={{ padding: 12 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground, lineHeight: 18 }} numberOfLines={2}>
              {course.title}
            </Text>
            <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 3 }} numberOfLines={1}>
              {course.instructor}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: ratingColor + "22", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: ratingColor }}>{course.rating}</Text>
              </View>
              {course.progress !== undefined && (
                <View style={{ flex: 1, height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: "hidden" }}>
                  <View style={{ height: "100%", width: `${course.progress}%`, backgroundColor: colors.primary, borderRadius: 2 }} />
                </View>
              )}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[animStyle, { marginBottom: 16 }]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <View style={{ width: "100%", height: 155, backgroundColor: colors.muted, position: "relative" }}>
          {course.thumbnail ? (
            <Image source={{ uri: course.thumbnail }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={[colors.gradientStart + "DD", colors.gradientEnd + "BB"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}
          <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.3)" }} />
          <View style={{ position: "absolute", top: 12, left: 12, flexDirection: "row", gap: 6 }}>
            <View style={{ backgroundColor: colors.primary + "EE", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: "#fff", textTransform: "uppercase", letterSpacing: 0.5 }}>
                {course.category}
              </Text>
            </View>
            {course.isPremium && (
              <View style={{ backgroundColor: colors.gold + "EE", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: "#000" }}>PRO</Text>
              </View>
            )}
            {course.isFree && (
              <View style={{ backgroundColor: colors.success + "EE", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: "#fff" }}>FREE</Text>
              </View>
            )}
          </View>
          {onBookmark && (
            <Pressable
              onPress={onBookmark}
              hitSlop={10}
              style={{ position: "absolute", top: 10, right: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.5)" }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: isBookmarked ? colors.gold : "#fff" }}>
                {isBookmarked ? "Saved" : "Save"}
              </Text>
            </Pressable>
          )}
        </View>

        <View style={{ padding: 14 }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: colors.foreground, lineHeight: 22, letterSpacing: -0.2 }} numberOfLines={2}>
            {course.title}
          </Text>
          <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 5 }}>
            {course.instructor}
          </Text>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: ratingColor + "22", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: ratingColor }}>{course.rating} rating</Text>
            </View>
            <Text style={{ fontSize: 12, color: colors.mutedForeground }}>{formatStudents(course.studentsCount)} students</Text>
            <Text style={{ fontSize: 12, color: colors.mutedForeground }}>{course.lessonsCount} lessons</Text>
          </View>

          {course.progress !== undefined && (
            <View style={{ marginTop: 10 }}>
              <View style={{ height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: "hidden" }}>
                <LinearGradient
                  colors={[colors.gradientStart, colors.gradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ height: "100%", width: `${course.progress}%`, borderRadius: 2 }}
                />
              </View>
              <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 4 }}>
                {course.progress}% complete
              </Text>
            </View>
          )}

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
            <View>
              {course.isFree ? (
                <Text style={{ fontSize: 20, fontWeight: "900", color: colors.success }}>Free</Text>
              ) : (
                <Text style={{ fontSize: 20, fontWeight: "900", color: colors.foreground }}>
                  {"\u20B9"}{course.price.toLocaleString()}
                </Text>
              )}
            </View>

            <Pressable
              onPress={onPress}
              style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
            >
              <LinearGradient
                colors={[colors.gradientStart, colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 24 }}
              >
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#fff" }}>
                  {course.isFree ? "Start Learning" : "Buy Now"}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
