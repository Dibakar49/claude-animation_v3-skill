// Editorial callouts, stamps, highlighters, red circles, pills, patches, and coin-flip cards.
import React from "react";
import { interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { Entrance2D } from "../edit/motion.tsx";

export const PillBadge2D: React.FC<{
  text: string;
  delay?: number;
  accentColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, accentColor = MOTION_THEME.colors.accent, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 22px",
        borderRadius: 999,
        background: "rgba(14, 10, 18, 0.9)",
        border: `2px solid ${accentColor}`,
        boxShadow: `0 0 28px ${accentColor}44`,
        opacity: frame < delay ? 0 : p,
        transform: `scale(${interpolate(p, [0, 1], [0.72, 1], CLAMP)})`,
        fontFamily: MOTION_THEME.font,
        fontWeight: 700,
        fontSize: 24,
        color: MOTION_THEME.colors.text,
        ...style,
      }}
    >
      <span style={{ width: 10, height: 10, borderRadius: "50%", background: accentColor }} />
      {text}
    </div>
  );
};

export const Stamp2D: React.FC<{
  text: string;
  color?: string;
  variant?: "ink" | "tape" | "badge";
  tiltDeg?: number;
  delay?: number;
  compact?: boolean;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, color = "#e0483e", variant = "ink", tiltDeg = -8, delay = 4, compact = false, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.punch });
  const scale = interpolate(p, [0, 1], [variant === "tape" ? 1.18 : 1.85, 1], CLAMP);
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  const isTape = variant === "tape";
  const isBadge = variant === "badge";
  return (
    <div
      style={{
        display: "inline-block",
        padding: compact ? "6px 14px" : "10px 22px",
        borderRadius: isTape ? 3 : isBadge ? 999 : 10,
        border: isTape ? "1px solid rgba(43,38,34,0.22)" : isBadge ? "none" : `${compact ? 3 : 4}px solid ${color}`,
        outline: isTape || isBadge ? "none" : `2px solid ${color}88`,
        outlineOffset: compact ? 3 : 5,
        background: isTape ? "rgba(235, 222, 185, 0.92)" : isBadge ? color : "rgba(18, 12, 24, 0.86)",
        color: isTape ? "#2b2622" : isBadge ? "#ffffff" : color,
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        fontSize: compact ? 22 : 34,
        lineHeight: 1.25,
        letterSpacing: 2,
        textTransform: "uppercase",
        opacity: op,
        transform: `rotate(${tiltDeg}deg) scale(${scale})`,
        boxShadow: isTape ? "0 8px 18px rgba(0,0,0,0.22)" : "0 14px 32px rgba(0,0,0,0.5)",
        ...style,
      }}
    >
      {text}
    </div>
  );
};

export const CalloutCard2D: React.FC<{
  title: string;
  subtitle?: string;
  accentColor?: string;
  variant?: "card" | "sticker" | "tag";
  compact?: boolean;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ title, subtitle, accentColor = MOTION_THEME.colors.accent, variant = "card", compact = false, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const isSticker = variant === "sticker";
  const isTag = variant === "tag";
  return (
    <Entrance2D
      delay={delay}
      preset="crisp"
      frame={frame}
      fps={fps}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? 10 : 14,
        padding: isTag ? (compact ? "7px 12px" : "9px 16px") : compact ? "10px 14px" : "14px 20px",
        borderRadius: isTag ? 999 : isSticker ? 16 : compact ? 14 : 18,
        background: isSticker ? "#fffdf8" : MOTION_THEME.colors.surface,
        border: isSticker ? "4px solid #ffffff" : `2px solid ${MOTION_THEME.colors.border}`,
        borderLeft: isTag || isSticker ? undefined : `${compact ? 5 : 7}px solid ${accentColor}`,
        boxShadow: isSticker ? "0 16px 34px rgba(0,0,0,0.34), 0 0 0 2px rgba(20,18,27,0.16)" : "0 18px 40px rgba(0,0,0,0.5)",
        fontFamily: MOTION_THEME.font,
        transform: isSticker ? "rotate(-2deg)" : undefined,
        ...style,
      }}
    >
      <div>
        {subtitle ? (
          <div style={{ fontSize: compact ? 13 : 16, fontWeight: 700, color: isSticker ? "#6c635a" : MOTION_THEME.colors.muted, letterSpacing: 1, textTransform: "uppercase" }}>
            {subtitle}
          </div>
        ) : null}
        <div style={{ fontSize: compact ? 20 : 28, fontWeight: 800, color: isSticker ? "#1d1916" : MOTION_THEME.colors.text, lineHeight: 1.24 }}>{title}</div>
      </div>
    </Entrance2D>
  );
};

export const Highlighter2D: React.FC<{
  text: string;
  color?: string;
  textColor?: string;
  delay?: number;
  drawFrames?: number;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ text, color = "#fde047", textColor = "#1d1916", delay = 0, drawFrames = 14, frame: frameIn, style }) => {
  const { frame } = useTiming(frameIn);
  const prog = interpolate(frame, [delay, delay + drawFrames], [0, 100], { easing: MOTION_THEME.ease.out, ...CLAMP });
  return (
    <span style={{ position: "relative", display: "inline-block", padding: "2px 10px", fontFamily: MOTION_THEME.font, fontWeight: 800, color: textColor, lineHeight: 1.26, ...style }}>
      <span style={{ position: "absolute", left: 0, top: "10%", bottom: "8%", width: `${prog}%`, background: color, borderRadius: 6, zIndex: 0 }} />
      <span style={{ position: "relative", zIndex: 1 }}>{text}</span>
    </span>
  );
};

export const RedCircle2D: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
  delay?: number;
  drawFrames?: number;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ width = 260, height = 100, color = "#dc2626", strokeWidth = 6, delay = 0, drawFrames = 18, frame: frameIn, style }) => {
  const { frame } = useTiming(frameIn);
  const prog = interpolate(frame, [delay, delay + drawFrames], [0, 1], { easing: MOTION_THEME.ease.out, ...CLAMP });
  const rx = width * 0.45;
  const ry = height * 0.4;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const d = `M ${(cx - rx * 0.92).toFixed(1)},${(cy - ry * 0.25).toFixed(1)} C ${(cx - rx * 0.85).toFixed(1)},${(cy - ry * 1.15).toFixed(1)} ${(cx + rx * 0.95).toFixed(1)},${(cy - ry * 1.05).toFixed(1)} ${(cx + rx * 0.96).toFixed(1)},${(cy + ry * 0.05).toFixed(1)} C ${(cx + rx * 0.92).toFixed(1)},${(cy + ry * 1.12).toFixed(1)} ${(cx - rx * 0.98).toFixed(1)},${(cy + ry * 1.04).toFixed(1)} ${(cx - rx * 0.94).toFixed(1)},${(cy - ry * 0.12).toFixed(1)}`;
  const pathLen = Math.round(2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2) * 1.15);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible", pointerEvents: "none", ...style }}>
      <path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={pathLen} strokeDashoffset={pathLen * (1 - prog)} style={{ filter: `drop-shadow(0 2px 6px ${color}55)` }} />
    </svg>
  );
};

export const CoinFlipCard2D: React.FC<{
  label: string;
  sublabel?: string;
  size?: number;
  bgColor?: string;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ label, sublabel, size = 160, bgColor = "#111315", accentColor = "#4ade80", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const rotY = interpolate(p, [0, 1], [95, 0], CLAMP);
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 12, opacity: op, ...style }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: bgColor,
          border: `4px solid ${accentColor}`,
          boxShadow: `0 18px 36px rgba(0,0,0,0.22), 0 0 24px ${accentColor}33`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: 16,
          color: "#ffffff",
          fontFamily: MOTION_THEME.font,
          fontWeight: 800,
          fontSize: Math.round(size * 0.2),
          lineHeight: 1.18,
          transform: `perspective(800px) rotateY(${rotY}deg) scale(${interpolate(p, [0, 1], [0.82, 1], CLAMP)})`,
        }}
      >
        {label}
      </div>
      {sublabel ? <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 700, fontSize: 22, color: "#111315", letterSpacing: 0.4 }}>{sublabel}</div> : null}
    </div>
  );
};

export const PatchBadge2D: React.FC<{
  text: string;
  bgColor?: string;
  borderColor?: string;
  tiltDeg?: number;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, bgColor = "#1f6f4a", borderColor = "#f5efe6", tiltDeg = -3, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.punch });
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  return (
    <div
      style={{
        display: "inline-block",
        padding: "14px 28px",
        borderRadius: 18,
        background: bgColor,
        border: `3px dashed ${borderColor}`,
        outline: `6px solid ${bgColor}`,
        boxShadow: "0 20px 42px rgba(0,0,0,0.42)",
        color: "#ffffff",
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        fontSize: 32,
        lineHeight: 1.24,
        letterSpacing: 1.5,
        textTransform: "uppercase",
        opacity: op,
        transform: `rotate(${tiltDeg}deg) scale(${interpolate(p, [0, 1], [1.35, 1], CLAMP)})`,
        ...style,
      }}
    >
      {text}
    </div>
  );
};
