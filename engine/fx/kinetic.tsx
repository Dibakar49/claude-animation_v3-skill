// Kinetic typography overlays: WordReveal2D, Typewriter2D, BehindTitle2D, NeonStatement2D.
import React from "react";
import { interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { Entrance2D } from "../edit/motion.tsx";

export const WordReveal2D: React.FC<{
  text: string;
  delay?: number;
  staggerFrames?: number;
  highlightWord?: string;
  highlightColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, staggerFrames = 3, highlightWord, highlightColor = MOTION_THEME.colors.accent, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const target = highlightWord?.toLowerCase();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 18, fontFamily: MOTION_THEME.font, fontWeight: 800, ...style }}>
      {text.split(" ").map((word, i) => {
        const f = Math.max(0, frame - delay - i * staggerFrames);
        const p = spring({ frame: f, fps, config: MOTION_THEME.spring.snappy });
        const active = frame >= delay + i * staggerFrames;
        const isHi = target && word.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "") === target;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: active ? p : 0,
              color: isHi ? highlightColor : MOTION_THEME.colors.text,
              WebkitTextStroke: "12px #100814",
              paintOrder: "stroke fill",
              textShadow: "0 6px 24px rgba(0,0,0,0.9)",
              transform: `translateY(${interpolate(p, [0, 1], [28, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.88, 1], CLAMP)})`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const Typewriter2D: React.FC<{
  text: string;
  delay?: number;
  charsPerFrame?: number;
  cursor?: boolean;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, charsPerFrame = 0.6, cursor = true, frame: frameIn, style }) => {
  const { frame } = useTiming(frameIn);
  const f = Math.max(0, frame - delay);
  const shown = Math.min(text.length, Math.floor(f * charsPerFrame));
  const blink = cursor && shown < text.length ? (Math.floor(frame / 8) % 2 === 0 ? "|" : " ") : "";
  return (
    <span style={{ fontFamily: MOTION_THEME.font, ...style }}>
      {text.slice(0, shown)}
      {blink}
    </span>
  );
};

export const BehindTitle2D: React.FC<{
  text: string;
  color?: string;
  size?: number;
  yPct?: number;
  serif?: boolean;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, color = "#d93829", size = 128, yPct = 0.24, serif = true, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.crisp });
  return (
    <div
      style={{
        position: "absolute",
        top: `${(yPct * 100).toFixed(1)}%`,
        left: 36,
        right: 36,
        textAlign: "center",
        fontFamily: serif ? "Georgia, 'Times New Roman', serif" : MOTION_THEME.font,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: serif ? interpolate(p, [0, 1], [10, 2], CLAMP) : interpolate(p, [0, 1], [12, 4], CLAMP),
        textTransform: "uppercase",
        color,
        opacity: frame < delay ? 0 : p,
        transform: `translateY(${interpolate(p, [0, 1], [34, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.94, 1], CLAMP)})`,
        textShadow: "0 14px 36px rgba(0,0,0,0.45)",
        pointerEvents: "none",
        ...style,
      }}
    >
      {text}
    </div>
  );
};

export const NeonStatement2D: React.FC<{
  text: string;
  accentColor?: string;
  compact?: boolean;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, accentColor = "#9b7958", compact = false, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  return (
    <Entrance2D
      delay={delay}
      preset="bouncy"
      frame={frame}
      fps={fps}
      style={{
        padding: compact ? "14px 18px" : "22px 28px",
        borderRadius: compact ? 16 : 22,
        background: "linear-gradient(135deg, #3b3028, #221e1b)",
        border: `2px solid ${accentColor}`,
        boxShadow: "0 20px 44px rgba(0,0,0,0.55)",
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        fontSize: compact ? 22 : 34,
        color: "#ffffff",
        textTransform: "uppercase",
        textAlign: "center",
        letterSpacing: 1,
        ...style,
      }}
    >
      {text}
    </Entrance2D>
  );
};
