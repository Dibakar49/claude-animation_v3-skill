// Vertical SplitScreen2D (with animated divider & badges) + MultiSplit2D (stack3, grid2x2, pip, lShape, 60/40, 35/65).
// Always pair with aimSplit() (offsetY = 0.22) for 3D hosts in `bottom`.
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { Entrance2D } from "./motion.tsx";

export const Badge2D: React.FC<{ text: string; frame: number; fps: number }> = ({ text, frame, fps }) => (
  <Entrance2D delay={4} risePx={14} preset="snappy" frame={frame} fps={fps} style={{ position: "absolute", top: 20, left: 20 }}>
    <div
      style={{
        padding: "8px 16px",
        borderRadius: 999,
        background: "rgba(18, 12, 24, 0.85)",
        border: `1px solid ${MOTION_THEME.colors.border}`,
        color: MOTION_THEME.colors.text,
        fontFamily: MOTION_THEME.font,
        fontWeight: 700,
        fontSize: 22,
        letterSpacing: 0.4,
      }}
    >
      {text}
    </div>
  </Entrance2D>
);

export type DividerStyle = "glow" | "crisp" | "minimal" | "neon" | "dashed" | "double";

export interface AnimateRatioSpec {
  from: number;
  to: number;
  startFrame?: number;
  durFrames?: number;
}

export const SplitScreen2D: React.FC<{
  top: React.ReactNode;
  bottom: React.ReactNode;
  topHud?: React.ReactNode;
  bottomHud?: React.ReactNode;
  ratio?: number;
  animateRatio?: AnimateRatioSpec;
  dividerPx?: number;
  dividerColor?: string;
  dividerStyle?: DividerStyle;
  dividerLabel?: string;
  label?: string;
  frame?: number;
  fps?: number;
}> = ({
  top,
  bottom,
  topHud,
  bottomHud,
  ratio = 0.5,
  animateRatio,
  dividerPx = 4,
  dividerColor = MOTION_THEME.colors.accent,
  dividerStyle = "glow",
  dividerLabel,
  label,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);

  let effectiveRatio = ratio;
  if (animateRatio) {
    const start = animateRatio.startFrame ?? 0;
    const dur = Math.max(1, animateRatio.durFrames ?? 16);
    const p = interpolate(frame, [start, start + dur], [0, 1], { easing: MOTION_THEME.ease.out, ...CLAMP });
    effectiveRatio = animateRatio.from + (animateRatio.to - animateRatio.from) * p;
  }
  effectiveRatio = Math.max(0.05, Math.min(0.95, effectiveRatio));

  const topPct = `${(effectiveRatio * 100).toFixed(2)}%`;
  const botPct = `${((1 - effectiveRatio) * 100).toFixed(2)}%`;

  const dividerCss: React.CSSProperties =
    dividerStyle === "dashed"
      ? {
          height: 0,
          borderTop: `${Math.max(2, dividerPx)}px dashed ${dividerColor}`,
          background: "transparent",
        }
      : dividerStyle === "double"
        ? {
            height: dividerPx + 6,
            borderTop: `${Math.max(2, Math.round(dividerPx / 2))}px solid ${dividerColor}`,
            borderBottom: `${Math.max(2, Math.round(dividerPx / 2))}px solid ${dividerColor}`,
            background: "rgba(8,10,16,0.85)",
          }
        : {
            height: dividerPx,
            background: dividerColor,
            boxShadow:
              dividerStyle === "neon"
                ? `0 0 12px ${dividerColor}, 0 0 28px ${dividerColor}aa`
                : dividerStyle === "glow"
                  ? `0 0 18px ${dividerColor}88`
                  : dividerStyle === "crisp"
                    ? "0 2px 10px rgba(0,0,0,0.45)"
                    : "none",
            opacity: dividerStyle === "minimal" ? 0.55 : 1,
          };

  return (
    <AbsoluteFill style={{ background: MOTION_THEME.colors.bg }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: topPct, overflow: "hidden" }}>
        {top}
        {label ? <Badge2D text={label} frame={frame} fps={fps} /> : null}
        {topHud}
      </div>
      <div style={{ position: "absolute", top: topPct, left: 0, right: 0, bottom: 0, height: botPct, overflow: "hidden" }}>
        {bottom}
        {bottomHud}
      </div>
      <div
        style={{
          position: "absolute",
          top: `calc(${topPct} - ${Math.round(dividerPx / 2)}px)`,
          left: 0,
          right: 0,
          ...dividerCss,
        }}
      />
      {dividerLabel ? (
        <div
          style={{
            position: "absolute",
            top: topPct,
            left: "50%",
            transform: "translate(-50%, -50%)",
            padding: "6px 20px",
            borderRadius: 999,
            background: "#0e111a",
            border: `2px solid ${dividerColor}`,
            color: "#ffffff",
            fontFamily: MOTION_THEME.font,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: 1.5,
            textTransform: "uppercase",
            boxShadow: `0 6px 20px rgba(0,0,0,0.6), 0 0 14px ${dividerColor}66`,
            pointerEvents: "none",
          }}
        >
          {dividerLabel}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export type MultiSplitLayout = "stack3" | "grid2x2" | "pip" | "lShape" | "split60_40" | "split35_65";

export interface MultiSplitPanel {
  content: React.ReactNode;
  label?: string;
  accentColor?: string;
}

export interface MultiSplit2DProps {
  layout: MultiSplitLayout;
  panels: readonly MultiSplitPanel[];
  /** Highlight a specific panel index while subtly dimming inactive panels. */
  activeIndex?: number;
  /** Stagger delay in frames between panel spring reveals (default 4). */
  staggerFrames?: number;
  /** Gap between panels in px (default 6). */
  gapPx?: number;
  /** Divider/accent color (default MOTION_THEME.colors.accent). */
  accentColor?: string;
  frame?: number;
  fps?: number;
}

interface PanelRect {
  left: string;
  top: string;
  width: string;
  height: string;
  zIndex?: number;
  radius?: number;
}

export function getMultiSplitRects(layout: MultiSplitLayout, gapPx = 6): PanelRect[] {
  const g = `${gapPx}px`;
  switch (layout) {
    case "stack3":
      return [
        { left: "0%", top: "0%", width: "100%", height: `calc(33.333% - ${gapPx * 0.67}px)` },
        { left: "0%", top: `calc(33.333% + ${gapPx * 0.33}px)`, width: "100%", height: `calc(33.333% - ${gapPx * 0.67}px)` },
        { left: "0%", top: `calc(66.666% + ${gapPx * 0.67}px)`, width: "100%", height: `calc(33.334% - ${gapPx * 0.67}px)` },
      ];
    case "grid2x2":
      return [
        { left: "0%", top: "0%", width: `calc(50% - ${gapPx / 2}px)`, height: `calc(50% - ${gapPx / 2}px)` },
        { left: `calc(50% + ${gapPx / 2}px)`, top: "0%", width: `calc(50% - ${gapPx / 2}px)`, height: `calc(50% - ${gapPx / 2}px)` },
        { left: "0%", top: `calc(50% + ${gapPx / 2}px)`, width: `calc(50% - ${gapPx / 2}px)`, height: `calc(50% - ${gapPx / 2}px)` },
        { left: `calc(50% + ${gapPx / 2}px)`, top: `calc(50% + ${gapPx / 2}px)`, width: `calc(50% - ${gapPx / 2}px)`, height: `calc(50% - ${gapPx / 2}px)` },
      ];
    case "pip":
      return [
        { left: "0%", top: "0%", width: "100%", height: "100%", zIndex: 1 },
        { left: "58%", top: "63%", width: "37%", height: "24%", zIndex: 5, radius: 26 },
      ];
    case "lShape":
      return [
        { left: "0%", top: "0%", width: "100%", height: `calc(56% - ${gapPx / 2}px)` },
        { left: "0%", top: `calc(56% + ${gapPx / 2}px)`, width: `calc(50% - ${gapPx / 2}px)`, height: `calc(44% - ${gapPx / 2}px)` },
        { left: `calc(50% + ${gapPx / 2}px)`, top: `calc(56% + ${gapPx / 2}px)`, width: `calc(50% - ${gapPx / 2}px)`, height: `calc(44% - ${gapPx / 2}px)` },
      ];
    case "split60_40":
      return [
        { left: "0%", top: "0%", width: "100%", height: `calc(60% - ${g})` },
        { left: "0%", top: "60%", width: "100%", height: "40%" },
      ];
    case "split35_65":
      return [
        { left: "0%", top: "0%", width: "100%", height: `calc(35% - ${g})` },
        { left: "0%", top: "35%", width: "100%", height: "65%" },
      ];
  }
}

/** Multi-panel Shorts split layout with staggered spring reveals and active-speaker focus highlight. */
export const MultiSplit2D: React.FC<MultiSplit2DProps> = ({
  layout,
  panels,
  activeIndex,
  staggerFrames = 4,
  gapPx = 6,
  accentColor = MOTION_THEME.colors.accent,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const rects = getMultiSplitRects(layout, gapPx);

  return (
    <AbsoluteFill style={{ background: "#07090f" }}>
      {rects.map((r, i) => {
        const p = panels[i];
        if (!p) return null;
        const enter = spring({
          frame: Math.max(0, frame - i * staggerFrames),
          fps,
          config: { damping: 18, stiffness: 165, mass: 0.7 },
        });
        const isActive = activeIndex === undefined || activeIndex === i;
        const borderCol = p.accentColor ?? accentColor;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: r.left,
              top: r.top,
              width: r.width,
              height: r.height,
              zIndex: r.zIndex ?? 2,
              borderRadius: r.radius ?? 0,
              overflow: "hidden",
              transform: `scale(${(0.95 + 0.05 * enter).toFixed(4)})`,
              opacity: enter * (isActive ? 1 : 0.62),
              boxShadow:
                r.radius
                  ? `0 20px 50px rgba(0,0,0,0.7), inset 0 0 0 3px ${borderCol}`
                  : activeIndex === i
                    ? `inset 0 0 0 4px ${borderCol}`
                    : undefined,
            }}
          >
            {p.content}
            {p.label ? <Badge2D text={p.label} frame={frame} fps={fps} /> : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
