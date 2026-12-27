// Track 4 Ultra — Editorial Story Stages:
// NewspaperFrontPage2D, PolaroidWallStage2D + computePolaroidLayout(), SplitBeforeAfterStage2D.
// 100% deterministic (zero Math.random/Date.now).
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { h1 } from "../../core/random.ts";
import { CLAMP, MOTION_THEME, useTiming } from "../../core/safeZones.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);

// ─── 1. NewspaperFrontPage2D ─────────────────────────────────────────────────

export interface NewspaperFrontPage2DProps {
  masthead?: string;
  issueDate?: string;
  priceTag?: string;
  headline: string;
  subhead?: string;
  highlightPhrase?: string;
  heroContent?: React.ReactNode;
  columns?: readonly [string, string];
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Iconic spinning/slamming broadsheet newspaper front page with highlighter sweep and 2-column body. */
export const NewspaperFrontPage2D: React.FC<NewspaperFrontPage2DProps> = ({
  masthead = "THE DAILY CHRONICLE",
  issueDate = "SPECIAL EDITION · 1999",
  priceTag = "VOL. XLII · NO. 7",
  headline,
  subhead,
  highlightPhrase,
  heroContent,
  columns,
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 145, mass: 0.78 } });
  const sweep = easeOutQuint(interpolate(frame, [delay + 12, delay + 28], [0, 1], CLAMP));

  let headNode: React.ReactNode = headline;
  if (highlightPhrase && headline.includes(highlightPhrase)) {
    const idx = headline.indexOf(highlightPhrase);
    headNode = (
      <>
        {headline.slice(0, idx)}
        <span
          style={{
            backgroundImage: "linear-gradient(90deg, rgba(250,204,21,0.58), rgba(250,204,21,0.58))",
            backgroundRepeat: "no-repeat",
            backgroundSize: `${(sweep * 100).toFixed(1)}% 100%`,
            padding: "0 6px",
          }}
        >
          {highlightPhrase}
        </span>
        {headline.slice(idx + highlightPhrase.length)}
      </>
    );
  }

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 40%, #2a241d 0%, #100e0c 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "110px 54px",
        ...style,
      }}
    >
      <div
        style={{
          width: "100%",
          background: "linear-gradient(170deg, #f5f0e2 0%, #e6ddc5 100%)",
          color: "#151412",
          border: "3px solid #2b2722",
          borderRadius: 6,
          padding: "36px 38px",
          boxShadow: "0 34px 74px rgba(0,0,0,0.7)",
          fontFamily: "Georgia, 'Times New Roman', serif",
          opacity: frame < delay ? 0 : clamp01(sp * 1.25),
          transform: `scale(${interpolate(sp, [0, 1], [0.76, 1], CLAMP).toFixed(4)}) rotate(${interpolate(sp, [0, 1], [-8, -1.2], CLAMP).toFixed(2)}deg)`,
        }}
      >
        <div style={{ textAlign: "center", fontSize: 44, fontWeight: 900, letterSpacing: 2.5, borderBottom: "4px double #1c1917", paddingBottom: 10 }}>
          {masthead}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 700, borderBottom: "2px solid #1c1917", padding: "8px 0", marginBottom: 22, letterSpacing: 1 }}>
          <span>{issueDate}</span>
          <span>{priceTag}</span>
        </div>
        <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.06, textAlign: "center", textTransform: "uppercase", letterSpacing: -0.8 }}>
          {headNode}
        </div>
        {subhead ? (
          <div style={{ fontSize: 24, fontStyle: "italic", textAlign: "center", color: "#3f3a34", marginTop: 14 }}>{subhead}</div>
        ) : null}
        {heroContent ? (
          <div style={{ marginTop: 22, border: "2px solid #1c1917", padding: 8, background: "#dfd5bc" }}>{heroContent}</div>
        ) : null}
        {columns ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, marginTop: 22, fontSize: 19, lineHeight: 1.45, color: "#292524" }}>
            <div>{columns[0]}</div>
            <div style={{ borderLeft: "1.5px solid #9c927f", paddingLeft: 20 }}>{columns[1]}</div>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ─── 2. PolaroidWallStage2D + computePolaroidLayout ──────────────────────────

export interface PolaroidSlot {
  leftPct: number;
  topPct: number;
  rotateDeg: number;
}

/** Pure deterministic Polaroid collage position + organic tilt generator. */
export function computePolaroidLayout(count: number, seed = 23): PolaroidSlot[] {
  const n = Math.max(0, Math.floor(count));
  const cols = n <= 2 ? 1 : 2;
  const rows = Math.max(1, Math.ceil(n / cols));
  const out: PolaroidSlot[] = [];
  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const baseLeft = cols === 1 ? 50 : col === 0 ? 29 : 71;
    const baseTop = rows === 1 ? 50 : 24 + (row / Math.max(1, rows - 1)) * 50;
    const jx = (h1(seed + i * 7 + 1) - 0.5) * 7;
    const jy = (h1(seed + i * 7 + 2) - 0.5) * 6;
    const rot = (h1(seed + i * 7 + 3) - 0.5) * 14;
    out.push({ leftPct: baseLeft + jx, topPct: baseTop + jy, rotateDeg: rot });
  }
  return out;
}

export interface PolaroidItem {
  caption: string;
  content: React.ReactNode;
  date?: string;
  appearAtFrame?: number;
}

export const PolaroidWallStage2D: React.FC<{
  items: readonly PolaroidItem[];
  activeIndex?: number;
  bgColor?: string;
  staggerFrames?: number;
  seed?: number;
  frame?: number;
  fps?: number;
}> = ({ items, activeIndex, bgColor = "#1a1714", staggerFrames = 8, seed = 23, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const slots = computePolaroidLayout(items.length, seed);

  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, #2c2620 0%, ${bgColor} 100%)` }}>
      {items.map((it, i) => {
        const slot = slots[i];
        const at = it.appearAtFrame ?? i * staggerFrames;
        const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 15, stiffness: 165, mass: 0.72 } });
        const hasFocus = activeIndex !== undefined;
        const isFocus = activeIndex === i;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${slot.leftPct.toFixed(1)}%`,
              top: `${slot.topPct.toFixed(1)}%`,
              width: 390,
              padding: "18px 18px 54px",
              background: "#faf8f2",
              borderRadius: 4,
              boxShadow: isFocus ? "0 34px 72px rgba(0,0,0,0.75)" : "0 20px 44px rgba(0,0,0,0.5)",
              zIndex: isFocus ? 20 : i + 1,
              opacity: frame < at ? 0 : clamp01(sp * 1.3) * (hasFocus && !isFocus ? 0.55 : 1),
              transform: `translate(-50%, -50%) scale(${(interpolate(sp, [0, 1], [1.2, 1], CLAMP) * (isFocus ? 1.12 : 1)).toFixed(4)}) rotate(${(isFocus ? 0 : slot.rotateDeg).toFixed(2)}deg)`,
            }}
          >
            {/* Masking tape strip */}
            <div style={{ position: "absolute", top: -14, left: "50%", width: 96, height: 28, background: "rgba(250, 232, 175, 0.72)", transform: "translateX(-50%) rotate(-2deg)" }} />
            <div style={{ width: "100%", height: 290, overflow: "hidden", background: "#111827" }}>{it.content}</div>
            <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: MOTION_THEME.font }}>
              <span style={{ fontSize: 23, fontWeight: 800, color: "#1c1917" }}>{it.caption}</span>
              {it.date ? <span style={{ fontSize: 16, fontWeight: 700, color: "#78716c" }}>{it.date}</span> : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ─── 3. SplitBeforeAfterStage2D ──────────────────────────────────────────────

/** Dramatic full-screen Before vs After story stage with animated vertical wipe slider. */
export const SplitBeforeAfterStage2D: React.FC<{
  before: React.ReactNode;
  after: React.ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  wipeProgress?: number; // 0..1 optional explicit override; otherwise auto-sweeps
  startFrame?: number;
  sweepFrames?: number;
  accentColor?: string;
  frame?: number;
  fps?: number;
}> = ({
  before,
  after,
  beforeLabel = "BEFORE",
  afterLabel = "AFTER",
  wipeProgress,
  startFrame = 12,
  sweepFrames = 36,
  accentColor = "#ffd23f",
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const autoP = easeOutQuint(interpolate(frame, [startFrame, startFrame + Math.max(1, sweepFrames)], [0.15, 0.85], CLAMP));
  const p = clamp01(wipeProgress ?? autoP);
  const pct = (p * 100).toFixed(2);

  return (
    <AbsoluteFill style={{ overflow: "hidden", fontFamily: MOTION_THEME.font }}>
      <AbsoluteFill>{before}</AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 ${(100 - p * 100).toFixed(2)}% 0 0)` }}>{after}</AbsoluteFill>

      {/* Glowing vertical slider bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${pct}%`,
          width: 6,
          background: accentColor,
          boxShadow: `0 0 24px ${accentColor}`,
          transform: "translateX(-50%)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: 58,
            height: 58,
            borderRadius: 999,
            background: "#0d111a",
            border: `4px solid ${accentColor}`,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            fontWeight: 900,
            transform: "translate(-50%, -50%)",
            boxShadow: `0 10px 26px rgba(0,0,0,0.6)`,
          }}
        >
          ⇄
        </div>
      </div>

      {/* Labels */}
      <div style={{ position: "absolute", top: 68, left: 48, padding: "8px 18px", borderRadius: 999, background: "rgba(10,14,24,0.86)", border: `2px solid ${accentColor}`, color: accentColor, fontSize: 20, fontWeight: 900, letterSpacing: 1.4 }}>
        {afterLabel}
      </div>
      <div style={{ position: "absolute", top: 68, right: 48, padding: "8px 18px", borderRadius: 999, background: "rgba(10,14,24,0.86)", border: "2px solid rgba(255,255,255,0.28)", color: "#ffffff", fontSize: 20, fontWeight: 900, letterSpacing: 1.4 }}>
        {beforeLabel}
      </div>
    </AbsoluteFill>
  );
};
