import React, { useState } from "react";
import {
  Dimensions,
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

const { width, height } = Dimensions.get("window");

export interface Reel {
  id: string;
  title: string;
  instructor: string;
  subject: string;
  duration: string;
  likes: number;
  views: number;
  description: string;
}

interface Props {
  reel: Reel;
  isActive: boolean;
  onLike: () => void;
  onSave: () => void;
  onPlay: () => void;
}

const SUBJECT_GRADIENTS: Record<string, string[]> = {
  Mathematics: ["#5C4EFF", "#9B8DFF"],
  Physics: ["#FF6B2B", "#FF9B6B"],
  Chemistry: ["#00B896", "#00DDB4"],
  Biology: ["#FF4E8D", "#FF8EB8"],
  English: ["#F59E0B", "#FCD34D"],
  "Computer Science": ["#3B82F6", "#93C5FD"],
  default: ["#6366F1", "#A5B4FC"],
};

export function VideoReelCard({ reel, isActive, onLike, onSave, onPlay }: Props) {
  const colors = useColors();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const likeScale = useSharedValue(1);

  const gradient = SUBJECT_GRADIENTS[reel.subject] || SUBJECT_GRADIENTS.default;

  const likeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeScale.value }],
  }));

  const handleLike = () => {
    setLiked((p) => !p);
    likeScale.value = withSpring(1.4, { damping: 5 }, () => {
      likeScale.value = withSpring(1);
    });
    onLike();
  };

  const handleSave = () => {
    setSaved((p) => !p);
    onSave();
  };

  const styles = StyleSheet.create({
    container: {
      width,
      height: height - 120,
      backgroundColor: gradient[0],
      justifyContent: "flex-end",
      alignItems: "center",
    },
    bg: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: gradient[0],
    },
    playBtn: {
      position: "absolute",
      top: "35%",
      alignSelf: "center",
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: "rgba(255,255,255,0.9)",
      alignItems: "center",
      justifyContent: "center",
    },
    subjectTag: {
      position: "absolute",
      top: 80,
      left: 16,
      backgroundColor: "rgba(255,255,255,0.2)",
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 20,
    },
    subjectText: {
      color: "white",
      fontSize: 12,
      fontWeight: "700",
    },
    content: {
      width: "100%",
      paddingHorizontal: 16,
      paddingBottom: 24,
    },
    actions: {
      position: "absolute",
      right: 16,
      bottom: 120,
      gap: 20,
      alignItems: "center",
    },
    actionBtn: {
      alignItems: "center",
      gap: 4,
    },
    actionBtnBg: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: "rgba(0,0,0,0.4)",
      alignItems: "center",
      justifyContent: "center",
    },
    actionCount: {
      color: "white",
      fontSize: 11,
      fontWeight: "600",
    },
    title: {
      color: "white",
      fontSize: 18,
      fontWeight: "800",
      marginBottom: 4,
      lineHeight: 24,
    },
    instructor: {
      color: "rgba(255,255,255,0.8)",
      fontSize: 13,
      fontWeight: "600",
      marginBottom: 6,
    },
    description: {
      color: "rgba(255,255,255,0.7)",
      fontSize: 13,
      lineHeight: 18,
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginTop: 8,
    },
    metaText: {
      color: "rgba(255,255,255,0.8)",
      fontSize: 12,
      fontWeight: "600",
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.bg} />

      <Pressable style={styles.playBtn} onPress={onPlay}>
        <Text style={{ fontSize: 20, fontWeight: "900", color: gradient[0] }}>Play</Text>
      </Pressable>

      <View style={styles.subjectTag}>
        <Text style={styles.subjectText}>{reel.subject}</Text>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.actionBtn} onPress={handleLike}>
          <Animated.View style={[styles.actionBtnBg, likeStyle, liked && { backgroundColor: "rgba(255,78,141,0.5)" }]}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: liked ? "#FF4E8D" : "white" }}>
              {liked ? "Like" : "Like"}
            </Text>
          </Animated.View>
          <Text style={styles.actionCount}>{liked ? reel.likes + 1 : reel.likes}</Text>
        </Pressable>

        <Pressable style={styles.actionBtn} onPress={handleSave}>
          <View style={[styles.actionBtnBg, saved && { backgroundColor: "rgba(255,200,0,0.3)" }]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: saved ? colors.gold : "white" }}>Save</Text>
          </View>
          <Text style={styles.actionCount}>Save</Text>
        </Pressable>

        <View style={styles.actionBtn}>
          <View style={styles.actionBtnBg}>
            <Text style={{ fontSize: 10, fontWeight: "700", color: "white" }}>View</Text>
          </View>
          <Text style={styles.actionCount}>{(reel.views / 1000).toFixed(1)}k</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{reel.title}</Text>
        <Text style={styles.instructor}>{reel.instructor}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {reel.description}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{reel.duration}</Text>
          <Text style={styles.metaText}>{reel.views.toLocaleString()} views</Text>
        </View>
      </View>
    </View>
  );
}
