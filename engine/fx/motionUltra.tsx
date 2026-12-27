// Track 2 Ultra — Studio-Grade Viral & Broadcast Motion Graphics:
// AnimatedCounterRoll2D, RadarChart2D, StackedBarCompare2D, SearchBarReveal2D,
// BrowserWindowCard2D, SocialPostCard2D, CodeDiffCard2D, PollResultCard2D,
// CountdownClock2D, ParallaxCardStack2D + pure deterministic math helpers.
import React from "react";
import { interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { CARD_THEMES, type CardThemeName } from "./charts.tsx";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);
const easeOutCubic = (u: number): number => 1 - Math.pow(1 - clamp01(u), 3);

// ─── 0. Choreography Helper ──────────────────────────────────────────────────

export interface ChoreographySlot {
  index: number;
  enterFrame: number;
  exitFrame: number;
}

/** Pure deterministic stagger & exit frame planner for multi-card sequences. */
export function computeMotionChoreography(
  count: number,
  startFrame = 0,
  staggerFrames = 8,
  holdFrames = 60,
): ChoreographySlot[] {
  const n = Math.max(0, Math.floor(count));
  const out: ChoreographySlot[] = [];
  for (let i = 0; i < n; i++) {
    const enterFrame = startFrame + i * staggerFrames;
    out.push({ index: i, enterFrame, exitFrame: enterFrame + holdFrames });
  }
  return out;
}

// ─── 1. AnimatedCounterRoll2D (Mechanical Odometer) ──────────────────────────

export interface OdometerChar {
  char: string;
  isDigit: boolean;
  digitValue: number; // 0..9 when isDigit, -1 otherwise
}

/** Pure helper splitting a formatted number string into digit and punctuation slots. */
export function splitOdometerDigits(formatted: string): OdometerChar[] {
  return [...formatted].map((ch) => {
    const code = ch.charCodeAt(0);
    const isDigit = code >= 48 && code <= 57;
    return { char: ch, isDigit, digitValue: isDigit ? code - 48 : -1 };
  });
}

export interface AnimatedCounterRoll2DProps {
  value: string; // e.g. "$1,250,000" or "99.4%"
  label?: string;
  fontSize?: number;
  color?: string;
  accentColor?: string;
  theme?: CardThemeName;
  delay?: number;
  staggerFrames?: number;
  spins?: number; // extra full 0..9 rotations per digit
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Mechanical slot-machine / odometer digit roller where each digit column spins into place. */
export const AnimatedCounterRoll2D: React.FC<AnimatedCounterRoll2DProps> = ({
  value,
  label,
  fontSize = 84,
  color,
  accentColor,
  theme = "darkDoc",
  delay = 0,
  staggerFrames = 2,
  spins = 1,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const textCol = color ?? th.text;
  const acc = accentColor ?? th.accent;
  const chars = splitOdometerDigits(value);
  const cellH = Math.round(fontSize * 1.12);

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "24px 34px",
        borderRadius: 28,
        background: th.card,
        border: `2px solid ${th.border}`,
        borderBottom: `4px solid ${acc}`,
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 54px rgba(0,0,0,0.38)",
        ...style,
      }}
    >
      {label ? (
        <div style={{ fontSize: 20, fontWeight: 800, color: th.muted, textTransform: "uppercase", letterSpacing: 1.4, marginBottom: 10 }}>
          {label}
        </div>
      ) : null}
      <div style={{ display: "inline-flex", alignItems: "center", fontSize, fontWeight: 900, color: textCol, lineHeight: `${cellH}px` }}>
        {chars.map((c, idx) => {
          if (!c.isDigit) {
            return (
              <span key={`p-${idx}`} style={{ color: acc, padding: "0 1px" }}>
                {c.char}
              </span>
            );
          }
          const sp = spring({
            frame: Math.max(0, frame - delay - idx * staggerFrames),
            fps,
            config: { damping: 18, stiffness: 95, mass: 0.9 },
          });
          const totalSteps = spins * 10 + c.digitValue;
          const currentStep = interpolate(sp, [0, 1], [0, totalSteps], CLAMP);
          const displayIdx = currentStep % 10;
          const offsetPx = -displayIdx * cellH;
          return (
            <div
              key={`d-${idx}`}
              style={{
                height: cellH,
                overflow: "hidden",
                width: `${Math.round(fontSize * 0.64)}px`,
                textAlign: "center",
                position: "relative",
              }}
            >
              <div style={{ transform: `translateY(${offsetPx.toFixed(2)}px)` }}>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, k) => (
                  <div key={k} style={{ height: cellH, lineHeight: `${cellH}px`, fontVariantNumeric: "tabular-nums" }}>
                    {d}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 2. RadarChart2D + computeRadarPolygon ───────────────────────────────────

export interface RadarSeries {
  name: string;
  values: readonly number[]; // normalized 0..100 (or 0..maxValue)
  color: string;
}

export interface RadarPoint {
  x: number;
  y: number;
}

/** Pure deterministic polygon vertex calculator for multi-axis spider/radar charts. */
export function computeRadarPolygon(
  values: readonly number[],
  cx: number,
  cy: number,
  radius: number,
  maxValue = 100,
): RadarPoint[] {
  const n = values.length;
  if (n === 0) return [];
  const cap = Math.max(1e-6, maxValue);
  return values.map((v, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = clamp01(v / cap) * radius;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  });
}

export interface RadarChart2DProps {
  heading?: string;
  axes: readonly string[];
  series: readonly RadarSeries[];
  maxValue?: number;
  size?: number;
  rings?: number;
  theme?: CardThemeName;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Animated multi-axis spider/radar chart supporting 1 or 2 overlaid comparison polygons. */
export const RadarChart2D: React.FC<RadarChart2DProps> = ({
  heading,
  axes,
  series,
  maxValue = 100,
  size = 420,
  rings = 4,
  theme = "darkDoc",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 120, mass: 0.85 } });
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;
  const n = Math.max(3, axes.length);

  const ringPolys = Array.from({ length: rings }, (_, rIdx) => {
    const frac = (rIdx + 1) / rings;
    return computeRadarPolygon(Array(n).fill(frac * maxValue), cx, cy, maxR, maxValue)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");
  });

  const outerPts = computeRadarPolygon(Array(n).fill(maxValue), cx, cy, maxR, maxValue);
  const labelPts = computeRadarPolygon(Array(n).fill(maxValue), cx, cy, maxR + 34, maxValue);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "26px 30px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 54px rgba(0,0,0,0.36)",
        ...style,
      }}
    >
      {heading ? <div style={{ fontSize: 28, fontWeight: 900, color: th.text, marginBottom: 10 }}>{heading}</div> : null}
      <svg width={size} height={size}>
        {ringPolys.map((pts, i) => (
          <polygon key={`ring-${i}`} points={pts} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} />
        ))}
        {outerPts.map((p, i) => (
          <line key={`ax-${i}`} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.14)" strokeWidth={1.5} />
        ))}
        {series.map((s) => {
          const scaledVals = s.values.map((v) => v * clamp01(sp));
          const pts = computeRadarPolygon(scaledVals, cx, cy, maxR, maxValue);
          const polyStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
          return (
            <g key={s.name}>
              <polygon points={polyStr} fill={`${s.color}38`} stroke={s.color} strokeWidth={3.5} strokeLinejoin="round" />
              {pts.map((p, k) => (
                <circle key={k} cx={p.x} cy={p.y} r={5.5} fill={s.color} stroke="#ffffff" strokeWidth={2} />
              ))}
            </g>
          );
        })}
        {axes.map((ax, i) => {
          const lp = labelPts[i];
          if (!lp) return null;
          return (
            <text
              key={`lbl-${i}`}
              x={lp.x}
              y={lp.y}
              fill={th.text}
              fontSize={16}
              fontWeight={800}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {ax}
            </text>
          );
        })}
      </svg>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
        {series.map((s) => (
          <div
            key={s.name}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 999,
              background: th.pillBg,
              fontSize: 18,
              fontWeight: 800,
              color: th.text,
            }}
          >
            <span style={{ width: 12, height: 12, borderRadius: 999, background: s.color }} />
            {s.name}
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── 3. StackedBarCompare2D + computeStackedSegments ─────────────────────────

export interface StackedBarItem {
  label: string;
  value: number;
  color: string;
}

export interface ComputedStackedSegment extends StackedBarItem {
  pct: number; // 0..100
}

/** Pure deterministic 100% stacked-bar normalizer. */
export function computeStackedSegments(items: readonly StackedBarItem[]): ComputedStackedSegment[] {
  const total = Math.max(1e-6, items.reduce((s, d) => s + Math.max(0, d.value), 0));
  return items.map((d) => ({
    ...d,
    pct: (Math.max(0, d.value) / total) * 100,
  }));
}

export const StackedBarCompare2D: React.FC<{
  heading?: string;
  items: readonly StackedBarItem[];
  barHeight?: number;
  theme?: CardThemeName;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ heading, items, barHeight = 52, theme = "darkDoc", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const prog = easeOutQuint(interpolate(frame, [delay, delay + 22], [0, 1], CLAMP));
  const segs = computeStackedSegments(items);

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 26,
        padding: "26px 30px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 22px 48px rgba(0,0,0,0.34)",
        ...style,
      }}
    >
      {heading ? <div style={{ fontSize: 28, fontWeight: 900, color: th.text, marginBottom: 18 }}>{heading}</div> : null}
      <div style={{ display: "flex", height: barHeight, borderRadius: 16, overflow: "hidden", background: "rgba(255,255,255,0.08)" }}>
        {segs.map((s, i) => (
          <div
            key={`${s.label}-${i}`}
            style={{
              width: `${(s.pct * prog).toFixed(2)}%`,
              background: s.color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 19,
              fontWeight: 900,
              color: "#0b0f18",
              overflow: "hidden",
              whiteSpace: "nowrap",
              borderRight: i < segs.length - 1 ? "2px solid rgba(0,0,0,0.28)" : undefined,
            }}
          >
            {s.pct >= 13 && prog > 0.7 ? `${Math.round(s.pct)}%` : ""}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 18 }}>
        {segs.map((s, i) => (
          <div
            key={`lg-${i}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 999,
              background: th.pillBg,
              fontSize: 18,
              fontWeight: 700,
              color: th.text,
            }}
          >
            <span style={{ width: 12, height: 12, borderRadius: 999, background: s.color }} />
            <span>{`${s.label} (${Math.round(s.pct)}%)`}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── 4. SearchBarReveal2D ────────────────────────────────────────────────────

export interface SearchBarReveal2DProps {
  query: string;
  suggestions?: readonly string[];
  charsPerFrame?: number;
  delay?: number;
  accentColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** High-retention viral Google/YouTube search bar typing + staggered autocomplete dropdown card. */
export const SearchBarReveal2D: React.FC<SearchBarReveal2DProps> = ({
  query,
  suggestions = [],
  charsPerFrame = 0.75,
  delay = 0,
  accentColor = "#38bdf8",
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 165, mass: 0.72 } });
  const typedCount = Math.min(query.length, Math.floor(Math.max(0, frame - delay - 4) * charsPerFrame));
  const shownText = query.slice(0, typedCount);
  const cursorOn = Math.floor(frame / 7) % 2 === 0;
  const doneTypingFrame = delay + 4 + Math.ceil(query.length / Math.max(0.1, charsPerFrame));

  return (
    <div
      style={{
        background: "rgba(18, 22, 34, 0.96)",
        border: "2px solid rgba(255,255,255,0.16)",
        borderRadius: 28,
        overflow: "hidden",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 26px 60px rgba(0,0,0,0.52)",
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        transform: `translateY(${((1 - sp) * 28).toFixed(1)}px) scale(${(0.94 + 0.06 * sp).toFixed(4)})`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "22px 26px" }}>
        <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={accentColor} strokeWidth={2.8} strokeLinecap="round">
          <circle cx={11} cy={11} r={7} />
          <line x1={16.5} y1={16.5} x2={21} y2={21} />
        </svg>
        <div style={{ fontSize: 30, fontWeight: 800, color: "#ffffff", letterSpacing: -0.3 }}>
          {shownText}
          <span style={{ color: accentColor, opacity: cursorOn ? 1 : 0 }}>|</span>
        </div>
      </div>
      {suggestions.length > 0 && typedCount >= Math.min(3, query.length) && (
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.12)", padding: "10px 14px 16px" }}>
          {suggestions.map((sug, i) => {
            const at = Math.min(doneTypingFrame, delay + 10) + i * 4;
            const sSp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 18, stiffness: 175, mass: 0.7 } });
            return (
              <div
                key={`${sug}-${i}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "12px 16px",
                  borderRadius: 14,
                  background: i === 0 ? `${accentColor}20` : "transparent",
                  opacity: frame < at ? 0 : clamp01(sSp * 1.3),
                  transform: `translateX(${((1 - sSp) * 18).toFixed(1)}px)`,
                }}
              >
                <span style={{ fontSize: 18, color: i === 0 ? accentColor : "#64748b", fontWeight: 900 }}>↗</span>
                <span style={{ fontSize: 24, fontWeight: i === 0 ? 800 : 600, color: i === 0 ? "#ffffff" : "#cbd5e1" }}>{sug}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─── 5. BrowserWindowCard2D ──────────────────────────────────────────────────

export interface BrowserWindowCard2DProps {
  url: string;
  title?: string;
  children: React.ReactNode;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Sleek desktop/mobile browser mockup with macOS dots, URL bar, animated loading rail, and content slot. */
export const BrowserWindowCard2D: React.FC<BrowserWindowCard2DProps> = ({
  url,
  title,
  children,
  accentColor = "#38bdf8",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 17, stiffness: 150, mass: 0.78 } });
  const loadP = easeOutCubic(interpolate(frame, [delay + 2, delay + 20], [0, 1], CLAMP));

  return (
    <div
      style={{
        background: "rgba(14, 18, 30, 0.96)",
        border: "2px solid rgba(255,255,255,0.16)",
        borderRadius: 24,
        overflow: "hidden",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 28px 64px rgba(0,0,0,0.52)",
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        transform: `translateY(${((1 - sp) * 32).toFixed(1)}px) scale(${(0.95 + 0.05 * sp).toFixed(4)})`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", background: "rgba(255,255,255,0.05)" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <span style={{ width: 13, height: 13, borderRadius: 999, background: "#ef4444" }} />
          <span style={{ width: 13, height: 13, borderRadius: 999, background: "#f59e0b" }} />
          <span style={{ width: 13, height: 13, borderRadius: 999, background: "#22c55e" }} />
        </div>
        <div
          style={{
            flex: 1,
            padding: "7px 14px",
            borderRadius: 10,
            background: "rgba(0,0,0,0.35)",
            fontSize: 17,
            fontWeight: 700,
            color: "#cbd5e1",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {title ? `${title} — ${url}` : url}
        </div>
      </div>
      <div style={{ height: 3, background: "rgba(255,255,255,0.06)" }}>
        <div style={{ height: "100%", width: `${(loadP * 100).toFixed(1)}%`, background: accentColor, opacity: loadP >= 0.99 ? 0.35 : 1 }} />
      </div>
      <div style={{ padding: 24 }}>{children}</div>
    </div>
  );
};

// ─── 6. SocialPostCard2D ─────────────────────────────────────────────────────

export interface SocialPostCard2DProps {
  author: string;
  handle: string;
  verified?: boolean;
  body: string;
  likes?: number;
  reposts?: number;
  views?: string;
  timestamp?: string;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Realistic viral X/Threads social post card with verified badge and rolling engagement counters. */
export const SocialPostCard2D: React.FC<SocialPostCard2DProps> = ({
  author,
  handle,
  verified = true,
  body,
  likes = 24800,
  reposts = 4120,
  views,
  timestamp = "2h",
  accentColor = "#38bdf8",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 155, mass: 0.75 } });
  const countP = easeOutQuint(interpolate(frame, [delay + 4, delay + 28], [0, 1], CLAMP));
  const initials = author
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      style={{
        background: "rgba(15, 20, 32, 0.96)",
        border: "2px solid rgba(255,255,255,0.14)",
        borderRadius: 28,
        padding: "26px 30px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 56px rgba(0,0,0,0.48)",
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        transform: `translateY(${((1 - sp) * 28).toFixed(1)}px) scale(${(0.94 + 0.06 * sp).toFixed(4)})`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 999,
              background: accentColor,
              color: "#090d16",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            {initials || "U"}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 24, fontWeight: 900, color: "#ffffff" }}>{author}</span>
              {verified && (
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: accentColor,
                    color: "#090d16",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    fontWeight: 900,
                  }}
                >
                  ✓
                </span>
              )}
            </div>
            <div style={{ fontSize: 18, color: "#94a3b8", fontWeight: 600 }}>{handle}</div>
          </div>
        </div>
        <span style={{ fontSize: 18, color: "#64748b", fontWeight: 700 }}>{timestamp}</span>
      </div>

      <div style={{ fontSize: 29, fontWeight: 600, color: "#f8fafc", lineHeight: 1.32, marginTop: 18 }}>{body}</div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 28,
          marginTop: 22,
          paddingTop: 16,
          borderTop: "1px solid rgba(255,255,255,0.10)",
          fontSize: 19,
          fontWeight: 800,
          color: "#94a3b8",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <span style={{ color: "#f43f5e" }}>♥ {Math.round(likes * countP).toLocaleString("en-US")}</span>
        <span style={{ color: "#22c55e" }}>↻ {Math.round(reposts * countP).toLocaleString("en-US")}</span>
        {views ? <span>◉ {views}</span> : null}
      </div>
    </div>
  );
};

// ─── 7. CodeDiffCard2D ───────────────────────────────────────────────────────

export interface CodeDiffLine {
  text: string;
  kind?: "context" | "add" | "remove";
}

export const CodeDiffCard2D: React.FC<{
  filename: string;
  lines: readonly CodeDiffLine[];
  staggerFrames?: number;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ filename, lines, staggerFrames = 3, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 160, mass: 0.72 } });

  return (
    <div
      style={{
        background: "#0d1117",
        border: "2px solid rgba(255,255,255,0.14)",
        borderRadius: 22,
        overflow: "hidden",
        fontFamily: "ui-monospace, 'SFMono-Regular', Menlo, monospace",
        boxShadow: "0 24px 54px rgba(0,0,0,0.5)",
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        transform: `translateY(${((1 - sp) * 24).toFixed(1)}px)`,
        ...style,
      }}
    >
      <div
        style={{
          padding: "12px 20px",
          background: "rgba(255,255,255,0.05)",
          borderBottom: "1px solid rgba(255,255,255,0.10)",
          fontSize: 18,
          fontWeight: 700,
          color: "#94a3b8",
        }}
      >
        {filename}
      </div>
      <div style={{ padding: "14px 0" }}>
        {lines.map((ln, i) => {
          const at = delay + 4 + i * staggerFrames;
          const lP = easeOutCubic(interpolate(frame, [at, at + 8], [0, 1], CLAMP));
          const bg =
            ln.kind === "add"
              ? "rgba(34, 197, 94, 0.16)"
              : ln.kind === "remove"
                ? "rgba(239, 68, 68, 0.16)"
                : "transparent";
          const marker = ln.kind === "add" ? "+" : ln.kind === "remove" ? "-" : " ";
          const col = ln.kind === "add" ? "#4ade80" : ln.kind === "remove" ? "#f87171" : "#e2e8f0";
          return (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 14,
                padding: "5px 20px",
                background: bg,
                fontSize: 20,
                lineHeight: 1.4,
                color: col,
                opacity: lP,
                transform: `translateX(${((1 - lP) * 14).toFixed(1)}px)`,
                whiteSpace: "pre",
              }}
            >
              <span style={{ color: "#475569", width: 28, textAlign: "right", userSelect: "none" }}>{i + 1}</span>
              <span style={{ width: 16, fontWeight: 900 }}>{marker}</span>
              <span>{ln.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 8. PollResultCard2D + computePollPercentages ────────────────────────────

export interface PollOption {
  label: string;
  votes: number;
  color?: string;
}

export interface ComputedPollOption extends PollOption {
  pct: number;
  isWinner: boolean;
}

/** Pure deterministic poll percentage + winner resolver. */
export function computePollPercentages(options: readonly PollOption[]): ComputedPollOption[] {
  const total = Math.max(1e-6, options.reduce((s, o) => s + Math.max(0, o.votes), 0));
  const maxVotes = Math.max(0, ...options.map((o) => Math.max(0, o.votes)));
  return options.map((o) => {
    const v = Math.max(0, o.votes);
    return {
      ...o,
      pct: (v / total) * 100,
      isWinner: maxVotes > 0 && Math.abs(v - maxVotes) < 1e-6,
    };
  });
}

export const PollResultCard2D: React.FC<{
  question: string;
  options: readonly PollOption[];
  totalVotesLabel?: string;
  theme?: CardThemeName;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ question, options, totalVotesLabel, theme = "darkDoc", accentColor, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const accent = accentColor ?? th.accent;
  const prog = easeOutQuint(interpolate(frame, [delay + 4, delay + 26], [0, 1], CLAMP));
  const resolved = computePollPercentages(options);

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "28px 32px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 54px rgba(0,0,0,0.36)",
        ...style,
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 900, color: th.text, marginBottom: 18, lineHeight: 1.2 }}>{question}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {resolved.map((opt, i) => {
          const barCol = opt.color ?? (opt.isWinner ? accent : "#64748b");
          return (
            <div
              key={`${opt.label}-${i}`}
              style={{
                position: "relative",
                overflow: "hidden",
                borderRadius: 16,
                padding: "16px 20px",
                background: "rgba(255,255,255,0.06)",
                border: `2px solid ${opt.isWinner ? barCol : "rgba(255,255,255,0.10)"}`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${(opt.pct * prog).toFixed(1)}%`,
                  background: `${barCol}33`,
                }}
              />
              <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 23, fontWeight: 800, color: th.text }}>
                  {opt.isWinner ? "✓ " : ""}
                  {opt.label}
                </span>
                <span style={{ fontSize: 24, fontWeight: 900, color: opt.isWinner ? barCol : th.muted, fontVariantNumeric: "tabular-nums" }}>
                  {Math.round(opt.pct * prog)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
      {totalVotesLabel ? <div style={{ fontSize: 17, fontWeight: 700, color: th.muted, marginTop: 14 }}>{totalVotesLabel}</div> : null}
    </div>
  );
};

// ─── 9. CountdownClock2D + formatCountdownParts ──────────────────────────────

export interface CountdownParts {
  remainingS: number;
  minutes: string;
  seconds: string;
  centis: string;
  urgent: boolean;
}

/** Pure deterministic countdown clock formatter. */
export function formatCountdownParts(startSeconds: number, elapsedSeconds: number, urgentThresholdS = 5): CountdownParts {
  const remainingS = Math.max(0, startSeconds - Math.max(0, elapsedSeconds));
  const wholeS = Math.floor(remainingS);
  const mins = Math.floor(wholeS / 60);
  const secs = wholeS % 60;
  const centis = Math.floor((remainingS - wholeS) * 100);
  return {
    remainingS,
    minutes: String(mins).padStart(2, "0"),
    seconds: String(secs).padStart(2, "0"),
    centis: String(centis).padStart(2, "0"),
    urgent: remainingS <= urgentThresholdS && remainingS > 0,
  };
}

export const CountdownClock2D: React.FC<{
  startSeconds: number;
  label?: string;
  showCentis?: boolean;
  urgentThresholdS?: number;
  accentColor?: string;
  startAtFrame?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  startSeconds,
  label,
  showCentis = false,
  urgentThresholdS = 5,
  accentColor = "#38bdf8",
  startAtFrame = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const elapsedS = Math.max(0, frame - startAtFrame) / Math.max(1, fps);
  const p = formatCountdownParts(startSeconds, elapsedS, urgentThresholdS);
  const col = p.urgent ? "#ef4444" : accentColor;
  const pulseScale = p.urgent ? 1 + 0.04 * Math.abs(Math.sin(elapsedS * Math.PI * 2)) : 1;

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "18px 30px",
        borderRadius: 24,
        background: "rgba(10, 14, 24, 0.94)",
        border: `2.5px solid ${col}`,
        boxShadow: `0 18px 44px rgba(0,0,0,0.5), 0 0 24px ${col}44`,
        fontFamily: MOTION_THEME.font,
        transform: `scale(${pulseScale.toFixed(4)})`,
        ...style,
      }}
    >
      {label ? <div style={{ fontSize: 17, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1.5 }}>{label}</div> : null}
      <div style={{ fontSize: 64, fontWeight: 900, color: "#ffffff", fontVariantNumeric: "tabular-nums", lineHeight: 1.05, marginTop: label ? 4 : 0 }}>
        {p.minutes}:{p.seconds}
        {showCentis ? <span style={{ fontSize: 38, color: col }}>.{p.centis}</span> : null}
      </div>
    </div>
  );
};

// ─── 10. ParallaxCardStack2D + computeCardStackTransforms ────────────────────

export interface CardStackTransform {
  index: number;
  translateX: number;
  translateY: number;
  scale: number;
  rotateDeg: number;
  opacity: number;
  zIndex: number;
}

/** Pure deterministic 3D wallet/carousel card-stack transform calculator. */
export function computeCardStackTransforms(count: number, activeProgress: number): CardStackTransform[] {
  const out: CardStackTransform[] = [];
  for (let i = 0; i < count; i++) {
    const rel = i - activeProgress; // 0 = front card, >0 = behind, <0 = swiped away
    if (rel < -1.1 || rel > 3.5) {
      out.push({ index: i, translateX: rel < 0 ? -520 : 0, translateY: 60, scale: 0.8, rotateDeg: rel < 0 ? -12 : 0, opacity: 0, zIndex: 0 });
      continue;
    }
    if (rel < 0) {
      // Swiping out to the left
      const u = clamp01(-rel);
      out.push({
        index: i,
        translateX: -u * 480,
        translateY: -u * 30,
        scale: 1 - u * 0.08,
        rotateDeg: -u * 14,
        opacity: 1 - u,
        zIndex: count + 10,
      });
    } else {
      // Stacked behind
      out.push({
        index: i,
        translateX: 0,
        translateY: rel * 24,
        scale: Math.max(0.75, 1 - rel * 0.065),
        rotateDeg: 0,
        opacity: Math.max(0, 1 - rel * 0.25),
        zIndex: Math.max(1, count - Math.round(rel)),
      });
    }
  }
  return out;
}

export const ParallaxCardStack2D: React.FC<{
  cards: readonly React.ReactNode[];
  framesPerCard?: number;
  transitionFrames?: number;
  width?: number | string;
  height?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ cards, framesPerCard = 45, transitionFrames = 14, width = "100%", height = 420, frame: frameIn, fps: fpsIn, style }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const step = Math.max(1, framesPerCard);
  const rawIdx = Math.floor(frame / step);
  const localF = frame - rawIdx * step;
  const maxIdx = Math.max(0, cards.length - 1);
  const transStart = Math.max(0, step - transitionFrames);
  const frac =
    rawIdx < maxIdx
      ? easeOutCubic(interpolate(localF, [transStart, step], [0, 1], CLAMP))
      : 0;
  const activeProgress = Math.min(maxIdx, rawIdx + frac);
  const transforms = computeCardStackTransforms(cards.length, activeProgress);

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {cards.map((card, i) => {
        const t = transforms[i];
        if (!t || t.opacity <= 0.01) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: t.zIndex,
              opacity: t.opacity,
              transform: `translate(${t.translateX.toFixed(1)}px, ${t.translateY.toFixed(1)}px) scale(${t.scale.toFixed(4)}) rotate(${t.rotateDeg.toFixed(2)}deg)`,
            }}
          >
            {card}
          </div>
        );
      })}
    </div>
  );
};
