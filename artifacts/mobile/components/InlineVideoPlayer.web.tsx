import React, { useCallback, useEffect, useRef, useState } from "react";

function getEmbedUrl(url: string): string | null {
  const driveFile = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFile) return `https://drive.google.com/file/d/${driveFile[1]}/preview`;
  const driveOpen = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpen) return `https://drive.google.com/file/d/${driveOpen[1]}/preview`;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`;
  if (url.includes("youtube.com/embed/") || (url.includes("drive.google.com") && url.includes("/preview"))) return url;
  return null;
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

const SPEEDS    = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITIES = ["Auto", "1080p", "720p", "480p", "360p"];
const BAR_H     = 76;
const HIDE_MS   = 3500;

function fmt(s: number) {
  if (!s || !isFinite(s) || isNaN(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export function InlineVideoPlayer(props: InlineVideoPlayerProps) {
  const embedUrl = getEmbedUrl(props.url);
  if (embedUrl) {
    return (
      <div style={{ position: "relative", backgroundColor: "#000", overflow: "hidden", ...(props.style as React.CSSProperties) }}>
        <iframe
          src={embedUrl}
          style={{ width: "100%", height: "100%", border: "none", display: "block" }}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          title="Video player"
        />
      </div>
    );
  }
  return <NativeWebVideoPlayer {...props} />;
}

function NativeWebVideoPlayer({
  url, loop = false, autoPlay = true, isActive = true,
  muted = false, style, onProgress,
  onNext, onPrev, hasNext = false, hasPrev = false,
}: InlineVideoPlayerProps) {
  const videoRef   = useRef<HTMLVideoElement | null>(null);
  const wrapRef    = useRef<HTMLDivElement | null>(null);
  const hideTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing,      setPlaying]      = useState(false);
  const [currentTime,  setCurrentTime]  = useState(0);
  const [duration,     setDuration]     = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [speed,        setSpeed]        = useState(1);
  const [quality,      setQuality]      = useState("Auto");
  const [showSpeed,    setShowSpeed]    = useState(false);
  const [showQuality,  setShowQuality]  = useState(false);

  const bump = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setShowControls(false);
      setShowSpeed(false);
      setShowQuality(false);
    }, HIDE_MS);
  }, []);

  useEffect(() => {
    bump();
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current); };
  }, [bump]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.paused ? v.play().catch(() => {}) : v.pause();
    bump();
  }, [bump]);

  const seek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const r   = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const rat = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const v   = videoRef.current;
    if (v && isFinite(v.duration)) v.currentTime = rat * v.duration;
    bump();
  }, [bump]);

  const skipBack = useCallback(() => {
    const v = videoRef.current;
    if (v) v.currentTime = Math.max(0, v.currentTime - 10);
    bump();
  }, [bump]);

  const skipFwd = useCallback(() => {
    const v = videoRef.current;
    if (v) v.currentTime = isFinite(v.duration) ? Math.min(v.duration, v.currentTime + 10) : v.currentTime + 10;
    bump();
  }, [bump]);

  const applySpeed = useCallback((s: number) => {
    if (videoRef.current) videoRef.current.playbackRate = s;
    setSpeed(s);
    setShowSpeed(false);
    bump();
  }, [bump]);

  const enterFullscreen = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    bump();
  }, [bump]);

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div ref={wrapRef} style={{ position: "relative", backgroundColor: "#000", overflow: "hidden", ...(style as React.CSSProperties) }}>
      <video
        ref={videoRef}
        src={url}
        autoPlay={autoPlay && isActive}
        loop={loop}
        muted={muted}
        playsInline
        style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
        onPlay={()  => setPlaying(true)}
        onPause={()  => setPlaying(false)}
        onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
        onTimeUpdate={e => {
          const v = e.currentTarget;
          setCurrentTime(v.currentTime);
          if (v.duration && onProgress) onProgress(v.currentTime, v.duration);
        }}
      />

      {/* Invisible tap zone when controls are hidden */}
      {!showControls && (
        <div style={{ position: "absolute", inset: 0, cursor: "pointer" }} onClick={bump} />
      )}

      {/* Controls overlay */}
      {showControls && (
        <>
          {/* Dim */}
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.28)", pointerEvents: "none" }} />

          {/* Centre controls: Prev | -10 | Play/Pause | +10 | Next */}
          <div
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: BAR_H, display: "flex", alignItems: "center", justifyContent: "center" }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>

              {/* Prev lesson */}
              <button
                onClick={() => { onPrev?.(); bump(); }}
                disabled={!hasPrev}
                style={{ ...iconBtn, opacity: hasPrev ? 1 : 0.3 }}
                title="Previous lesson"
              >
                <span style={{ fontSize: 20 }}>⏮</span>
              </button>

              {/* Rewind 10s */}
              <button onClick={skipBack} style={iconBtn} title="Rewind 10s">
                <span style={{ fontSize: 20, lineHeight: 1 }}>↺</span>
                <span style={{ fontSize: 9, fontWeight: 800, marginTop: -2, lineHeight: 1 }}>10</span>
              </button>

              {/* Play / Pause */}
              <button
                onClick={togglePlay}
                style={{ ...iconBtn, width: 58, height: 58, borderRadius: "50%", background: "rgba(0,0,0,0.55)", border: "1.5px solid rgba(255,255,255,0.45)", fontSize: 24 }}
                title={playing ? "Pause" : "Play"}
              >
                {playing ? "⏸" : "▶"}
              </button>

              {/* Forward 10s */}
              <button onClick={skipFwd} style={iconBtn} title="Forward 10s">
                <span style={{ fontSize: 20, lineHeight: 1 }}>↻</span>
                <span style={{ fontSize: 9, fontWeight: 800, marginTop: -2, lineHeight: 1 }}>10</span>
              </button>

              {/* Next lesson */}
              <button
                onClick={() => { onNext?.(); bump(); }}
                disabled={!hasNext}
                style={{ ...iconBtn, opacity: hasNext ? 1 : 0.3 }}
                title="Next lesson"
              >
                <span style={{ fontSize: 20 }}>⏭</span>
              </button>

            </div>
          </div>

          {/* Speed popup */}
          {showSpeed && (
            <div style={popup({ bottom: BAR_H + 6, right: 54 })} onClick={e => e.stopPropagation()}>
              <div style={popupHeader}>Speed</div>
              {SPEEDS.map(s => (
                <div key={s} onClick={() => applySpeed(s)} style={popupItem(speed === s)}>{s}x</div>
              ))}
            </div>
          )}

          {/* Quality popup */}
          {showQuality && (
            <div style={popup({ bottom: BAR_H + 6, right: 8 })} onClick={e => e.stopPropagation()}>
              <div style={popupHeader}>Quality</div>
              {QUALITIES.map(q => (
                <div key={q} onClick={() => { setQuality(q); setShowQuality(false); bump(); }} style={popupItem(quality === q)}>{q}</div>
              ))}
            </div>
          )}

          {/* Bottom bar */}
          <div
            style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: BAR_H, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "0 14px 12px", background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 100%)" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Seek bar */}
            <div style={{ height: 22, display: "flex", alignItems: "center", cursor: "pointer", marginBottom: 8 }} onClick={seek}>
              <div style={{ position: "relative", flex: 1, height: 3, background: "rgba(255,255,255,0.25)", borderRadius: 2 }}>
                <div style={{ height: "100%", width: `${progress * 100}%`, background: "#fff", borderRadius: 2 }} />
                <div style={{ position: "absolute", top: -4, left: `${progress * 100}%`, marginLeft: -6, width: 12, height: 12, borderRadius: "50%", background: "#fff" }} />
              </div>
            </div>

            {/* Controls row */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "monospace" }}>{fmt(currentTime)} / {fmt(duration)}</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <div style={chip} onClick={e => { e.stopPropagation(); setShowQuality(p => !p); setShowSpeed(false); bump(); }}>{quality}</div>
                <div style={chip} onClick={e => { e.stopPropagation(); setShowSpeed(p => !p); setShowQuality(false); bump(); }}>{speed}x</div>
                <div style={chip} onClick={e => { e.stopPropagation(); enterFullscreen(); }} title="Fullscreen">⛶</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const iconBtn: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  width: 44,
  height: 44,
  borderRadius: "50%",
  background: "transparent",
  border: "none",
  color: "#fff",
  cursor: "pointer",
  userSelect: "none",
  padding: 0,
};

const chip: React.CSSProperties = {
  background: "rgba(0,0,0,0.65)",
  padding: "5px 10px",
  borderRadius: 7,
  border: "1px solid rgba(255,255,255,0.2)",
  color: "#fff",
  fontSize: 10,
  fontWeight: 700,
  cursor: "pointer",
  userSelect: "none",
  lineHeight: "1.2",
};

const popup = (pos: React.CSSProperties): React.CSSProperties => ({
  position: "absolute",
  background: "rgba(10,10,20,0.97)",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.12)",
  minWidth: 100,
  zIndex: 20,
  overflow: "hidden",
  ...pos,
});

const popupHeader: React.CSSProperties = {
  color: "rgba(255,255,255,0.4)", fontSize: 9, fontWeight: 700,
  padding: "8px 14px 4px", textTransform: "uppercase",
};

const popupItem = (active: boolean): React.CSSProperties => ({
  padding: "10px 14px",
  cursor: "pointer",
  textAlign: "center",
  fontSize: 13,
  color: active ? "#fff" : "rgba(255,255,255,0.7)",
  fontWeight: active ? 800 : 400,
  background: active ? "rgba(255,255,255,0.13)" : "transparent",
});
