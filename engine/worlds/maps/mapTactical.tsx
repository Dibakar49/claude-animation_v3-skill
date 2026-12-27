// Track 4 Apex — Tactical Geopolitical Map Overlays:
// TacticalZoneRing2D + computeRangeRings(), SplitCountryCompare2D,
// TimelineYearScrubber2D + computeTimelineEra().
// 100% deterministic (zero Math.random/Date.now).
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../../core/safeZones.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

// ─── 1. TacticalZoneRing2D + computeRangeRings ───────────────────────────────

export interface ComputedRangeRing {
  km: number;
  radiusPx: number;
  label: string;
}

/** Pure deterministic concentric tactical range ring radius calculator. */
export function computeRangeRings(radiiKm: readonly number[], maxRadiusPx = 320): ComputedRangeRing[] {
  const maxKm = Math.max(1, ...radiiKm);
  return radiiKm.map((km) => ({
    km,
    radiusPx: (Math.max(0, km) / maxKm) * maxRadiusPx,
    label: `${Math.round(km).toLocaleString("en-US")} km`,
  }));
}

/** Geopolitical missile/radar/trade concentric range rings with rotating radar sweep wedge. */
export const TacticalZoneRing2D: React.FC<{
  xPct?: number;
  yPct?: number;
  radiiKm?: readonly number[];
  maxRadiusPx?: number;
  color?: string;
  sweep?: boolean;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({
  xPct = 0.5,
  yPct = 0.5,
  radiiKm = [500, 1000, 2000],
  maxRadiusPx = 300,
  color = "#ef4444",
  sweep = true,
  width = 1080,
  height = 1920,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const cx = width * xPct;
  const cy = height * yPct;
  const rings = computeRangeRings(radiiKm, maxRadiusPx);
  const sweepDeg = ((frame / Math.max(1, fps)) * 75) % 360;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height}>
        {rings.map((r, i) => (
          <g key={i}>
            <circle
              cx={cx}
              cy={cy}
              r={r.radiusPx}
              fill={i === 0 ? `${color}18` : "none"}
              stroke={color}
              strokeWidth={2.5}
              strokeDasharray={i === rings.length - 1 ? "10 8" : "6 6"}
              opacity={0.78}
            />
            <text
              x={cx}
              y={cy - r.radiusPx - 7}
              fill={color}
              stroke="rgba(5,10,20,0.85)"
              strokeWidth={4}
              paintOrder="stroke"
              fontSize={15}
              fontWeight={800}
              textAnchor="middle"
              fontFamily="ui-monospace, Menlo, monospace"
            >
              {r.label}
            </text>
          </g>
        ))}
        {sweep && (
          <g transform={`translate(${cx}, ${cy}) rotate(${sweepDeg.toFixed(1)})`}>
            <path d={`M 0 0 L ${maxRadiusPx} 0 A ${maxRadiusPx} ${maxRadiusPx} 0 0 1 ${(maxRadiusPx * 0.866).toFixed(1)} ${(maxRadiusPx * 0.5).toFixed(1)} Z`} fill={`${color}28`} />
            <line x1={0} y1={0} x2={maxRadiusPx} y2={0} stroke={color} strokeWidth={3} />
          </g>
        )}
        <circle cx={cx} cy={cy} r={7} fill={color} stroke="#ffffff" strokeWidth={2.5} />
      </svg>
    </AbsoluteFill>
  );
};

// ─── 2. SplitCountryCompare2D ────────────────────────────────────────────────

export interface CountryMetricRow {
  label: string;
  leftVal: number;
  rightVal: number;
  leftDisplay?: string;
  rightDisplay?: string;
}

/** Side-by-side geopolitical Country A vs Country B multi-metric comparison card. */
export const SplitCountryCompare2D: React.FC<{
  leftName: string;
  rightName: string;
  leftColor?: string;
  rightColor?: string;
  rows: readonly CountryMetricRow[];
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  leftName,
  rightName,
  leftColor = "#38bdf8",
  rightColor = "#f97316",
  rows,
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 17, stiffness: 155, mass: 0.74 } });
  const barP = 1 - Math.pow(1 - interpolate(frame, [delay + 4, delay + 24], [0, 1], CLAMP), 4);

  return (
    <div
      style={{
        background: "rgba(10, 15, 28, 0.94)",
        border: "2px solid rgba(255,255,255,0.16)",
        borderRadius: 28,
        padding: "26px 30px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 24px 56px rgba(0,0,0,0.52)",
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        transform: `translateY(${interpolate(sp, [0, 1], [28, 0], CLAMP).toFixed(1)}px)`,
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <span style={{ fontSize: 30, fontWeight: 900, color: leftColor }}>{leftName}</span>
        <span style={{ fontSize: 18, fontWeight: 900, color: "#94a3b8", letterSpacing: 2 }}>VS</span>
        <span style={{ fontSize: 30, fontWeight: 900, color: rightColor }}>{rightName}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {rows.map((r, i) => {
          const total = Math.max(1e-6, r.leftVal + r.rightVal);
          const lPct = (r.leftVal / total) * 100 * barP;
          const rPct = (r.rightVal / total) * 100 * barP;
          return (
            <div key={i}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19, fontWeight: 800, marginBottom: 6 }}>
                <span style={{ color: "#ffffff", fontVariantNumeric: "tabular-nums" }}>{r.leftDisplay ?? r.leftVal}</span>
                <span style={{ color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, fontSize: 16 }}>{r.label}</span>
                <span style={{ color: "#ffffff", fontVariantNumeric: "tabular-nums" }}>{r.rightDisplay ?? r.rightVal}</span>
              </div>
              <div style={{ display: "flex", height: 12, borderRadius: 999, overflow: "hidden", background: "rgba(255,255,255,0.08)" }}>
                <div style={{ width: `${lPct.toFixed(1)}%`, background: leftColor }} />
                <div style={{ flex: 1 }} />
                <div style={{ width: `${rPct.toFixed(1)}%`, background: rightColor }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 3. TimelineYearScrubber2D + computeTimelineEra ──────────────────────────

export interface EraMilestone {
  year: number;
  label: string;
}

export interface ComputedTimelineEra {
  currentYear: number;
  progress: number; // 0..1
  activeMilestone: EraMilestone | null;
}

/** Pure deterministic historical year scrubber & active era resolver. */
export function computeTimelineEra(
  startYear: number,
  endYear: number,
  progress: number,
  milestones: readonly EraMilestone[] = [],
): ComputedTimelineEra {
  const p = clamp01(progress);
  const currentYear = Math.round(startYear + (endYear - startYear) * p);
  const sorted = [...milestones].sort((a, b) => a.year - b.year);
  let activeMilestone: EraMilestone | null = null;
  for (const m of sorted) {
    if (m.year <= currentYear) activeMilestone = m;
  }
  return { currentYear, progress: p, activeMilestone };
}

/** Historical map year scrubber bar (Johnny Harris era-evolution signature). */
export const TimelineYearScrubber2D: React.FC<{
  startYear: number;
  endYear: number;
  milestones?: readonly EraMilestone[];
  startFrame?: number;
  durationFrames?: number;
  accentColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  startYear,
  endYear,
  milestones = [],
  startFrame = 0,
  durationFrames = 90,
  accentColor = "#ffd23f",
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const prog = interpolate(frame, [startFrame, startFrame + Math.max(1, durationFrames)], [0, 1], CLAMP);
  const era = computeTimelineEra(startYear, endYear, prog, milestones);

  return (
    <div
      style={{
        background: "rgba(10, 15, 28, 0.9)",
        border: "2px solid rgba(255,255,255,0.16)",
        borderRadius: 22,
        padding: "18px 26px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 18px 42px rgba(0,0,0,0.48)",
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <span style={{ fontSize: 44, fontWeight: 900, color: accentColor, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {era.currentYear}
        </span>
        {era.activeMilestone ? (
          <span style={{ fontSize: 20, fontWeight: 800, color: "#f8fafc" }}>{era.activeMilestone.label}</span>
        ) : null}
      </div>
      <div style={{ position: "relative", height: 10, borderRadius: 999, background: "rgba(255,255,255,0.12)" }}>
        <div style={{ height: "100%", width: `${(era.progress * 100).toFixed(1)}%`, borderRadius: 999, background: accentColor, boxShadow: `0 0 12px ${accentColor}` }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 700, color: "#94a3b8", marginTop: 8 }}>
        <span>{startYear}</span>
        <span>{endYear}</span>
      </div>
    </div>
  );
};
