// Unified motion theme tokens, safe-zone presets, and Remotion timing hook.
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";

export const MOTION_THEME = {
  colors: {
    bg: "#211e1b",
    surface: "rgba(45, 39, 33, 0.94)",
    border: "rgba(255, 255, 255, 0.14)",
    text: "#ffffff",
    muted: "#c9baaa",
    accent: "#dec094",
  },
  font: "Poppins, 'Noto Sans Devanagari', sans-serif",
  spring: {
    smooth: { damping: 22, stiffness: 120, mass: 1 },
    snappy: { damping: 18, stiffness: 200, mass: 0.8 },
    bouncy: { damping: 12, stiffness: 160, mass: 0.9 },
    crisp: { damping: 24, stiffness: 260, mass: 0.7 },
    punch: { damping: 14, stiffness: 280, mass: 0.75 },
  },
  ease: {
    out: Easing.bezier(0.22, 1, 0.36, 1),
    inOut: Easing.bezier(0.42, 0, 0.58, 1),
    in: Easing.bezier(0.55, 0, 1, 0.45),
  },
} as const;

export const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export type SpringPreset = keyof typeof MOTION_THEME.spring;

/** Safe zones for 1080x1920 vertical Shorts so 2D HUD never overlaps the 3D hero (30-65%) or captions (70%). */
export const SAFE_ZONES_9x16 = {
  topHook: { position: "absolute" as const, top: 140, left: 64, right: 64 },
  topHud: { position: "absolute" as const, top: 180, left: 72, right: 72 },
  bottomHud: { position: "absolute" as const, top: 1480, left: 72, right: 72 },
} as const;

/** Safe zones inside each 50% pane of SplitScreen2D so HUD cards never overlap the divider or 3D face. */
export const SAFE_ZONES_SPLIT = {
  topCorner: { position: "absolute" as const, top: 44, right: 36, maxWidth: 420 },
  topBottomBar: { position: "absolute" as const, bottom: 44, left: 48, right: 48 },
  bottomCorner: { position: "absolute" as const, top: 44, right: 36, maxWidth: 400 },
  bottomFooter: { position: "absolute" as const, bottom: 36, left: 48, right: 48 },
} as const;

export const useTiming = (frameOverride?: number, fpsOverride?: number) => {
  const cur = useCurrentFrame();
  const cfg = useVideoConfig();
  return { frame: frameOverride ?? cur, fps: fpsOverride ?? cfg.fps, durationInFrames: cfg.durationInFrames };
};
