import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  rank: number;
  name: string;
  xp: number;
  streakDays: number;
  isCurrentUser?: boolean;
}

export function LeaderboardRow({ rank, name, xp, streakDays, isCurrentUser }: Props) {
  const colors = useColors();

  const rankColor =
    rank === 1 ? "#FFD700" : rank === 2 ? "#C0C0C0" : rank === 3 ? "#CD7F32" : colors.mutedForeground;
  const rankBg =
    rank === 1 ? "#FFD70022" : rank === 2 ? "#C0C0C022" : rank === 3 ? "#CD7F3222" : "transparent";
  const rankLabel = rank === 1 ? "1st" : rank === 2 ? "2nd" : rank === 3 ? "3rd" : String(rank);

  const styles = StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      borderRadius: colors.radius,
      marginBottom: 8,
      backgroundColor: isCurrentUser ? colors.primary + "12" : colors.card,
      borderWidth: 1,
      borderColor: isCurrentUser ? colors.primary + "40" : colors.border,
    },
    rankBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: rankBg,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    rankText: {
      fontSize: rank <= 3 ? 12 : 14,
      fontWeight: "800",
      color: rankColor,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.primary + "30",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    avatarText: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.primary,
    },
    info: {
      flex: 1,
    },
    name: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.foreground,
    },
    you: {
      fontSize: 11,
      color: colors.primary,
      fontWeight: "600",
    },
    xpRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 2,
    },
    xpText: {
      fontSize: 12,
      color: colors.mutedForeground,
    },
    streakText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.streak,
    },
  });

  return (
    <View style={styles.row}>
      <View style={styles.rankBox}>
        <Text style={styles.rankText}>{rankLabel}</Text>
      </View>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{name.charAt(0)}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        {isCurrentUser && <Text style={styles.you}>You</Text>}
        <View style={styles.xpRow}>
          <Text style={styles.xpText}>{xp.toLocaleString()} XP</Text>
          <Text style={styles.streakText}>{streakDays}d streak</Text>
        </View>
      </View>
    </View>
  );
}
