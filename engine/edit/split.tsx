// 50/50 vertical SplitScreen2D layout.
// Always pair with aimSplit() (offsetY = 0.22) for 3D hosts in `bottom`.
import React from "react";
import { AbsoluteFill } from "remotion";
import { MOTION_THEME, useTiming } from "../core/safeZones.ts";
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

export const SplitScreen2D: React.FC<{
  top: React.ReactNode;
  bottom: React.ReactNode;
  topHud?: React.ReactNode;
  bottomHud?: React.ReactNode;
  ratio?: number;
  dividerPx?: number;
  dividerColor?: string;
  dividerStyle?: "glow" | "crisp" | "minimal";
  label?: string;
  frame?: number;
  fps?: number;
}> = ({
  top,
  bottom,
  topHud,
  bottomHud,
  ratio = 0.5,
  dividerPx = 4,
  dividerColor = MOTION_THEME.colors.accent,
  dividerStyle = "glow",
  label,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const topPct = `${(ratio * 100).toFixed(2)}%`;
  const botPct = `${((1 - ratio) * 100).toFixed(2)}%`;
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
          height: dividerPx,
          background: dividerColor,
          boxShadow: dividerStyle === "glow" ? `0 0 18px ${dividerColor}88` : dividerStyle === "crisp" ? "0 2px 10px rgba(0,0,0,0.45)" : "none",
          opacity: dividerStyle === "minimal" ? 0.55 : 1,
        }}
      />
    </AbsoluteFill>
  );
};
