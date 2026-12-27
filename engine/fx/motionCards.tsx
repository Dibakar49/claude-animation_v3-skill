// Broadcast-grade Motion Graphics & Viral Explainer Cards:
// StatRevealCard2D, CompareCard2D, TimelineCard2D, NewsHeadlineCard2D, QuoteCard2D,
// SocialNotificationCard2D, MetricSplitBanner2D, DonutChart2D, CalloutPointer2D.
// 100% deterministic, themed via CARD_THEMES.
import React from "react";
import { interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { CARD_THEMES, type CardThemeName } from "./charts.tsx";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);

export interface StatRevealCard2DProps {
  label: string;
  target: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta?: string;
  deltaPositive?: boolean;
  progressPct?: number; // optional 0..100 fill bar
  theme?: CardThemeName;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** High-impact animated stat card with counter, delta pill, glowing rail, and optional progress fill. */
export const StatRevealCard2D: React.FC<StatRevealCard2DProps> = ({
  label,
  target,
  prefix = "",
  suffix = "",
  decimals = 0,
  delta,
  deltaPositive = true,
  progressPct,
  theme = "darkDoc",
  accentColor,
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const accent = accentColor ?? th.accent;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 17, stiffness: 150, mass: 0.75 } });
  const countP = spring({ frame: Math.max(0, frame - delay - 2), fps, config: { damping: 26, stiffness: 70, mass: 1 } });
  const val = interpolate(countP, [0, 1], [0, target], CLAMP);

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "30px 34px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 56px rgba(0,0,0,0.34)",
        transform: `translateY(${((1 - sp) * 36).toFixed(1)}px) scale(${(0.92 + 0.08 * sp).toFixed(4)})`,
        opacity: clamp01(sp * 1.25),
        ...style,
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 7, background: accent, boxShadow: `0 0 18px ${accent}99` }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
        <span style={{ fontSize: 23, fontWeight: 700, color: th.muted, textTransform: "uppercase", letterSpacing: 1.1 }}>{label}</span>
        {delta ? (
          <span
            style={{
              padding: "6px 14px",
              borderRadius: 999,
              fontSize: 20,
              fontWeight: 800,
              color: deltaPositive ? "#22c55e" : "#ef4444",
              background: deltaPositive ? "rgba(34,197,94,0.16)" : "rgba(239,68,68,0.16)",
              border: `1px solid ${deltaPositive ? "rgba(34,197,94,0.35)" : "rgba(239,68,68,0.35)"}`,
            }}
          >
            {delta}
          </span>
        ) : null}
      </div>
      <div
        style={{
          fontSize: 74,
          fontWeight: 900,
          color: th.text,
          marginTop: 10,
          lineHeight: 1.02,
          fontVariantNumeric: "tabular-nums",
          letterSpacing: -1.5,
        }}
      >
        {prefix}
        {val.toFixed(decimals)}
        {suffix}
      </div>
      {progressPct !== undefined ? (
        <div style={{ marginTop: 18, height: 10, borderRadius: 999, background: "rgba(255,255,255,0.10)", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${(clamp01(progressPct / 100) * 100 * clamp01(countP)).toFixed(1)}%`,
              borderRadius: 999,
              background: `linear-gradient(90deg, ${accent}, #ffffffcc)`,
              boxShadow: `0 0 12px ${accent}88`,
            }}
          />
        </div>
      ) : null}
    </div>
  );
};

export interface CompareSide {
  title: string;
  value: number;
  displayValue?: string;
  subtitle?: string;
  color?: string;
}

export function computeCompareWinner(left: CompareSide, right: CompareSide): "left" | "right" | "tie" {
  if (Math.abs(left.value - right.value) < 1e-6) return "tie";
  return left.value > right.value ? "left" : "right";
}

export interface CompareCard2DProps {
  left: CompareSide;
  right: CompareSide;
  heading?: string;
  theme?: CardThemeName;
  winner?: "left" | "right" | "tie" | "auto";
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** High-contrast VS battle comparison card with animated proportional bars and winner highlight. */
export const CompareCard2D: React.FC<CompareCard2DProps> = ({
  left,
  right,
  heading,
  theme = "darkDoc",
  winner: winnerIn = "auto",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 150, mass: 0.75 } });
  const barP = easeOutQuint(interpolate(frame, [delay + 4, delay + 22], [0, 1], CLAMP));
  const resolvedWinner = winnerIn === "auto" ? computeCompareWinner(left, right) : winnerIn;
  const maxVal = Math.max(1e-6, left.value, right.value);
  const leftCol = left.color ?? "#38bdf8";
  const rightCol = right.color ?? "#f59e0b";

  const renderSide = (side: CompareSide, col: string, isWin: boolean) => (
    <div
      style={{
        flex: 1,
        background: th.card,
        borderRadius: 24,
        padding: "26px 24px",
        border: `2.5px solid ${isWin ? col : th.border}`,
        boxShadow: isWin ? `0 16px 40px ${col}33` : "0 14px 30px rgba(0,0,0,0.22)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {isWin ? (
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            padding: "4px 10px",
            borderRadius: 999,
            background: col,
            color: "#0b0f18",
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: 0.8,
          }}
        >
          WINNER
        </div>
      ) : null}
      <div style={{ fontSize: 22, fontWeight: 700, color: th.muted }}>{side.title}</div>
      <div style={{ fontSize: 52, fontWeight: 900, color: col, marginTop: 8, fontVariantNumeric: "tabular-nums" }}>
        {side.displayValue ?? String(side.value)}
      </div>
      {side.subtitle ? <div style={{ fontSize: 18, color: th.muted, marginTop: 4 }}>{side.subtitle}</div> : null}
      <div style={{ marginTop: 16, height: 12, borderRadius: 999, background: "rgba(255,255,255,0.10)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${((side.value / maxVal) * 100 * barP).toFixed(1)}%`, background: col, borderRadius: 999 }} />
      </div>
    </div>
  );

  return (
    <div
      style={{
        fontFamily: MOTION_THEME.font,
        transform: `translateY(${((1 - sp) * 32).toFixed(1)}px) scale(${(0.94 + 0.06 * sp).toFixed(4)})`,
        opacity: clamp01(sp * 1.25),
        ...style,
      }}
    >
      {heading ? <div style={{ fontSize: 30, fontWeight: 800, color: th.text, marginBottom: 16, textAlign: "center" }}>{heading}</div> : null}
      <div style={{ position: "relative", display: "flex", gap: 22, alignItems: "stretch" }}>
        {renderSide(left, leftCol, resolvedWinner === "left")}
        {renderSide(right, rightCol, resolvedWinner === "right")}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: `translate(-50%, -50%) scale(${(0.7 + 0.3 * sp).toFixed(3)})`,
            width: 58,
            height: 58,
            borderRadius: 999,
            background: "#0d111a",
            border: `3px solid ${th.accent}`,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 22,
            letterSpacing: 1,
            boxShadow: `0 10px 26px rgba(0,0,0,0.6), 0 0 18px ${th.accent}66`,
          }}
        >
          VS
        </div>
      </div>
    </div>
  );
};

export interface TimelineMilestone {
  date: string;
  title: string;
  detail?: string;
  appearAtFrame?: number;
}

export interface TimelineCard2DProps {
  heading?: string;
  items: readonly TimelineMilestone[];
  activeIndex?: number;
  theme?: CardThemeName;
  accentColor?: string;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Vertical scrolling milestone timeline card where nodes & rail light up beat-by-beat. */
export const TimelineCard2D: React.FC<TimelineCard2DProps> = ({
  heading,
  items,
  activeIndex,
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
  const railProg = easeOutQuint(interpolate(frame, [0, Math.max(12, items.length * staggerFrames)], [0, 1], CLAMP));

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "30px 34px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 52px rgba(0,0,0,0.34)",
        ...style,
      }}
    >
      {heading ? <div style={{ fontSize: 30, fontWeight: 800, color: th.text, marginBottom: 22 }}>{heading}</div> : null}
      <div style={{ position: "relative", paddingLeft: 42, display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ position: "absolute", left: 13, top: 10, bottom: 10, width: 4, borderRadius: 4, background: "rgba(255,255,255,0.12)" }} />
        <div
          style={{
            position: "absolute",
            left: 13,
            top: 10,
            height: `calc((100% - 20px) * ${railProg.toFixed(3)})`,
            width: 4,
            borderRadius: 4,
            background: accent,
            boxShadow: `0 0 14px ${accent}`,
          }}
        />
        {items.map((it, i) => {
          const at = it.appearAtFrame ?? i * staggerFrames;
          const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 17, stiffness: 165, mass: 0.7 } });
          const isActive = activeIndex === i;
          return (
            <div
              key={`${it.date}-${i}`}
              style={{
                position: "relative",
                opacity: clamp01(sp * 1.25),
                transform: `translateX(${((1 - sp) * 26).toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: -38,
                  top: 6,
                  width: 20,
                  height: 20,
                  borderRadius: 999,
                  background: isActive ? accent : th.card,
                  border: `4px solid ${accent}`,
                  boxShadow: isActive ? `0 0 18px ${accent}` : undefined,
                }}
              />
              <div style={{ fontSize: 18, fontWeight: 800, color: accent, letterSpacing: 1 }}>{it.date}</div>
              <div style={{ fontSize: 27, fontWeight: 800, color: th.text, lineHeight: 1.15, marginTop: 2 }}>{it.title}</div>
              {it.detail ? <div style={{ fontSize: 19, color: th.muted, marginTop: 4 }}>{it.detail}</div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface NewsHeadlineCard2DProps {
  source: string;
  date?: string;
  headline: string;
  highlightPhrase?: string;
  highlightColor?: string;
  theme?: CardThemeName;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Editorial newspaper / breaking-news card with animated highlighter sweep across a key phrase. */
export const NewsHeadlineCard2D: React.FC<NewsHeadlineCard2DProps> = ({
  source,
  date,
  headline,
  highlightPhrase,
  highlightColor = "rgba(255, 210, 63, 0.42)",
  theme = "paper",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.paper;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 145, mass: 0.75 } });
  const sweep = easeOutQuint(interpolate(frame, [delay + 8, delay + 24], [0, 1], CLAMP));

  let content: React.ReactNode = headline;
  if (highlightPhrase && headline.includes(highlightPhrase)) {
    const idx = headline.indexOf(highlightPhrase);
    const before = headline.slice(0, idx);
    const after = headline.slice(idx + highlightPhrase.length);
    content = (
      <>
        {before}
        <span
          style={{
            backgroundImage: `linear-gradient(90deg, ${highlightColor}, ${highlightColor})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${(sweep * 100).toFixed(1)}% 100%`,
            padding: "0 6px",
            borderRadius: 6,
          }}
        >
          {highlightPhrase}
        </span>
        {after}
      </>
    );
  }

  return (
    <div
      style={{
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 22,
        padding: "28px 34px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 56px rgba(0,0,0,0.28)",
        transform: `translateY(${((1 - sp) * 34).toFixed(1)}px) rotate(${((1 - sp) * -2).toFixed(2)}deg)`,
        opacity: clamp01(sp * 1.25),
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `2px solid ${th.border}`, paddingBottom: 12, marginBottom: 18 }}>
        <span style={{ fontSize: 20, fontWeight: 900, color: th.accent, textTransform: "uppercase", letterSpacing: 1.8 }}>{source}</span>
        {date ? <span style={{ fontSize: 18, fontWeight: 700, color: th.muted }}>{date}</span> : null}
      </div>
      <div style={{ fontSize: 38, fontWeight: 900, color: th.text, lineHeight: 1.18, letterSpacing: -0.6 }}>{content}</div>
    </div>
  );
};

export interface QuoteCard2DProps {
  quote: string;
  author: string;
  role?: string;
  theme?: CardThemeName;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Editorial quote card with oversized quotation mark and monogram author badge. */
export const QuoteCard2D: React.FC<QuoteCard2DProps> = ({
  quote,
  author,
  role,
  theme = "glow",
  accentColor,
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.glow;
  const accent = accentColor ?? th.accent;
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 145, mass: 0.75 } });
  const initials = author
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      style={{
        position: "relative",
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "34px 36px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 56px rgba(0,0,0,0.34)",
        transform: `translateY(${((1 - sp) * 30).toFixed(1)}px) scale(${(0.95 + 0.05 * sp).toFixed(4)})`,
        opacity: clamp01(sp * 1.25),
        ...style,
      }}
    >
      <div style={{ fontSize: 78, lineHeight: 0.6, fontWeight: 900, color: accent, opacity: 0.85, marginBottom: 14 }}>“</div>
      <div style={{ fontSize: 33, fontWeight: 700, color: th.text, lineHeight: 1.3 }}>{quote}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 24 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 999,
            background: accent,
            color: "#0b0f18",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 20,
          }}
        >
          {initials || "?"}
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: th.text }}>{author}</div>
          {role ? <div style={{ fontSize: 18, color: th.muted }}>{role}</div> : null}
        </div>
      </div>
    </div>
  );
};

export interface SocialNotificationCard2DProps {
  appName: string;
  title: string;
  body: string;
  timeLabel?: string;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Sleek modern notification / message alert pop-in card for viral hooks and story beats. */
export const SocialNotificationCard2D: React.FC<SocialNotificationCard2DProps> = ({
  appName,
  title,
  body,
  timeLabel = "now",
  accentColor = "#38bdf8",
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 14, stiffness: 185, mass: 0.65 } });
  const badgeLetter = appName.trim()[0]?.toUpperCase() ?? "A";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "20px 24px",
        borderRadius: 26,
        background: "rgba(18, 22, 34, 0.92)",
        border: `2px solid ${accentColor}55`,
        boxShadow: `0 20px 48px rgba(0,0,0,0.55), 0 0 24px ${accentColor}22`,
        fontFamily: MOTION_THEME.font,
        transform: `translateY(${((1 - sp) * -44).toFixed(1)}px) scale(${(0.88 + 0.12 * sp).toFixed(4)})`,
        opacity: clamp01(sp * 1.3),
        ...style,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: accentColor,
          color: "#090d16",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 900,
          fontSize: 28,
          flexShrink: 0,
        }}
      >
        {badgeLetter}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 18, fontWeight: 800, color: accentColor, textTransform: "uppercase", letterSpacing: 0.9 }}>{appName}</span>
          <span style={{ fontSize: 17, color: "#94a3b8", fontWeight: 600 }}>{timeLabel}</span>
        </div>
        <div style={{ fontSize: 24, fontWeight: 800, color: "#ffffff", marginTop: 2 }}>{title}</div>
        <div style={{ fontSize: 20, color: "#cbd5e1", marginTop: 2, lineHeight: 1.25 }}>{body}</div>
      </div>
    </div>
  );
};

export interface MetricBannerItem {
  label: string;
  value: string;
  accent?: string;
}

/** Safe-zone lower-third / HUD multi-metric glass strip. */
export const MetricSplitBanner2D: React.FC<{
  metrics: readonly MetricBannerItem[];
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ metrics, accentColor = "#ffd23f", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 160, mass: 0.7 } });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "stretch",
        justifyContent: "space-between",
        background: "rgba(12, 16, 26, 0.88)",
        border: "2px solid rgba(255,255,255,0.14)",
        borderRadius: 24,
        padding: "18px 26px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 18px 42px rgba(0,0,0,0.45)",
        transform: `translateY(${((1 - sp) * 28).toFixed(1)}px)`,
        opacity: clamp01(sp * 1.25),
        ...style,
      }}
    >
      {metrics.map((m, i) => (
        <div
          key={m.label}
          style={{
            flex: 1,
            textAlign: "center",
            borderLeft: i > 0 ? "1px solid rgba(255,255,255,0.14)" : undefined,
            padding: "0 14px",
          }}
        >
          <div style={{ fontSize: 17, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.8 }}>{m.label}</div>
          <div style={{ fontSize: 38, fontWeight: 900, color: m.accent ?? accentColor, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{m.value}</div>
        </div>
      ))}
    </div>
  );
};

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface ComputedDonutArc {
  label: string;
  color: string;
  fraction: number;
  dashLength: number;
  dashOffset: number;
}

/** Pure deterministic SVG stroke-dasharray arc calculator for DonutChart2D. */
export function computeDonutArcs(segments: readonly DonutSegment[], radius: number): ComputedDonutArc[] {
  const total = Math.max(1e-6, segments.reduce((s, d) => s + Math.max(0, d.value), 0));
  const circ = 2 * Math.PI * radius;
  let acc = 0;
  return segments.map((seg) => {
    const frac = Math.max(0, seg.value) / total;
    const len = frac * circ;
    const offset = acc === 0 ? 0 : -acc;
    acc += len;
    return { label: seg.label, color: seg.color, fraction: frac, dashLength: len, dashOffset: offset };
  });
}

/** Animated multi-segment DonutChart2D with center KPI readout and legend pills. */
export const DonutChart2D: React.FC<{
  segments: readonly DonutSegment[];
  centerValue?: string;
  centerLabel?: string;
  size?: number;
  strokeWidth?: number;
  theme?: CardThemeName;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ segments, centerValue, centerLabel, size = 320, strokeWidth = 36, theme = "darkDoc", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const prog = easeOutQuint(interpolate(frame, [delay, delay + 24], [0, 1], CLAMP));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const arcs = computeDonutArcs(segments, r);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 28,
        padding: "28px 30px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 22px 48px rgba(0,0,0,0.32)",
        ...style,
      }}
    >
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={strokeWidth} />
          {arcs.map((a) => (
            <circle
              key={a.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={a.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${(a.dashLength * prog).toFixed(2)} ${circ.toFixed(2)}`}
              strokeDashoffset={(a.dashOffset * prog).toFixed(2)}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        {(centerValue || centerLabel) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            {centerValue ? <div style={{ fontSize: 48, fontWeight: 900, color: th.text, lineHeight: 1 }}>{centerValue}</div> : null}
            {centerLabel ? <div style={{ fontSize: 18, fontWeight: 700, color: th.muted, marginTop: 6 }}>{centerLabel}</div> : null}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
        {arcs.map((a) => (
          <div
            key={a.label}
            style={{
              display: "flex",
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
            <span style={{ width: 12, height: 12, borderRadius: 999, background: a.color, display: "inline-block" }} />
            <span>{`${a.label} ${Math.round(a.fraction * 100)}%`}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Animated elbow leader-line pointer (dot -> diagonal -> shelf + label pill) for calling out visual details. */
export const CalloutPointer2D: React.FC<{
  targetX: number;
  targetY: number;
  label: string;
  direction?: "upRight" | "upLeft" | "downRight" | "downLeft";
  color?: string;
  delay?: number;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ targetX, targetY, label, direction = "upRight", color = "#ffd23f", delay = 0, width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const p = easeOutQuint(interpolate(frame, [delay, delay + 14], [0, 1], CLAMP));
  const dx = direction.endsWith("Right") ? 90 : -90;
  const dy = direction.startsWith("up") ? -90 : 90;
  const elbowX = targetX + dx;
  const elbowY = targetY + dy;
  const endX = elbowX + (dx > 0 ? 150 : -150);
  const pathLen = Math.hypot(dx, dy) + 150;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <circle cx={targetX} cy={targetY} r={14 * p} fill={color} opacity={0.25} />
        <circle cx={targetX} cy={targetY} r={7 * p} fill={color} />
        <polyline
          points={`${targetX},${targetY} ${elbowX},${elbowY} ${endX},${elbowY}`}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={pathLen}
          strokeDashoffset={(1 - p) * pathLen}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: dx > 0 ? elbowX + 12 : endX,
          top: elbowY - 46,
          padding: "6px 16px",
          borderRadius: 12,
          background: "rgba(10, 13, 20, 0.9)",
          border: `2px solid ${color}`,
          color: "#ffffff",
          fontFamily: MOTION_THEME.font,
          fontWeight: 800,
          fontSize: 22,
          opacity: clamp01((p - 0.35) * 2),
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </div>
    </div>
  );
};
