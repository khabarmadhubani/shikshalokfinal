import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  xp: number;
  level: number;
}

export function XPBar({ xp, level }: Props) {
  const colors = useColors();
  const xpInLevel = xp % 250;
  const percent = Math.min((xpInLevel / 250) * 100, 100);

  return (
    <View style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.card,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: colors.radius,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    }}>
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }}
      >
        <Text style={{ fontSize: 14, fontWeight: "900", color: "#fff" }}>{level}</Text>
      </LinearGradient>

      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.foreground }}>
            Level {level} Scholar
          </Text>
          <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
            {xpInLevel}/250 XP
          </Text>
        </View>
        <View style={{ height: 5, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" }}>
          <LinearGradient
            colors={[colors.gold, colors.streak]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ height: "100%", width: `${percent}%`, borderRadius: 3 }}
          />
        </View>
      </View>

      <View style={{ backgroundColor: colors.gold + "22", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
        <Text style={{ fontSize: 11, fontWeight: "800", color: colors.gold }}>XP</Text>
      </View>
    </View>
  );
}
