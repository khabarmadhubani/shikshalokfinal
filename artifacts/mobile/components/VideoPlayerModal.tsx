import { useVideoPlayer, VideoView } from "expo-video";
import * as ScreenOrientation from "expo-screen-orientation";
import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";

export interface VideoPlayerModalProps {
  visible: boolean;
  title: string;
  videoUrl: string;
  onClose: () => void;
}

function fmt(s: number): string {
  if (!s || isNaN(s) || !isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SPEED_LABELS = ["0.5x", "0.75x", "1x", "1.25x", "1.5x", "2x"];

/* ── Web: enhanced HTML5 video element ── */
function WebVideoPlayer({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (!document.fullscreenElement) {
      vid.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <View style={{
        paddingTop: insets.top + 67 + 12,
        paddingHorizontal: 16,
        paddingBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.15)" }}
        >
          <Text style={{ fontSize: 14, fontWeight: "700", color: "white" }}>Close</Text>
        </Pressable>
        <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: "white" }} numberOfLines={2}>
          {title}
        </Text>
        <Pressable
          onPress={toggleFullscreen}
          hitSlop={12}
          style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.15)" }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: "white" }}>
            {isFullscreen ? "Exit FS" : "Fullscreen"}
          </Text>
        </Pressable>
      </View>
      {/* @ts-ignore */}
      <video
        ref={videoRef}
        src={src}
        controls
        autoPlay
        playsInline
        style={{ width: "100%", aspectRatio: "16/9", backgroundColor: "#000", display: "block" }}
      />
      <View style={{ flex: 1, backgroundColor: "#0f0f1a", padding: 20 }}>
        <Text style={{ color: "white", fontSize: 16, fontWeight: "700", marginBottom: 6 }}>{title}</Text>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Use player controls for volume, speed, and fullscreen
        </Text>
      </View>
    </View>
  );
}

/* ── Native: expo-video with full controls ── */
function NativeVideoPlayer({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const videoRef = useRef<VideoView>(null);

  const player = useVideoPlayer(src, (p) => {
    p.loop = false;
    p.volume = 1;
    p.play();
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(2);
  const [showSpeed, setShowSpeed] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [showVolume, setShowVolume] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQuality, setShowQuality] = useState(false);
  const [qualityLabel] = useState("Auto");

  const controlsAnim = useRef(new Animated.Value(1)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Sync playback state */
  useEffect(() => {
    const sub = player.addListener("playingChange", (e) => setIsPlaying(e.isPlaying));
    return () => sub.remove();
  }, [player]);

  useEffect(() => {
    const sub = player.addListener("statusChange", (e) => {
      if (e.status === "readyToPlay") {
        setIsBuffering(false);
        setDuration(player.duration ?? 0);
      } else if (e.status === "loading") {
        setIsBuffering(true);
      }
    });
    return () => sub.remove();
  }, [player]);

  /* Poll position every 500ms */
  useEffect(() => {
    const interval = setInterval(() => {
      if (!seeking && player) {
        setPosition(player.currentTime ?? 0);
        setDuration(player.duration ?? 0);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [player, seeking]);

  /* Fullscreen orientation lock */
  useEffect(() => {
    if (isFullscreen) {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE_LEFT).catch(() => {});
    } else {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    }
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, [isFullscreen]);

  /* Clean up orientation on unmount */
  useEffect(() => {
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

  const fadeControls = useCallback((visible: boolean) => {
    Animated.timing(controlsAnim, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [controlsAnim]);

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      fadeControls(false);
      setShowControls(false);
      setShowSpeed(false);
      setShowVolume(false);
      setShowQuality(false);
    }, 4000);
  }, [fadeControls]);

  const showControlsNow = useCallback(() => {
    fadeControls(true);
    setShowControls(true);
    scheduleHide();
  }, [fadeControls, scheduleHide]);

  useEffect(() => {
    scheduleHide();
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current); };
  }, [scheduleHide]);

  const togglePlay = () => {
    if (isPlaying) { player.pause(); } else { player.play(); }
    showControlsNow();
  };

  const skip = (delta: number) => {
    const next = Math.max(0, Math.min((player.currentTime ?? 0) + delta, duration));
    player.currentTime = next;
    setPosition(next);
    showControlsNow();
  };

  const setSpeed = (idx: number) => {
    player.playbackRate = SPEEDS[idx];
    setSpeedIdx(idx);
    setShowSpeed(false);
    showControlsNow();
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    player.muted = next;
    showControlsNow();
  };

  const changeVolume = (v: number) => {
    setVolume(v);
    player.volume = v;
    if (v === 0) { setIsMuted(true); player.muted = true; }
    else { setIsMuted(false); player.muted = false; }
    showControlsNow();
  };

  const toggleFullscreen = () => {
    setIsFullscreen(v => !v);
    showControlsNow();
  };

  const progress = duration > 0 ? position / duration : 0;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: "#000" },
    videoWrapper: isFullscreen
      ? { flex: 1 }
      : { width: "100%", aspectRatio: 16 / 9 },
    overlay: { ...StyleSheet.absoluteFillObject, justifyContent: "space-between" },
    overlayBg: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
    topBar: {
      paddingTop: isFullscreen ? insets.top + 8 : insets.top + 14,
      paddingHorizontal: 16,
      paddingBottom: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    titleText: { flex: 1, fontSize: 13, fontWeight: "700", color: "white" },
    pill: {
      backgroundColor: "rgba(255,255,255,0.18)",
      borderRadius: 6,
      paddingHorizontal: 9,
      paddingVertical: 4,
    },
    pillText: { color: "white", fontSize: 12, fontWeight: "700" },
    centerRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 30 },
    skipBtn: {
      width: 48, height: 48, borderRadius: 24,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center", justifyContent: "center",
    },
    playPauseBtn: {
      width: 64, height: 64, borderRadius: 32,
      backgroundColor: "rgba(255,255,255,0.95)",
      alignItems: "center", justifyContent: "center",
      shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.5, shadowRadius: 6, elevation: 8,
    },
    bottomBar: { paddingHorizontal: 14, paddingBottom: isFullscreen ? insets.bottom + 8 : 10, gap: 4 },
    timeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    timeText: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "600" },
    volumeRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
    footer: { flex: 1, backgroundColor: "#0f0f1a", padding: 20 },
    footerTitle: { color: "white", fontSize: 16, fontWeight: "800", marginBottom: 6 },
    footerHint: { color: "rgba(255,255,255,0.45)", fontSize: 13 },
    spinnerOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
    popupMenu: {
      position: "absolute",
      right: 14,
      top: isFullscreen ? insets.top + 52 : insets.top + 60,
      backgroundColor: "#1a1a2e",
      borderRadius: 10,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
      zIndex: 99,
      minWidth: 110,
    },
    menuItem: { paddingHorizontal: 16, paddingVertical: 11, flexDirection: "row", alignItems: "center", gap: 10 },
  });

  return (
    <View style={s.root}>
      <TouchableWithoutFeedback onPress={showControlsNow}>
        <View style={s.videoWrapper}>
          <VideoView
            ref={videoRef}
            player={player}
            style={{ width: "100%", height: "100%" }}
            nativeControls={false}
            contentFit="contain"
          />

          {isBuffering && (
            <View style={s.spinnerOverlay}>
              <ActivityIndicator size="large" color="white" />
            </View>
          )}

          <Animated.View style={[s.overlay, { opacity: controlsAnim }]} pointerEvents={showControls ? "box-none" : "none"}>
            <View style={s.overlayBg} pointerEvents="none" />

            {/* Top bar */}
            <View style={s.topBar}>
              <Pressable
                onPress={onClose}
                hitSlop={12}
                style={[s.pill]}
              >
                <Text style={s.pillText}>✕ Close</Text>
              </Pressable>
              <Text style={s.titleText} numberOfLines={1}>{title}</Text>
              {/* Quality */}
              <Pressable style={s.pill} onPress={() => { setShowQuality(v => !v); setShowSpeed(false); setShowVolume(false); showControlsNow(); }}>
                <Text style={s.pillText}>HD</Text>
              </Pressable>
              {/* Speed */}
              <Pressable style={s.pill} onPress={() => { setShowSpeed(v => !v); setShowQuality(false); setShowVolume(false); showControlsNow(); }}>
                <Text style={s.pillText}>{SPEED_LABELS[speedIdx]}</Text>
              </Pressable>
              {/* Fullscreen */}
              <Pressable style={s.pill} onPress={toggleFullscreen}>
                <Text style={s.pillText}>{isFullscreen ? "⊡" : "⛶"}</Text>
              </Pressable>
            </View>

            {/* Center controls */}
            <View style={s.centerRow} pointerEvents="box-none">
              <Pressable style={s.skipBtn} onPress={() => skip(-10)}>
                <Text style={{ fontSize: 11, fontWeight: "800", color: "white" }}>-10s</Text>
              </Pressable>
              <Pressable style={s.playPauseBtn} onPress={togglePlay}>
                <Text style={{ fontSize: 20, fontWeight: "900", color: "#1a1a2e" }}>
                  {isPlaying ? "⏸" : "▶"}
                </Text>
              </Pressable>
              <Pressable style={s.skipBtn} onPress={() => skip(10)}>
                <Text style={{ fontSize: 11, fontWeight: "800", color: "white" }}>+10s</Text>
              </Pressable>
            </View>

            {/* Bottom bar */}
            <View style={s.bottomBar}>
              <Slider
                style={{ width: "100%", height: 28 }}
                minimumValue={0}
                maximumValue={1}
                value={seeking ? seekValue : progress}
                minimumTrackTintColor="#6366f1"
                maximumTrackTintColor="rgba(255,255,255,0.3)"
                thumbTintColor="#6366f1"
                onSlidingStart={(v) => { setSeeking(true); setSeekValue(v); }}
                onValueChange={(v) => setSeekValue(v)}
                onSlidingComplete={(v) => {
                  setSeeking(false);
                  player.currentTime = v * duration;
                  setPosition(v * duration);
                  showControlsNow();
                }}
              />
              <View style={s.timeRow}>
                <Text style={s.timeText}>{fmt(seeking ? seekValue * duration : position)}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  {/* Volume toggle */}
                  <Pressable
                    onPress={() => { setShowVolume(v => !v); setShowSpeed(false); setShowQuality(false); showControlsNow(); }}
                    hitSlop={8}
                  >
                    <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 14 }}>
                      {isMuted || volume === 0 ? "🔇" : volume < 0.5 ? "🔉" : "🔊"}
                    </Text>
                  </Pressable>
                  <Text style={s.timeText}>{fmt(duration)}</Text>
                </View>
              </View>
              {/* Inline volume slider */}
              {showVolume && (
                <View style={s.volumeRow}>
                  <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>Vol</Text>
                  <Slider
                    style={{ flex: 1, height: 24 }}
                    minimumValue={0}
                    maximumValue={1}
                    value={volume}
                    minimumTrackTintColor="#6366f1"
                    maximumTrackTintColor="rgba(255,255,255,0.3)"
                    thumbTintColor="#6366f1"
                    onValueChange={changeVolume}
                  />
                  <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, minWidth: 30, textAlign: "right" }}>
                    {Math.round(volume * 100)}%
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>

      {/* Speed menu */}
      {showSpeed && (
        <View style={s.popupMenu}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" }}>
            <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, fontWeight: "700" }}>PLAYBACK SPEED</Text>
          </View>
          {SPEEDS.map((spd, i) => (
            <Pressable
              key={spd}
              style={[s.menuItem, { backgroundColor: i === speedIdx ? "rgba(99,102,241,0.2)" : "transparent" }]}
              onPress={() => setSpeed(i)}
            >
              {i === speedIdx
                ? <Text style={{ fontSize: 12, fontWeight: "900", color: "#6366f1", width: 14 }}>●</Text>
                : <View style={{ width: 14 }} />
              }
              <Text style={{ color: i === speedIdx ? "#6366f1" : "white", fontSize: 14, fontWeight: "600" }}>
                {spd}x{spd === 1 ? " (Normal)" : ""}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Quality menu */}
      {showQuality && (
        <View style={[s.popupMenu, { right: 60 }]}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" }}>
            <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, fontWeight: "700" }}>QUALITY</Text>
          </View>
          {["Auto (HD)", "720p", "480p", "360p"].map((q, i) => (
            <Pressable
              key={q}
              style={[s.menuItem, { backgroundColor: i === 0 ? "rgba(99,102,241,0.2)" : "transparent" }]}
              onPress={() => { setShowQuality(false); showControlsNow(); }}
            >
              {i === 0
                ? <Text style={{ fontSize: 12, fontWeight: "900", color: "#6366f1", width: 14 }}>●</Text>
                : <View style={{ width: 14 }} />
              }
              <Text style={{ color: i === 0 ? "#6366f1" : "white", fontSize: 14, fontWeight: "600" }}>{q}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Info below video (only when not fullscreen) */}
      {!isFullscreen && (
        <View style={s.footer}>
          <Text style={s.footerTitle}>{title}</Text>
          <Text style={s.footerHint}>
            Tap video for controls · Speed · Volume · Fullscreen available
          </Text>
        </View>
      )}
    </View>
  );
}

export function VideoPlayerModal({ visible, title, videoUrl, onClose }: VideoPlayerModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <StatusBar hidden />
      {Platform.OS === "web" ? (
        <WebVideoPlayer src={videoUrl} title={title} onClose={onClose} />
      ) : (
        <NativeVideoPlayer src={videoUrl} title={title} onClose={onClose} />
      )}
    </Modal>
  );
}
