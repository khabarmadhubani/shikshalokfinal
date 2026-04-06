import { useVideoPlayer, VideoView } from "expo-video";
import * as ScreenCapture from "expo-screen-capture";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import YoutubePlayer from "react-native-youtube-iframe";

function getYouTubeVideoId(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (yt) return yt[1];
  const embed = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]+)/);
  if (embed) return embed[1];
  return null;
}

function getDriveEmbedUrl(url: string): string | null {
  const driveFile = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFile) return `https://drive.google.com/file/d/${driveFile[1]}/preview`;
  const driveOpen = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpen) return `https://drive.google.com/file/d/${driveOpen[1]}/preview`;
  if (url.includes("drive.google.com") && url.includes("/preview")) return url;
  return null;
}

// CSS injected into the Drive WebView so the player fills the container in any orientation
const DRIVE_INJECT_CSS = `
(function() {
  var style = document.createElement('style');
  style.innerHTML = 'html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;}' +
    'iframe,video,div[role="main"]{width:100%!important;height:100%!important;}';
  document.head.appendChild(style);
})();true;
`;

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITIES = ["Auto", "1080p", "720p", "480p", "360p"];
const BOTTOM_H = 76;

function fmt(s: number) {
  if (!s || !isFinite(s) || isNaN(s)) return "0:00";
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
}

function ControlsOverlay({
  playing, currentTime, duration, speed, quality,
  showSpeedMenu, showQualityMenu,
  hasPrev, hasNext,
  onTogglePlay, onSeek, onSetSpeed, onSetQuality,
  onToggleSpeedMenu, onToggleQualityMenu, onBump,
  onSkipBack, onSkipFwd, onPrev, onNext, onFullscreen,
}: {
  playing: boolean; currentTime: number; duration: number;
  speed: number; quality: string;
  showSpeedMenu: boolean; showQualityMenu: boolean;
  hasPrev: boolean; hasNext: boolean;
  onTogglePlay: () => void; onSeek: (ratio: number) => void;
  onSetSpeed: (s: number) => void; onSetQuality: (q: string) => void;
  onToggleSpeedMenu: () => void; onToggleQualityMenu: () => void;
  onBump: () => void;
  onSkipBack: () => void; onSkipFwd: () => void;
  onPrev?: () => void; onNext?: () => void;
  onFullscreen: () => void;
}) {
  const [barWidth, setBarWidth] = useState(1);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.32)" }]} pointerEvents="none" />

      {/* Centre controls: Prev | -10 | Play/Pause | +10 | Next */}
      <View
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: BOTTOM_H, alignItems: "center", justifyContent: "center" }}
        pointerEvents="box-none"
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          {/* Prev lesson */}
          <Pressable
            onPress={() => { onPrev?.(); onBump(); }}
            disabled={!hasPrev}
            style={{ opacity: hasPrev ? 1 : 0.3, width: 38, height: 38, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#fff", fontSize: 22, lineHeight: 26 }}>⏮</Text>
          </Pressable>

          {/* Rewind 10s */}
          <Pressable
            onPress={() => { onSkipBack(); onBump(); }}
            style={{ alignItems: "center", justifyContent: "center", width: 44, height: 44 }}
          >
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontSize: 22, lineHeight: 26 }}>↺</Text>
              <Text style={{ color: "#fff", fontSize: 9, fontWeight: "800", marginTop: -2 }}>10</Text>
            </View>
          </Pressable>

          {/* Play / Pause */}
          <Pressable
            onPress={() => { onTogglePlay(); onBump(); }}
            style={{
              width: 58, height: 58, borderRadius: 29,
              backgroundColor: "rgba(0,0,0,0.55)",
              borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)",
              alignItems: "center", justifyContent: "center",
            }}
          >
            <Text style={{ color: "#fff", fontSize: 24 }}>{playing ? "⏸" : "▶"}</Text>
          </Pressable>

          {/* Forward 10s */}
          <Pressable
            onPress={() => { onSkipFwd(); onBump(); }}
            style={{ alignItems: "center", justifyContent: "center", width: 44, height: 44 }}
          >
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontSize: 22, lineHeight: 26 }}>↻</Text>
              <Text style={{ color: "#fff", fontSize: 9, fontWeight: "800", marginTop: -2 }}>10</Text>
            </View>
          </Pressable>

          {/* Next lesson */}
          <Pressable
            onPress={() => { onNext?.(); onBump(); }}
            disabled={!hasNext}
            style={{ opacity: hasNext ? 1 : 0.3, width: 38, height: 38, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#fff", fontSize: 22, lineHeight: 26 }}>⏭</Text>
          </Pressable>
        </View>
      </View>

      {/* Speed popup */}
      {showSpeedMenu && (
        <View style={[styles.popupMenu, { bottom: BOTTOM_H + 4, right: 56 }]}>
          <Text style={styles.menuHeader}>Speed</Text>
          {SPEEDS.map((s) => (
            <Pressable key={s} onPress={() => onSetSpeed(s)} style={[styles.menuItem, speed === s && styles.menuItemActive]}>
              <Text style={[styles.menuItemText, speed === s && styles.menuItemTextActive]}>{s}x</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Quality popup */}
      {showQualityMenu && (
        <View style={[styles.popupMenu, { bottom: BOTTOM_H + 4, right: 8 }]}>
          <Text style={styles.menuHeader}>Quality</Text>
          {QUALITIES.map((q) => (
            <Pressable key={q} onPress={() => onSetQuality(q)} style={[styles.menuItem, quality === q && styles.menuItemActive]}>
              <Text style={[styles.menuItemText, quality === q && styles.menuItemTextActive]}>{q}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Bottom bar */}
      <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: BOTTOM_H, justifyContent: "flex-end", paddingHorizontal: 12, paddingBottom: 10 }}>
        {/* Seek bar */}
        <Pressable
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
          onPress={(e) => { onSeek(Math.max(0, Math.min(1, e.nativeEvent.locationX / barWidth))); onBump(); }}
          style={{ height: 20, justifyContent: "center", marginBottom: 8 }}
        >
          <View style={{ height: 3, backgroundColor: "rgba(255,255,255,0.22)", borderRadius: 2 }}>
            <View style={{ height: 3, backgroundColor: "#fff", borderRadius: 2, width: `${progress * 100}%` as never }} />
          </View>
          <View style={{ position: "absolute", left: `${progress * 100}%` as never, top: 4, marginLeft: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: "#fff" }} />
        </Pressable>

        {/* Controls row: time | quality | speed | fullscreen */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", gap: 4 }}>
            <Text style={styles.timeText}>{fmt(currentTime)}</Text>
            <Text style={styles.timeText}>/</Text>
            <Text style={styles.timeText}>{fmt(duration)}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Pressable hitSlop={10} onPress={() => { onToggleQualityMenu(); onBump(); }} style={styles.chipBtn}>
              <Text style={styles.chipText}>{quality}</Text>
            </Pressable>
            <Pressable hitSlop={10} onPress={() => { onToggleSpeedMenu(); onBump(); }} style={styles.chipBtn}>
              <Text style={styles.chipText}>{speed}x</Text>
            </Pressable>
            <Pressable hitSlop={10} onPress={() => { onFullscreen(); onBump(); }} style={styles.chipBtn}>
              <Text style={styles.chipText}>⛶</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </>
  );
}


export interface InlineVideoPlayerProps {
  url: string;
  style: object;
  loop?: boolean;
  autoPlay?: boolean;
  isActive?: boolean;
  minimalControls?: boolean;
  muted?: boolean;
  onProgress?: (currentTime: number, duration: number) => void;
  onNext?: () => void;
  onPrev?: () => void;
  hasNext?: boolean;
  hasPrev?: boolean;
}

function DriveVideoPlayer({ embedUrl, style }: { embedUrl: string; style: object }) {
  return (
    <View style={[style, { backgroundColor: "#000" }]}>
      <WebView
        source={{ uri: embedUrl }}
        style={{ flex: 1, backgroundColor: "#000" }}
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        scalesPageToFit={false}
        scrollEnabled={false}
        bounces={false}
        injectedJavaScript={DRIVE_INJECT_CSS}
        onMessage={() => {}}
      />
    </View>
  );
}

// Injected into the YouTube player page to:
// 1. Hide Share button, YouTube logo, watermark
// 2. Block window.open() so "Watch on YouTube" can't escape
const YT_LOCK_JS = `
(function() {
  // Block window.open so Share / Watch-on-YouTube popups never open
  window.open = function() { return null; };

  // Poll until the player Chrome renders, then hide external-link buttons
  var attempt = 0;
  var interval = setInterval(function() {
    attempt++;
    var selectors = [
      '.ytp-share-button',       // Share button
      '.ytp-youtube-button',     // YouTube logo (top-right)
      '.ytp-watermark',          // Watermark
      '.ytp-copylink-button',    // Copy link button
    ];
    selectors.forEach(function(sel) {
      var els = document.querySelectorAll(sel);
      els.forEach(function(el) { el.style.setProperty('display','none','important'); });
    });
    if (attempt > 30) clearInterval(interval); // stop after 15s
  }, 500);

  // Intercept all anchor clicks and block external navigation
  document.addEventListener('click', function(e) {
    var node = e.target;
    for (var i = 0; i < 5; i++) {
      if (!node) break;
      if (node.tagName === 'A') {
        e.preventDefault();
        e.stopImmediatePropagation();
        return false;
      }
      node = node.parentNode;
    }
  }, true);
})();true;
`;

function YouTubePlayer({ videoId, style }: { videoId: string; style: object }) {
  const [height, setHeight] = useState(240);
  return (
    <View
      style={[style, { backgroundColor: "#000" }]}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height || 240)}
    >
      <YoutubePlayer
        height={height}
        videoId={videoId}
        play
        webViewStyle={{ backgroundColor: "#000" }}
        webViewProps={{
          allowsFullscreenVideo: true,
          allowsInlineMediaPlayback: true,
          mediaPlaybackRequiresUserAction: false,
          // Prevent new-window / target="_blank" from escaping (Android)
          setSupportMultipleWindows: false,
          // Block navigation to anything outside the embed player
          onShouldStartLoadWithRequest: (request) => {
            const url = request.url;
            const allowed =
              url.startsWith("about:") ||
              url.startsWith("blob:") ||
              url.startsWith("data:") ||
              url.includes("youtube.com/embed") ||
              url.includes("youtube.com/youtubei") ||
              url.includes("youtube.com/api") ||
              url.includes("ytimg.com") ||
              url.includes("googlevideo.com") ||
              url.includes("ggpht.com") ||
              url.includes("googleapis.com");
            return allowed;
          },
          injectedJavaScript: YT_LOCK_JS,
        }}
        initialPlayerParams={{
          rel: false,
          modestbranding: true,
          preventFullScreen: false,
        }}
      />
    </View>
  );
}

export function InlineVideoPlayer(props: InlineVideoPlayerProps) {
  const ytId = getYouTubeVideoId(props.url);
  if (ytId) return <YouTubePlayer videoId={ytId} style={props.style} />;
  const driveUrl = getDriveEmbedUrl(props.url);
  if (driveUrl) return <DriveVideoPlayer embedUrl={driveUrl} style={props.style} />;
  return <NativeVideoPlayer {...props} />;
}

function NativeVideoPlayer({
  url, style,
  loop = false, autoPlay = true, isActive = true,
  minimalControls = false, onProgress,
  onNext, onPrev, hasNext = false, hasPrev = false,
}: InlineVideoPlayerProps) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = loop;
    if (autoPlay && isActive) p.play();
  });

  useEffect(() => {
    if (Platform.OS === "web") return;
    ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    return () => { ScreenCapture.allowScreenCaptureAsync().catch(() => {}); };
  }, []);

  const videoViewRef = useRef<VideoView>(null);
  const [playing, setPlaying] = useState(autoPlay && isActive);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(!minimalControls);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState("Auto");
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isActive) player.play();
    else { player.pause(); setShowControls(false); }
  }, [isActive]);

  useEffect(() => {
    const s1 = player.addListener("playingChange", ({ isPlaying }) => setPlaying(isPlaying));
    const s2 = player.addListener("statusChange", () => {
      const d = player.duration;
      if (d && d > 0) setDuration(d);
    });
    return () => { s1.remove(); s2.remove(); };
  }, [player]);

  useEffect(() => {
    const t = setInterval(() => {
      const ct = player.currentTime;
      if (ct !== undefined) {
        setCurrentTime(ct);
        const d = player.duration;
        if (d && d > 0 && onProgress) onProgress(ct, d);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [player, onProgress]);

  const bumpControls = useCallback(() => {
    if (minimalControls) return;
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setShowControls(false);
      setShowSpeedMenu(false);
      setShowQualityMenu(false);
    }, 3500);
  }, [minimalControls]);

  const skipBack = useCallback(() => {
    player.currentTime = Math.max(0, player.currentTime - 10);
  }, [player]);

  const skipFwd = useCallback(() => {
    const d = player.duration ?? 0;
    player.currentTime = d > 0 ? Math.min(d, player.currentTime + 10) : player.currentTime + 10;
  }, [player]);

  return (
    <View style={[style, { backgroundColor: "#000" }]}>
      <VideoView
        ref={videoViewRef}
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={minimalControls ? "cover" : "contain"}
        nativeControls={false}
      />

      <Pressable
        onPress={bumpControls}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: BOTTOM_H }}
      />

      {showControls && (
        <ControlsOverlay
          playing={playing}
          currentTime={currentTime}
          duration={duration}
          speed={speed}
          quality={quality}
          showSpeedMenu={showSpeedMenu}
          showQualityMenu={showQualityMenu}
          hasPrev={hasPrev}
          hasNext={hasNext}
          onTogglePlay={() => { playing ? player.pause() : player.play(); bumpControls(); }}
          onSeek={(ratio) => { if (duration > 0) player.currentTime = ratio * duration; bumpControls(); }}
          onSetSpeed={(s) => { player.playbackRate = s; setSpeed(s); setShowSpeedMenu(false); bumpControls(); }}
          onSetQuality={(q) => { setQuality(q); setShowQualityMenu(false); bumpControls(); }}
          onToggleSpeedMenu={() => { setShowSpeedMenu((p) => !p); setShowQualityMenu(false); }}
          onToggleQualityMenu={() => { setShowQualityMenu((p) => !p); setShowSpeedMenu(false); }}
          onBump={bumpControls}
          onSkipBack={skipBack}
          onSkipFwd={skipFwd}
          onPrev={onPrev}
          onNext={onNext}
          onFullscreen={() => videoViewRef.current?.enterFullscreen()}
        />
      )}

      {minimalControls && !playing && (
        <Pressable
          onPress={() => player.play()}
          style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}
        >
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontSize: 24 }}>▶</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chipBtn: {
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 9, paddingVertical: 5,
    borderRadius: 7, borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
  },
  chipText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  popupMenu: {
    position: "absolute", backgroundColor: "rgba(15,15,15,0.96)",
    borderRadius: 12, overflow: "hidden", minWidth: 100,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  menuHeader: {
    color: "rgba(255,255,255,0.45)", fontSize: 10, fontWeight: "700",
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4,
    textTransform: "uppercase", letterSpacing: 0.8,
  },
  menuItem: { paddingHorizontal: 16, paddingVertical: 10 },
  menuItemActive: { backgroundColor: "rgba(255,255,255,0.12)" },
  menuItemText: { color: "rgba(255,255,255,0.75)", fontSize: 13, textAlign: "center" },
  menuItemTextActive: { color: "#fff", fontWeight: "800" },
  timeText: { color: "rgba(255,255,255,0.75)", fontSize: 10 },
});
