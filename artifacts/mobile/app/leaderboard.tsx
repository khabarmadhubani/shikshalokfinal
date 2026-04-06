import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LeaderboardRow } from "@/components/LeaderboardRow";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

interface LeaderboardEntry {
  id: string;
  name: string;
  xp: number;
  streakDays: number;
  avatar?: string;
  level: number;
  rank: number;
  attempts?: number;
}

export default function LeaderboardScreen() {
  const colors = useColors();
  const { user } = useApp();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<"weekly" | "monthly" | "alltime">("alltime");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const fetchLeaderboard = useCallback((showLoader = true) => {
    if (showLoader) setLoading(true);
    fetch(`${API_BASE}/api/users/leaderboard?limit=50&period=${filter}`)
      .then(r => r.json())
      .then(data => {
        setEntries((data.users as LeaderboardEntry[]) || []);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, [filter]);

  useEffect(() => {
    setEntries([]);
    fetchLeaderboard(true);
  }, [filter]);

  useFocusEffect(
    useCallback(() => {
      fetchLeaderboard(false);
    }, [fetchLeaderboard])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchLeaderboard(false);
  }, [fetchLeaderboard]);

  const isTimePeriod = filter === "weekly" || filter === "monthly";
  const scoreLabel = isTimePeriod ? "correct" : "XP";
  const userXP = user?.xp || 0;
  const userRank = entries.filter(e => e.xp > userXP).length + 1;
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 16,
      backgroundColor: colors.background,
    },
    backRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 16,
    },
    backText: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.foreground,
    },
    filterRow: {
      flexDirection: "row",
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 4,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterTab: {
      flex: 1,
      paddingVertical: 8,
      alignItems: "center",
      borderRadius: colors.radius - 2,
    },
    filterText: {
      fontSize: 13,
      fontWeight: "600",
    },
    topThree: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "center",
      padding: 20,
      gap: 12,
    },
    podium: {
      alignItems: "center",
      flex: 1,
    },
    podiumAvatar: {
      borderRadius: 50,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    podiumName: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.foreground,
      textAlign: "center",
    },
    podiumXP: {
      fontSize: 11,
      color: colors.mutedForeground,
    },
    podiumBase: {
      width: "100%",
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 6,
    },
    podiumRank: {
      fontSize: 18,
      fontWeight: "900",
    },
    userRankCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.primary + "12",
      borderRadius: colors.radius,
      padding: 14,
      marginHorizontal: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.primary + "40",
      gap: 12,
    },
    rankBadge: {
      backgroundColor: colors.primary,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 10,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: Platform.OS === "web" ? 100 : 90,
    },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable style={s.backRow} onPress={() => router.back()}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground }}>←</Text>
          <Text style={s.backText}>Leaderboard</Text>
        </Pressable>
        <View style={s.filterRow}>
          {(["weekly", "monthly", "alltime"] as const).map((f) => (
            <Pressable
              key={f}
              style={[
                s.filterTab,
                { backgroundColor: filter === f ? colors.primary : "transparent" },
              ]}
              onPress={() => setFilter(f)}
            >
              <Text
                style={[
                  s.filterText,
                  { color: filter === f ? "white" : colors.mutedForeground },
                ]}
              >
                {f === "alltime" ? "All Time" : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : entries.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Text style={{ fontSize: 32 }}>🏆</Text>
          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.foreground }}>No rankings yet</Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
            {isTimePeriod ? `No quiz activity this ${filter === "weekly" ? "week" : "month"}` : "Be the first to earn XP!"}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
          }
        >
          {top3.length >= 3 && (
            <View style={s.topThree}>
              {[top3[1], top3[0], top3[2]].map((person, displayIdx) => {
                const rank = displayIdx === 0 ? 2 : displayIdx === 1 ? 1 : 3;
                const size = rank === 1 ? 58 : 46;
                const height = rank === 1 ? 60 : rank === 2 ? 45 : 36;
                const medalColor = rank === 1 ? "#FFD700" : rank === 2 ? "#C0C0C0" : "#CD7F32";
                if (!person) return null;
                return (
                  <View key={person.id} style={s.podium}>
                    {rank === 1 && <Text style={{ fontSize: 18, color: colors.gold, marginBottom: 4, fontWeight: "800" }}>1st</Text>}
                    <View
                      style={[
                        s.podiumAvatar,
                        {
                          width: size,
                          height: size,
                          backgroundColor: medalColor + "30",
                          borderWidth: 3,
                          borderColor: medalColor,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: rank === 1 ? 22 : 18, fontWeight: "800", color: medalColor }}>
                        {person.name.charAt(0)}
                      </Text>
                    </View>
                    <Text style={s.podiumName} numberOfLines={1}>{person.name}</Text>
                    <Text style={s.podiumXP}>{person.xp >= 1000 ? `${(person.xp / 1000).toFixed(1)}k` : person.xp} {scoreLabel}</Text>
                    <View style={[s.podiumBase, { height, backgroundColor: medalColor + "20" }]}>
                      <Text style={[s.podiumRank, { color: medalColor }]}>{rank}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {user && (
            <View style={s.userRankCard}>
              <View style={s.rankBadge}>
                <Text style={{ color: "white", fontWeight: "800", fontSize: 15 }}>#{userRank}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, color: colors.mutedForeground }}>Your Rank</Text>
                <Text style={{ fontSize: 16, fontWeight: "800", color: colors.foreground }}>{userXP.toLocaleString()} {scoreLabel}</Text>
              </View>
              <Text style={{ color: colors.streak, fontWeight: "700" }}>{user.streakDays}d streak</Text>
            </View>
          )}

          {rest.map((person) => (
            <LeaderboardRow
              key={person.id}
              rank={person.rank}
              name={person.name}
              xp={person.xp}
              streakDays={person.streakDays}
              isCurrentUser={user ? person.name === user.name : false}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
