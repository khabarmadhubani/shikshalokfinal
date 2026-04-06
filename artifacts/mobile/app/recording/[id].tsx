import { router, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

const SCREEN_W = Dimensions.get("window").width;
const VIDEO_H = Math.round(SCREEN_W * 9 / 16);

interface Recording {
  id: string | number;
  title: string;
  educatorName?: string;
  duration: number;
  mimeType?: string;
  createdAt?: string;
}

function formatDuration(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function RecordingPlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [recording, setRecording] = useState<Recording | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef(null);

  const streamUrl = `${API_BASE}/api/recordings/${id}/stream`;

  const player = useVideoPlayer(streamUrl, (p) => {
    p.play();
  });

  useEffect(() => {
    if (!id) return;
    fetch(`${API_BASE}/api/recordings/${id}`)
      .then(r => r.ok ? r.json() : null)
      .then((d: Recording | null) => { if (d) setRecording(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      <View style={{ paddingTop: insets.top + (Platform.OS === "android" ? 8 : 0), backgroundColor: "#111", flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#ffffff18", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#fff", fontSize: 18, lineHeight: 22 }}>←</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }} numberOfLines={1}>{recording?.title ?? "Recorded Class"}</Text>
          {recording?.educatorName ? <Text style={{ color: "#aaa", fontSize: 12, marginTop: 1 }}>{recording.educatorName}</Text> : null}
        </View>
      </View>

      <View style={{ width: SCREEN_W, height: VIDEO_H, backgroundColor: "#000" }}>
        <VideoView
          ref={videoRef}
          style={{ width: SCREEN_W, height: VIDEO_H }}
          player={player}
          allowsFullscreen
          allowsPictureInPicture
          contentFit="contain"
        />
        {loading && (
          <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color="#7c3aed" size="large" />
          </View>
        )}
      </View>

      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 12 }}>
        {error ? (
          <Text style={{ color: "#f87171", textAlign: "center", marginTop: 20 }}>{error}</Text>
        ) : (
          <>
            <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: "800", letterSpacing: -0.3 }}>
              {recording?.title ?? "Recorded Class"}
            </Text>
            {recording?.educatorName ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>By {recording.educatorName}</Text>
            ) : null}
            {recording?.duration ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>⏱ {formatDuration(recording.duration)}</Text>
              </View>
            ) : null}
            {recording?.createdAt ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>
                Recorded on {new Date(recording.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}
