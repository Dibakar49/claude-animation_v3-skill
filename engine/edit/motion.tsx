// 2D motion primitives, backdrops, chapter cards, pinned notes, and orbit nodes.
import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile } from "remotion";
import { CLAMP, MOTION_THEME, type SpringPreset, useTiming } from "../core/safeZones.ts";

export const Entrance2D: React.FC<{
  delay?: number;
  risePx?: number;
  fromScale?: number;
  preset?: SpringPreset;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay = 0, risePx = 36, fromScale = 0.94, preset = "smooth", frame: frameIn, fps: fpsIn, style, children }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring[preset] });
  const op = frame < delay ? 0 : p;
  return (
    <div style={{ opacity: op, transform: `translateY(${interpolate(p, [0, 1], [risePx, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [fromScale, 1], CLAMP)})`, ...style }}>
      {children}
    </div>
  );
};

export const Exit2D: React.FC<{
  durationFrames?: number;
  exitFrames?: number;
  risePx?: number;
  frame?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ durationFrames, exitFrames = 10, risePx = -32, frame: frameIn, style, children }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const total = durationFrames ?? durationInFrames;
  const start = Math.max(0, total - exitFrames - 1);
  const end = Math.max(start + 1, total - 1);
  const y = interpolate(frame, [start, end], [0, risePx], { easing: MOTION_THEME.ease.in, ...CLAMP });
  const opacity = interpolate(frame, [start, end], [1, 0], CLAMP);
  return <div style={{ opacity, transform: `translateY(${y}px)`, ...style }}>{children}</div>;
};

export const KenBurns2D: React.FC<{
  src: string;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  durationFrames?: number;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ src, zoomFrom = 1, zoomTo = 1.09, panX = -24, durationFrames, frame: frameIn, style }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const end = Math.max(1, durationFrames ?? durationInFrames);
  const scale = interpolate(frame, [0, end], [zoomFrom, zoomTo], { easing: MOTION_THEME.ease.inOut, ...CLAMP });
  const x = interpolate(frame, [0, end], [0, panX], { easing: MOTION_THEME.ease.inOut, ...CLAMP });
  return <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale}) translateX(${x}px)`, ...style }} />;
};

export const Parallax2D: React.FC<{
  travelPx?: number;
  durationFrames?: number;
  frame?: number;
  bg?: React.ReactNode;
  mid?: React.ReactNode;
  fg?: React.ReactNode;
}> = ({ travelPx = -100, durationFrames, frame: frameIn, bg, mid, fg }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const end = Math.max(1, durationFrames ?? durationInFrames);
  const x = interpolate(frame, [0, end], [0, travelPx], { easing: MOTION_THEME.ease.inOut, ...CLAMP });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {bg ? <AbsoluteFill style={{ transform: `translateX(${x * 0.3}px)` }}>{bg}</AbsoluteFill> : null}
      {mid ? <AbsoluteFill style={{ transform: `translateX(${x * 0.6}px)` }}>{mid}</AbsoluteFill> : null}
      {fg ? <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>{fg}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

export const BgMesh2D: React.FC<{ bg?: string; primary?: string; accent?: string; frame?: number }> = ({
  bg = MOTION_THEME.colors.bg,
  primary = "#735b49",
  accent = MOTION_THEME.colors.accent,
  frame: frameIn,
}) => {
  const { frame } = useTiming(frameIn);
  const d1 = Math.sin(frame / 55) * 50;
  const d2 = Math.cos(frame / 70) * 40;
  return (
    <AbsoluteFill style={{ background: bg }}>
      <div style={{ position: "absolute", width: 1200, height: 1200, borderRadius: "50%", top: -450, left: -300 + d1, filter: "blur(60px)", background: `radial-gradient(circle, ${primary}38, transparent 62%)` }} />
      <div style={{ position: "absolute", width: 900, height: 900, borderRadius: "50%", bottom: -400, right: -250 - d2, filter: "blur(75px)", background: `radial-gradient(circle, ${accent}28, transparent 65%)` }} />
    </AbsoluteFill>
  );
};

export const StudioBackdrop2D: React.FC<{ centerColor?: string; edgeColor?: string; frameBorder?: boolean; frame?: number }> = ({
  centerColor = "#1b74e4",
  edgeColor = "#0a398a",
  frameBorder = false,
  frame: frameIn,
}) => {
  const { frame } = useTiming(frameIn);
  const drift = Math.sin(frame / 45) * 4;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% ${42 + drift}%, ${centerColor} 0%, ${edgeColor} 88%)` }}>
      {frameBorder ? (
        <div style={{ position: "absolute", inset: 34, borderRadius: 36, border: "4px solid rgba(255,255,255,0.32)", boxShadow: "inset 0 0 48px rgba(255,255,255,0.14)", pointerEvents: "none" }} />
      ) : null}
    </AbsoluteFill>
  );
};

export const PaperGridBg2D: React.FC<{ variant?: "paper" | "emberDark" | "cleanLight"; gridSize?: number }> = ({ variant = "paper", gridSize = 48 }) => {
  const bg = variant === "emberDark" ? "#1c1816" : variant === "cleanLight" ? "#f1f1f1" : "#f5e9d7";
  const line = variant === "emberDark" ? "rgba(255,255,255,0.05)" : "rgba(35,28,22,0.06)";
  const vig = variant === "emberDark" ? "rgba(0,0,0,0.45)" : "rgba(60,45,25,0.08)";
  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px), radial-gradient(circle at 50% 45%, transparent 55%, ${vig} 100%)`,
        backgroundSize: `${gridSize}px ${gridSize}px, ${gridSize}px ${gridSize}px, 100% 100%`,
      }}
    />
  );
};

export const OrbitNodes2D: React.FC<{ radius?: number; count?: number; color?: string; frame?: number }> = ({ radius = 190, count = 6, color = "#4ade80", frame: frameIn }) => {
  const { frame } = useTiming(frameIn);
  const angle0 = (frame / 90) * Math.PI * 2;
  return (
    <div style={{ position: "relative", width: radius * 2 + 40, height: radius + 40, pointerEvents: "none" }}>
      {Array.from({ length: count }, (_, i) => {
        const a = angle0 + (i / count) * Math.PI * 2;
        const x = Math.cos(a) * radius;
        const y = Math.sin(a) * radius * 0.42;
        return (
          <div
            key={i}
            style={{ position: "absolute", left: radius + 20 + x - 10, top: radius * 0.5 + 20 + y - 10, width: 20, height: 20, borderRadius: "50%", background: color, boxShadow: `0 0 18px ${color}` }}
          />
        );
      })}
    </div>
  );
};

export const ChapterCard2D: React.FC<{ chapter: string; title: string; accentColor?: string; frame?: number; fps?: number }> = ({
  chapter,
  title,
  accentColor = MOTION_THEME.colors.accent,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame, fps, config: MOTION_THEME.spring.smooth });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #231635 0%, #0b0711 100%)", justifyContent: "center", alignItems: "center", padding: 72, fontFamily: MOTION_THEME.font, opacity: p }}>
      <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 6, color: accentColor, textTransform: "uppercase", marginBottom: 14 }}>{chapter}</div>
      <div style={{ fontSize: 64, fontWeight: 800, color: "#ffffff", textAlign: "center", lineHeight: 1.08 }}>{title}</div>
    </AbsoluteFill>
  );
};

export const PinnedNote2D: React.FC<{
  title: string;
  body?: string;
  badge?: string;
  tiltDeg?: number;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ title, body, badge, tiltDeg = -2.5, accentColor = "#d94a38", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  return (
    <div
      style={{
        position: "relative",
        padding: "24px 28px",
        background: "#fffdf8",
        border: "1px solid rgba(43,38,34,0.16)",
        borderRadius: 8,
        boxShadow: "0 22px 44px rgba(0,0,0,0.28), 0 4px 10px rgba(0,0,0,0.12)",
        fontFamily: MOTION_THEME.font,
        opacity: op,
        transform: `rotate(${tiltDeg}deg) translateY(${interpolate(p, [0, 1], [32, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.92, 1], CLAMP)})`,
        ...style,
      }}
    >
      <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%) rotate(-3deg)", width: 72, height: 22, background: "rgba(235, 222, 185, 0.85)", boxShadow: "0 2px 4px rgba(0,0,0,0.15)" }} />
      {badge ? <div style={{ display: "inline-block", padding: "3px 10px", marginBottom: 8, borderRadius: 4, background: accentColor, color: "#fff", fontSize: 15, fontWeight: 800, letterSpacing: 1 }}>{badge}</div> : null}
      <div style={{ fontSize: 28, fontWeight: 800, color: "#1d1916", lineHeight: 1.15 }}>{title}</div>
      {body ? <div style={{ marginTop: 6, fontSize: 19, fontWeight: 600, color: "#5e554d", lineHeight: 1.3 }}>{body}</div> : null}
    </div>
  );
};
