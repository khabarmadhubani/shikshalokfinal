import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  streakDays: number;
  dailyProgress: number;
  dailyGoal: number;
}

export function StreakBanner({ streakDays, dailyProgress, dailyGoal }: Props) {
  const colors = useColors();
  const progressPercent = Math.min((dailyProgress / Math.max(dailyGoal, 1)) * 100, 100);

  return (
    <View style={{
      backgroundColor: colors.streak + "14",
      borderRadius: colors.radius,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1.5,
      borderColor: colors.streak + "35",
      overflow: "hidden",
    }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.streak + "22", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 22, fontWeight: "900", color: colors.streak }}>{streakDays}</Text>
          </View>
          <View>
            <Text style={{ fontSize: 18, fontWeight: "900", color: colors.streak, letterSpacing: -0.5 }}>
              Day Streak
            </Text>
            <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2 }}>
              Keep going — don't lose your streak!
            </Text>
          </View>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>
            {dailyProgress}/{dailyGoal} min
          </Text>
          <Text style={{ fontSize: 11, color: colors.mutedForeground }}>Daily goal</Text>
        </View>
      </View>

      <View style={{ height: 6, backgroundColor: colors.streak + "25", borderRadius: 3, overflow: "hidden" }}>
        <LinearGradient
          colors={[colors.streak, colors.gold]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ height: "100%", width: `${progressPercent}%`, borderRadius: 3 }}
        />
      </View>
    </View>
  );
}
