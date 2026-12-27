// Broadcast-grade Motion Graphics Pro/Apex Suite:
// GlassCardFrame2D, LeaderboardCard2D, GaugeMeter2D, LowerThird2D, TickerTape2D,
// ChecklistCard2D, StepFlowCard2D, PhoneChatThread2D, ChapterBanner2D, BentoGrid2D.
// 100% deterministic, zero Math.random/Date.now, themed via CARD_THEMES.
import React from "react";
import { interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { CARD_THEMES, type CardThemeName } from "./charts.tsx";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);
const easeOutCubic = (u: number): number => 1 - Math.pow(1 - clamp01(u), 3);

// ─── 1. GlassCardFrame2D ─────────────────────────────────────────────────────

export type CardEnterStyle = "pop" | "slideUp" | "slideLeft" | "flipX" | "zoomBlur";

export interface GlassCardFrame2DProps {
  children: React.ReactNode;
  theme?: CardThemeName;
  accentColor?: string;
  enterStyle?: CardEnterStyle;
  delay?: number;
  exitAtFrame?: number;
  exitFrames?: number;
  sheen?: boolean;
  tilt3D?: boolean;
  padding?: string | number;
  borderRadius?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** After-Effects-style motion card wrapper with specular sheen sweep, 3D tilt, rim glow, and enter/exit choreography. */
export const GlassCardFrame2D: React.FC<GlassCardFrame2DProps> = ({
  children,
  theme = "darkDoc",
  accentColor,
  enterStyle = "pop",
  delay = 0,
  exitAtFrame,
  exitFrames = 10,
  sheen = true,
  tilt3D = true,
  padding = "28px 32px",
  borderRadius = 28,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const accent = accentColor ?? th.accent;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 155, mass: 0.72 } });
  const exitP =
    exitAtFrame !== undefined
      ? easeOutCubic(interpolate(frame, [exitAtFrame, exitAtFrame + Math.max(1, exitFrames)], [0, 1], CLAMP))
      : 0;
  const vis = clamp01(sp * 1.25) * (1 - exitP);

  let transform = "";
  let blurPx = 0;
  if (enterStyle === "pop") {
    transform = `translateY(${((1 - sp) * 28 + exitP * -20).toFixed(1)}px) scale(${(0.9 + 0.1 * sp - exitP * 0.06).toFixed(4)})`;
  } else if (enterStyle === "slideUp") {
    transform = `translateY(${((1 - sp) * 64 + exitP * -40).toFixed(1)}px)`;
  } else if (enterStyle === "slideLeft") {
    transform = `translateX(${((1 - sp) * 72 + exitP * -54).toFixed(1)}px)`;
  } else if (enterStyle === "flipX") {
    const rx = (1 - sp) * 58 + exitP * -45;
    transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) scale(${(0.94 + 0.06 * sp).toFixed(4)})`;
  } else {
    blurPx = (1 - clamp01(sp)) * 10 + exitP * 8;
    transform = `scale(${(1.12 - 0.12 * sp + exitP * 0.08).toFixed(4)})`;
  }

  if (tilt3D && enterStyle !== "flipX") {
    const idleTilt = Math.sin(((frame - delay) / Math.max(1, fps)) * 1.4) * 1.6;
    transform = `perspective(1000px) rotateY(${idleTilt.toFixed(2)}deg) ${transform}`;
  }

  const sheenCycle = ((frame - delay) % 75) / 75;
  const sheenX = interpolate(sheenCycle, [0.15, 0.55], [-140, 220], CLAMP);

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background: th.card,
        border: `2px solid ${th.border}`,
        borderTop: `3px solid ${accent}aa`,
        borderRadius,
        padding,
        fontFamily: MOTION_THEME.font,
        boxShadow: `0 24px 56px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.12)`,
        opacity: frame < delay ? 0 : vis,
        transform,
        filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        ...style,
      }}
    >
      {sheen && frame >= delay && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: `linear-gradient(115deg, transparent 36%, rgba(255,255,255,0.13) 48%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.13) 52%, transparent 64%)`,
            transform: `translateX(${sheenX.toFixed(1)}%)`,
          }}
        />
      )}
      <div style={{ position: "relative", zIndex: 1 }}>{children}</div>
    </div>
  );
};

// ─── 2. LeaderboardCard2D + computeLeaderboardRanks ──────────────────────────

export interface LeaderboardRow {
  label: string;
  value: number;
  displayValue?: string;
  deltaRank?: number; // +2 = moved up 2, -1 = dropped 1
  color?: string;
  badge?: string;
}

export interface ComputedLeaderboardRow extends LeaderboardRow {
  rank: number;
  ratio: number; // 0..1 relative to max value
}

/** Pure deterministic ranking helper (descending by value, tie-safe, normalized bar ratios). */
export function computeLeaderboardRanks(rows: readonly LeaderboardRow[], limit?: number): ComputedLeaderboardRow[] {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const sliced = limit !== undefined && limit > 0 ? sorted.slice(0, limit) : sorted;
  const maxVal = Math.max(1e-6, ...sliced.map((r) => Math.max(0, r.value)));
  let prevVal: number | null = null;
  let prevRank = 1;
  return sliced.map((row, idx) => {
    const rank = prevVal !== null && Math.abs(row.value - prevVal) < 1e-6 ? prevRank : idx + 1;
    prevVal = row.value;
    prevRank = rank;
    return {
      ...row,
      rank,
      ratio: clamp01(Math.max(0, row.value) / maxVal),
    };
  });
}

const MEDAL_COLORS = ["#facc15", "#cbd5e1", "#f59e0b"] as const;

export interface LeaderboardCard2DProps {
  heading?: string;
  subtitle?: string;
  rows: readonly LeaderboardRow[];
  limit?: number;
  activeIndex?: number;
  theme?: CardThemeName;
  accentColor?: string;
  delay?: number;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Animated Top-N leaderboard / bar-race card with medals, proportional bars, and rank delta badges. */
export const LeaderboardCard2D: React.FC<LeaderboardCard2DProps> = ({
  heading,
  subtitle,
  rows,
  limit,
  activeIndex,
  theme = "darkDoc",
  accentColor,
  delay = 0,
  staggerFrames = 5,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const accent = accentColor ?? th.accent;
  const ranked = computeLeaderboardRanks(rows, limit);

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "28px 32px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 56px rgba(0,0,0,0.36)",
        ...style,
      }}
    >
      {(heading || subtitle) && (
        <div style={{ marginBottom: 20 }}>
          {heading ? <div style={{ fontSize: 30, fontWeight: 900, color: th.text, lineHeight: 1.1 }}>{heading}</div> : null}
          {subtitle ? <div style={{ fontSize: 18, fontWeight: 600, color: th.muted, marginTop: 4 }}>{subtitle}</div> : null}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {ranked.map((row, i) => {
          const at = delay + i * staggerFrames;
          const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 17, stiffness: 165, mass: 0.72 } });
          const barP = easeOutQuint(interpolate(frame, [at + 2, at + 20], [0, 1], CLAMP));
          const isFocus = activeIndex === i;
          const medal = row.rank <= 3 ? MEDAL_COLORS[row.rank - 1] : th.muted;
          const rowCol = row.color ?? (row.rank === 1 ? "#facc15" : accent);
          return (
            <div
              key={`${row.label}-${i}`}
              style={{
                padding: "12px 16px",
                borderRadius: 18,
                background: isFocus ? `${rowCol}1f` : "rgba(255,255,255,0.04)",
                border: `1.5px solid ${isFocus ? rowCol : "rgba(255,255,255,0.08)"}`,
                opacity: frame < at ? 0 : clamp01(sp * 1.3),
                transform: `translateX(${((1 - sp) * 32).toFixed(1)}px)`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: row.rank <= 3 ? `${medal}28` : "rgba(255,255,255,0.08)",
                      border: `1.5px solid ${medal}`,
                      color: medal,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    {row.rank}
                  </span>
                  <span style={{ fontSize: 22, fontWeight: 800, color: th.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {row.label}
                  </span>
                  {row.badge ? (
                    <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: `${rowCol}26`, color: rowCol }}>
                      {row.badge}
                    </span>
                  ) : null}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                  {row.deltaRank !== undefined && row.deltaRank !== 0 && (
                    <span style={{ fontSize: 15, fontWeight: 800, color: row.deltaRank > 0 ? "#22c55e" : "#ef4444" }}>
                      {row.deltaRank > 0 ? `▲ +${row.deltaRank}` : `▼ ${row.deltaRank}`}
                    </span>
                  )}
                  <span style={{ fontSize: 24, fontWeight: 900, color: rowCol, fontVariantNumeric: "tabular-nums" }}>
                    {row.displayValue ?? row.value.toLocaleString("en-US")}
                  </span>
                </div>
              </div>
              <div style={{ marginTop: 10, height: 10, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${(row.ratio * 100 * barP).toFixed(1)}%`,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${rowCol}, ${rowCol}cc)`,
                    boxShadow: `0 0 12px ${rowCol}66`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 3. GaugeMeter2D + computeGaugeAngle ─────────────────────────────────────

export interface GaugeZone {
  upTo: number; // fraction 0..1
  color: string;
  label?: string;
}

export interface ComputedGaugeState {
  fraction: number; // 0..1
  angleDeg: number; // -90..+90
  color: string;
  zoneLabel?: string;
}

const DEFAULT_GAUGE_ZONES: readonly GaugeZone[] = [
  { upTo: 0.35, color: "#ef4444", label: "LOW" },
  { upTo: 0.7, color: "#f59e0b", label: "MID" },
  { upTo: 1.0, color: "#22c55e", label: "HIGH" },
];

/** Pure deterministic gauge needle angle (-90..+90 deg) and active zone resolver. */
export function computeGaugeAngle(
  value: number,
  min = 0,
  max = 100,
  zones: readonly GaugeZone[] = DEFAULT_GAUGE_ZONES,
): ComputedGaugeState {
  const span = Math.max(1e-6, max - min);
  const fraction = clamp01((value - min) / span);
  const angleDeg = -90 + fraction * 180;
  const active = zones.find((z) => fraction <= z.upTo + 1e-9) ?? zones[zones.length - 1] ?? DEFAULT_GAUGE_ZONES[2];
  return {
    fraction,
    angleDeg: angleDeg === 0 ? 0 : angleDeg,
    color: active.color,
    zoneLabel: active.label,
  };
}

export interface GaugeMeter2DProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  zones?: readonly GaugeZone[];
  size?: number;
  theme?: CardThemeName;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Semi-circle speedometer / score / risk dial with color-zoned arc and spring-animated needle. */
export const GaugeMeter2D: React.FC<GaugeMeter2DProps> = ({
  label,
  value,
  min = 0,
  max = 100,
  unit = "",
  zones = DEFAULT_GAUGE_ZONES,
  size = 360,
  theme = "darkDoc",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 110, mass: 0.85 } });
  const animatedVal = interpolate(sp, [0, 1], [min, value], CLAMP);
  const state = computeGaugeAngle(animatedVal, min, max, zones);

  const cx = size / 2;
  const cy = size * 0.56;
  const r = size * 0.39;
  const strokeW = Math.max(18, Math.round(size * 0.08));
  const halfCirc = Math.PI * r;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "24px 28px 26px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 52px rgba(0,0,0,0.34)",
        ...style,
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 800, color: th.muted, textTransform: "uppercase", letterSpacing: 1.2 }}>{label}</div>
      <div style={{ position: "relative", width: size, height: Math.round(size * 0.62) }}>
        <svg width={size} height={Math.round(size * 0.62)}>
          {/* Track */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth={strokeW}
            strokeLinecap="round"
          />
          {/* Active arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke={state.color}
            strokeWidth={strokeW}
            strokeLinecap="round"
            strokeDasharray={`${(halfCirc * state.fraction).toFixed(2)} ${halfCirc.toFixed(2)}`}
          />
          {/* Needle */}
          <g transform={`translate(${cx}, ${cy}) rotate(${state.angleDeg.toFixed(2)})`}>
            <line x1={0} y1={10} x2={0} y2={-(r - strokeW * 0.65)} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
            <circle cx={0} cy={0} r={12} fill={state.color} stroke="#ffffff" strokeWidth={4} />
          </g>
        </svg>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: -8 }}>
        <span style={{ fontSize: 58, fontWeight: 900, color: th.text, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {Math.round(animatedVal)}
          {unit}
        </span>
        {state.zoneLabel ? (
          <span
            style={{
              padding: "4px 12px",
              borderRadius: 999,
              background: `${state.color}26`,
              border: `1.5px solid ${state.color}`,
              color: state.color,
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: 1,
            }}
          >
            {state.zoneLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
};

// ─── 4. LowerThird2D ─────────────────────────────────────────────────────────

export type LowerThirdStyle = "broadcast" | "minimal" | "editorial" | "neon" | "pill";

export interface LowerThird2DProps {
  name: string;
  role?: string;
  variant?: LowerThirdStyle;
  accentColor?: string;
  liveBadge?: boolean;
  delay?: number;
  exitAtFrame?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** 5-style broadcast lower-third nameplate with accent slash reveal and optional pulsing LIVE dot. */
export const LowerThird2D: React.FC<LowerThird2DProps> = ({
  name,
  role,
  variant = "broadcast",
  accentColor = "#ef4444",
  liveBadge = false,
  delay = 0,
  exitAtFrame,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 165, mass: 0.7 } });
  const exitP = exitAtFrame !== undefined ? easeOutCubic(interpolate(frame, [exitAtFrame, exitAtFrame + 10], [0, 1], CLAMP)) : 0;
  const vis = clamp01(sp * 1.25) * (1 - exitP);
  const pulse = 0.55 + 0.45 * Math.sin((frame / Math.max(1, fps)) * Math.PI * 3);

  const bg =
    variant === "editorial"
      ? "rgba(248, 246, 240, 0.96)"
      : variant === "minimal"
        ? "rgba(10, 14, 22, 0.76)"
        : "rgba(12, 16, 26, 0.92)";
  const textColor = variant === "editorial" ? "#111827" : "#ffffff";
  const mutedColor = variant === "editorial" ? "#4b5563" : "#cbd5e1";

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 16,
        padding: variant === "pill" ? "14px 26px" : "16px 26px 16px 20px",
        borderRadius: variant === "pill" ? 999 : variant === "broadcast" ? 12 : 18,
        background: bg,
        border: variant === "neon" ? `2px solid ${accentColor}` : "1.5px solid rgba(255,255,255,0.14)",
        boxShadow: variant === "neon" ? `0 12px 36px ${accentColor}44` : "0 16px 38px rgba(0,0,0,0.45)",
        fontFamily: MOTION_THEME.font,
        opacity: frame < delay ? 0 : vis,
        transform: `translateX(${((1 - sp) * -64 + exitP * -48).toFixed(1)}px)`,
        ...style,
      }}
    >
      {variant !== "pill" && (
        <div
          style={{
            width: variant === "broadcast" ? 8 : 5,
            height: role ? 54 : 34,
            borderRadius: 6,
            background: accentColor,
            transform: variant === "broadcast" ? "skewX(-12deg)" : undefined,
            boxShadow: `0 0 14px ${accentColor}88`,
          }}
        />
      )}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {liveBadge && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "2px 9px",
                borderRadius: 6,
                background: "#ef4444",
                color: "#ffffff",
                fontSize: 13,
                fontWeight: 900,
                letterSpacing: 1,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: 999, background: "#ffffff", opacity: pulse }} />
              LIVE
            </span>
          )}
          <span style={{ fontSize: 28, fontWeight: 900, color: textColor, lineHeight: 1.1 }}>{name}</span>
        </div>
        {role ? <div style={{ fontSize: 19, fontWeight: 700, color: mutedColor, marginTop: 3 }}>{role}</div> : null}
      </div>
    </div>
  );
};

// ─── 5. TickerTape2D ─────────────────────────────────────────────────────────

export interface TickerItem {
  label: string;
  value?: string;
  delta?: string;
  positive?: boolean;
}

export interface TickerTape2DProps {
  items: readonly TickerItem[];
  speedPxPerSec?: number;
  badge?: string;
  accentColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Deterministic seamless horizontal news / stock / crypto ticker strip driven purely by frame/fps. */
export const TickerTape2D: React.FC<TickerTape2DProps> = ({
  items,
  speedPxPerSec = 140,
  badge = "BREAKING",
  accentColor = "#ef4444",
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const estItemW = 320;
  const loopW = Math.max(estItemW, items.length * estItemW);
  const shift = ((frame / Math.max(1, fps)) * speedPxPerSec) % loopW;

  const renderTrack = (keyPrefix: string) =>
    items.map((it, i) => (
      <div
        key={`${keyPrefix}-${i}`}
        style={{ display: "inline-flex", alignItems: "center", gap: 10, paddingRight: 40, whiteSpace: "nowrap" }}
      >
        <span style={{ width: 8, height: 8, borderRadius: 999, background: accentColor }} />
        <span style={{ fontSize: 22, fontWeight: 800, color: "#ffffff" }}>{it.label}</span>
        {it.value ? <span style={{ fontSize: 22, fontWeight: 900, color: "#ffd23f", fontVariantNumeric: "tabular-nums" }}>{it.value}</span> : null}
        {it.delta ? (
          <span style={{ fontSize: 18, fontWeight: 800, color: it.positive === false ? "#ef4444" : "#22c55e" }}>{it.delta}</span>
        ) : null}
      </div>
    ));

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        height: 58,
        background: "rgba(10, 14, 24, 0.94)",
        borderTop: `2px solid ${accentColor}`,
        borderBottom: "2px solid rgba(255,255,255,0.12)",
        fontFamily: MOTION_THEME.font,
        ...style,
      }}
    >
      {badge ? (
        <div
          style={{
            height: "100%",
            padding: "0 20px",
            background: accentColor,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: 1.4,
            flexShrink: 0,
            zIndex: 2,
          }}
        >
          {badge}
        </div>
      ) : null}
      <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        <div style={{ display: "inline-flex", transform: `translateX(${(-shift).toFixed(1)}px)` }}>
          {renderTrack("a")}
          {renderTrack("b")}
        </div>
      </div>
    </div>
  );
};

// ─── 6. ChecklistCard2D ──────────────────────────────────────────────────────

export interface ChecklistItem {
  text: string;
  status: "checked" | "failed" | "pending";
  appearAtFrame?: number;
}

export interface ChecklistCard2DProps {
  heading?: string;
  items: readonly ChecklistItem[];
  theme?: CardThemeName;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Myth-busting / checklist card with animated SVG checkmark & X draw-on synced to beats. */
export const ChecklistCard2D: React.FC<ChecklistCard2DProps> = ({
  heading,
  items,
  theme = "darkDoc",
  staggerFrames = 8,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "28px 32px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 54px rgba(0,0,0,0.34)",
        ...style,
      }}
    >
      {heading ? <div style={{ fontSize: 30, fontWeight: 900, color: th.text, marginBottom: 20 }}>{heading}</div> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((it, i) => {
          const at = it.appearAtFrame ?? i * staggerFrames;
          const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 16, stiffness: 170, mass: 0.7 } });
          const draw = easeOutQuint(interpolate(frame, [at + 3, at + 15], [0, 1], CLAMP));
          const col = it.status === "checked" ? "#22c55e" : it.status === "failed" ? "#ef4444" : "#94a3b8";
          return (
            <div
              key={`${it.text}-${i}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                opacity: frame < at ? 0 : clamp01(sp * 1.25),
                transform: `translateY(${((1 - sp) * 20).toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: `${col}22`,
                  border: `2px solid ${col}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width={22} height={22} viewBox="0 0 24 24">
                  {it.status === "checked" ? (
                    <path
                      d="M4 12.5 L9.5 18 L20 6.5"
                      fill="none"
                      stroke={col}
                      strokeWidth={3.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={30}
                      strokeDashoffset={(1 - draw) * 30}
                    />
                  ) : it.status === "failed" ? (
                    <path
                      d="M6 6 L18 18 M18 6 L6 18"
                      fill="none"
                      stroke={col}
                      strokeWidth={3.4}
                      strokeLinecap="round"
                      strokeDasharray={36}
                      strokeDashoffset={(1 - draw) * 36}
                    />
                  ) : (
                    <circle cx={12} cy={12} r={4} fill={col} />
                  )}
                </svg>
              </div>
              <span
                style={{
                  fontSize: 25,
                  fontWeight: 700,
                  color: it.status === "failed" ? th.muted : th.text,
                  textDecoration: it.status === "failed" ? "line-through" : undefined,
                  lineHeight: 1.25,
                }}
              >
                {it.text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 7. StepFlowCard2D ───────────────────────────────────────────────────────

export interface StepFlowItem {
  title: string;
  subtitle?: string;
}

export interface StepFlowCard2DProps {
  heading?: string;
  steps: readonly StepFlowItem[];
  activeStep?: number;
  orientation?: "vertical" | "horizontal";
  theme?: CardThemeName;
  accentColor?: string;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Process / funnel flow diagram (Step 1 -> Step 2 -> Step 3) with animated connectors and active focus. */
export const StepFlowCard2D: React.FC<StepFlowCard2DProps> = ({
  heading,
  steps,
  activeStep,
  orientation = "vertical",
  theme = "darkDoc",
  accentColor,
  staggerFrames = 8,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const accent = accentColor ?? th.accent;
  const horiz = orientation === "horizontal";

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "28px 30px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 52px rgba(0,0,0,0.34)",
        ...style,
      }}
    >
      {heading ? <div style={{ fontSize: 28, fontWeight: 900, color: th.text, marginBottom: 20 }}>{heading}</div> : null}
      <div style={{ display: "flex", flexDirection: horiz ? "row" : "column", alignItems: "center", gap: 10 }}>
        {steps.map((s, i) => {
          const at = i * staggerFrames;
          const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 16, stiffness: 165, mass: 0.72 } });
          const isAct = activeStep === i;
          return (
            <React.Fragment key={`${s.title}-${i}`}>
              <div
                style={{
                  width: horiz ? undefined : "100%",
                  flex: horiz ? 1 : undefined,
                  padding: "16px 20px",
                  borderRadius: 20,
                  background: isAct ? `${accent}24` : "rgba(255,255,255,0.05)",
                  border: `2px solid ${isAct ? accent : "rgba(255,255,255,0.12)"}`,
                  boxShadow: isAct ? `0 0 22px ${accent}33` : undefined,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  opacity: frame < at ? 0 : clamp01(sp * 1.25),
                  transform: `scale(${(0.92 + 0.08 * sp).toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 999,
                    background: isAct ? accent : "rgba(255,255,255,0.12)",
                    color: isAct ? "#0b0f18" : th.text,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 20,
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </div>
                <div>
                  <div style={{ fontSize: 23, fontWeight: 800, color: th.text, lineHeight: 1.15 }}>{s.title}</div>
                  {s.subtitle ? <div style={{ fontSize: 17, color: th.muted, marginTop: 3 }}>{s.subtitle}</div> : null}
                </div>
              </div>
              {i < steps.length - 1 && (
                <div style={{ color: accent, fontSize: 24, fontWeight: 900, opacity: clamp01(sp) }}>{horiz ? "→" : "↓"}</div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// ─── 8. PhoneChatThread2D ────────────────────────────────────────────────────

export interface ChatBubbleMessage {
  sender: "left" | "right";
  text: string;
  appearAtFrame: number;
  time?: string;
}

export interface PhoneChatThread2DProps {
  contactName: string;
  statusText?: string;
  messages: readonly ChatBubbleMessage[];
  accentColor?: string;
  typingLeadFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Realistic animated DM / iMessage / WhatsApp thread with deterministic typing indicator before incoming bubbles. */
export const PhoneChatThread2D: React.FC<PhoneChatThread2DProps> = ({
  contactName,
  statusText = "online",
  messages,
  accentColor = "#2563eb",
  typingLeadFrames = 14,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const nextIncoming = messages.find(
    (m) => m.sender === "left" && frame >= m.appearAtFrame - typingLeadFrames && frame < m.appearAtFrame,
  );

  return (
    <div
      style={{
        background: "rgba(15, 20, 32, 0.95)",
        border: "2px solid rgba(255,255,255,0.14)",
        borderRadius: 34,
        overflow: "hidden",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 28px 64px rgba(0,0,0,0.55)",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "18px 24px",
          background: "rgba(255,255,255,0.05)",
          borderBottom: "1px solid rgba(255,255,255,0.10)",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            background: accentColor,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 20,
          }}
        >
          {contactName.trim()[0]?.toUpperCase() ?? "C"}
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#ffffff" }}>{contactName}</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#22c55e" }}>{nextIncoming ? "typing..." : statusText}</div>
        </div>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 14 }}>
        {messages.map((m, i) => {
          if (frame < m.appearAtFrame) return null;
          const sp = spring({ frame: Math.max(0, frame - m.appearAtFrame), fps, config: { damping: 15, stiffness: 185, mass: 0.65 } });
          const isRight = m.sender === "right";
          return (
            <div
              key={`${m.appearAtFrame}-${i}`}
              style={{
                alignSelf: isRight ? "flex-end" : "flex-start",
                maxWidth: "82%",
                padding: "14px 18px",
                borderRadius: isRight ? "22px 22px 6px 22px" : "22px 22px 22px 6px",
                background: isRight ? accentColor : "rgba(255,255,255,0.11)",
                color: "#ffffff",
                fontSize: 23,
                fontWeight: 600,
                lineHeight: 1.3,
                opacity: clamp01(sp * 1.3),
                transform: `translateY(${((1 - sp) * 20).toFixed(1)}px) scale(${(0.9 + 0.1 * sp).toFixed(4)})`,
              }}
            >
              <div>{m.text}</div>
              {m.time ? (
                <div style={{ fontSize: 13, opacity: 0.72, textAlign: "right", marginTop: 4 }}>{m.time}</div>
              ) : null}
            </div>
          );
        })}

        {nextIncoming && (
          <div
            style={{
              alignSelf: "flex-start",
              padding: "12px 18px",
              borderRadius: "20px 20px 20px 6px",
              background: "rgba(255,255,255,0.11)",
              display: "inline-flex",
              gap: 6,
            }}
          >
            {[0, 1, 2].map((dot) => {
              const bounce = Math.sin((frame / 3) - dot * 0.9) * 4;
              return (
                <span
                  key={dot}
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 999,
                    background: "#cbd5e1",
                    transform: `translateY(${bounce.toFixed(1)}px)`,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── 9. ChapterBanner2D ──────────────────────────────────────────────────────

export interface ChapterBanner2DProps {
  kicker: string; // e.g. "PART 02"
  title: string;
  subtitle?: string;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Cinematic full-width chapter / act divider with sweeping accent rule. */
export const ChapterBanner2D: React.FC<ChapterBanner2DProps> = ({
  kicker,
  title,
  subtitle,
  accentColor = "#ffd23f",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 150, mass: 0.75 } });
  const ruleP = easeOutQuint(interpolate(frame, [delay + 2, delay + 18], [0, 1], CLAMP));

  return (
    <div
      style={{
        textAlign: "center",
        fontFamily: MOTION_THEME.font,
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        transform: `translateY(${((1 - sp) * 28).toFixed(1)}px)`,
        ...style,
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 900, color: accentColor, letterSpacing: 4, textTransform: "uppercase" }}>{kicker}</div>
      <div
        style={{
          margin: "14px auto",
          height: 4,
          width: `${(ruleP * 220).toFixed(1)}px`,
          borderRadius: 4,
          background: accentColor,
          boxShadow: `0 0 18px ${accentColor}`,
        }}
      />
      <div style={{ fontSize: 64, fontWeight: 900, color: "#ffffff", lineHeight: 1.08, letterSpacing: -1, textShadow: "0 12px 32px rgba(0,0,0,0.6)" }}>
        {title}
      </div>
      {subtitle ? <div style={{ fontSize: 26, fontWeight: 600, color: "#cbd5e1", marginTop: 10 }}>{subtitle}</div> : null}
    </div>
  );
};

// ─── 10. BentoGrid2D + computeBentoCells ─────────────────────────────────────

export type BentoLayoutKind = "2x2" | "heroTop" | "heroLeft" | "tripleStack";

export interface BentoCellRect {
  left: number;   // 0..1
  top: number;    // 0..1
  width: number;  // 0..1
  height: number; // 0..1
}

/** Pure deterministic normalized [0..1] grid cell calculator for Apple/Linear-style Bento layouts. */
export function computeBentoCells(layout: BentoLayoutKind, gap = 0.025): BentoCellRect[] {
  const g = Math.max(0, Math.min(0.08, gap));
  const half = (1 - g) / 2;
  if (layout === "2x2") {
    return [
      { left: 0, top: 0, width: half, height: half },
      { left: half + g, top: 0, width: half, height: half },
      { left: 0, top: half + g, width: half, height: half },
      { left: half + g, top: half + g, width: half, height: half },
    ];
  }
  if (layout === "heroTop") {
    const topH = 0.56;
    const botH = 1 - topH - g;
    return [
      { left: 0, top: 0, width: 1, height: topH },
      { left: 0, top: topH + g, width: half, height: botH },
      { left: half + g, top: topH + g, width: half, height: botH },
    ];
  }
  if (layout === "heroLeft") {
    const leftW = 0.56;
    const rightW = 1 - leftW - g;
    return [
      { left: 0, top: 0, width: leftW, height: 1 },
      { left: leftW + g, top: 0, width: rightW, height: half },
      { left: leftW + g, top: half + g, width: rightW, height: half },
    ];
  }
  // tripleStack
  const h = (1 - 2 * g) / 3;
  return [
    { left: 0, top: 0, width: 1, height: h },
    { left: 0, top: h + g, width: 1, height: h },
    { left: 0, top: 2 * (h + g), width: 1, height: h },
  ];
}

export interface BentoGrid2DProps {
  layout?: BentoLayoutKind;
  cells: readonly React.ReactNode[];
  activeIndex?: number;
  gap?: number;
  theme?: CardThemeName;
  accentColor?: string;
  staggerFrames?: number;
  delay?: number;
  width?: number | string;
  height?: number | string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Asymmetric Bento dashboard grid with staggered spring pop-ins and optional activeIndex focus highlight. */
export const BentoGrid2D: React.FC<BentoGrid2DProps> = ({
  layout = "heroTop",
  cells,
  activeIndex,
  gap = 0.025,
  theme = "darkDoc",
  accentColor,
  staggerFrames = 5,
  delay = 0,
  width = "100%",
  height = 760,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const accent = accentColor ?? th.accent;
  const rects = computeBentoCells(layout, gap);

  return (
    <div style={{ position: "relative", width, height, fontFamily: MOTION_THEME.font, ...style }}>
      {rects.map((r, i) => {
        const content = cells[i];
        if (content === undefined) return null;
        const at = delay + i * staggerFrames;
        const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 16, stiffness: 165, mass: 0.72 } });
        const hasFocus = activeIndex !== undefined;
        const isFocus = activeIndex === i;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${(r.left * 100).toFixed(2)}%`,
              top: `${(r.top * 100).toFixed(2)}%`,
              width: `${(r.width * 100).toFixed(2)}%`,
              height: `${(r.height * 100).toFixed(2)}%`,
              borderRadius: 24,
              background: th.card,
              border: `2px solid ${isFocus ? accent : th.border}`,
              boxShadow: isFocus ? `0 20px 44px ${accent}33` : "0 16px 36px rgba(0,0,0,0.32)",
              padding: 22,
              overflow: "hidden",
              boxSizing: "border-box",
              opacity: frame < at ? 0 : clamp01(sp * 1.25) * (hasFocus && !isFocus ? 0.55 : 1),
              transform: `scale(${(0.92 + 0.08 * sp + (isFocus ? 0.02 : 0)).toFixed(4)})`,
            }}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
};
