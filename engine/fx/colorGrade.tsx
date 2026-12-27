// Unified 2D/Hybrid color grading presets, cinema edit overlays, and smooth scene transitions.
// Intentionally avoids procedural grain so 3D <View> scenes stay crisp.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { h1 } from "../core/random.ts";

export type GradePresetId =
  | "cinemaWarm"
  | "tealOrange"
  | "noirMoody"
  | "goldenHour"
  | "crispStudio"
  | "neonNight"
  | "pastelEditorial"
  | "archiveSepia"
  | "vibrantPop"
  | "coolDoc"
  | "cleanNeutral"
  | "highContrast"
  | "blockbuster"
  | "kodakPortra"
  | "midnightBlue"
  | "matteFilm";

export interface GradePreset {
  label: string;
  filter: string;
  shadowTint: string;
  highlightTint: string;
  tintOpacity: number;
  vignetteOpacity: number;
  vignetteColor: string;
  lift?: number; // subtle lifted-black fade (0..0.15)
}

export const GRADE_PRESETS: Record<GradePresetId, GradePreset> = {
  cinemaWarm: {
    label: "Cinema Warm",
    filter: "contrast(1.07) saturate(1.08) brightness(1.01)",
    shadowTint: "rgba(38, 22, 52, 0.24)",
    highlightTint: "rgba(255, 206, 150, 0.16)",
    tintOpacity: 0.72,
    vignetteOpacity: 0.34,
    vignetteColor: "rgba(12, 8, 18, 0.72)",
  },
  tealOrange: {
    label: "Teal & Orange",
    filter: "contrast(1.11) saturate(1.14) brightness(0.99)",
    shadowTint: "rgba(14, 72, 88, 0.30)",
    highlightTint: "rgba(255, 162, 88, 0.20)",
    tintOpacity: 0.78,
    vignetteOpacity: 0.36,
    vignetteColor: "rgba(8, 18, 26, 0.76)",
  },
  noirMoody: {
    label: "Noir Moody",
    filter: "contrast(1.16) saturate(0.68) brightness(0.95)",
    shadowTint: "rgba(14, 18, 32, 0.38)",
    highlightTint: "rgba(220, 228, 240, 0.10)",
    tintOpacity: 0.85,
    vignetteOpacity: 0.48,
    vignetteColor: "rgba(6, 8, 14, 0.85)",
  },
  goldenHour: {
    label: "Golden Hour",
    filter: "contrast(1.06) saturate(1.16) brightness(1.03) sepia(0.08)",
    shadowTint: "rgba(74, 42, 72, 0.20)",
    highlightTint: "rgba(255, 210, 120, 0.24)",
    tintOpacity: 0.75,
    vignetteOpacity: 0.28,
    vignetteColor: "rgba(32, 16, 10, 0.65)",
  },
  crispStudio: {
    label: "Crisp Studio",
    filter: "contrast(1.05) saturate(1.04) brightness(1.02)",
    shadowTint: "rgba(28, 40, 68, 0.10)",
    highlightTint: "rgba(248, 252, 255, 0.08)",
    tintOpacity: 0.55,
    vignetteOpacity: 0.16,
    vignetteColor: "rgba(12, 18, 28, 0.55)",
  },
  neonNight: {
    label: "Neon Night",
    filter: "contrast(1.14) saturate(1.22) brightness(0.98)",
    shadowTint: "rgba(44, 18, 84, 0.32)",
    highlightTint: "rgba(64, 232, 255, 0.16)",
    tintOpacity: 0.8,
    vignetteOpacity: 0.42,
    vignetteColor: "rgba(10, 4, 24, 0.82)",
  },
  pastelEditorial: {
    label: "Pastel Editorial",
    filter: "contrast(0.98) saturate(0.94) brightness(1.04)",
    shadowTint: "rgba(68, 56, 84, 0.14)",
    highlightTint: "rgba(255, 236, 224, 0.16)",
    tintOpacity: 0.6,
    vignetteOpacity: 0.18,
    vignetteColor: "rgba(34, 26, 36, 0.45)",
    lift: 0.04,
  },
  archiveSepia: {
    label: "Archive Sepia",
    filter: "contrast(1.08) saturate(0.72) sepia(0.32) brightness(0.98)",
    shadowTint: "rgba(48, 32, 18, 0.26)",
    highlightTint: "rgba(248, 224, 178, 0.22)",
    tintOpacity: 0.78,
    vignetteOpacity: 0.42,
    vignetteColor: "rgba(24, 14, 8, 0.8)",
    lift: 0.05,
  },
  vibrantPop: {
    label: "Vibrant Pop",
    filter: "contrast(1.09) saturate(1.2) brightness(1.03)",
    shadowTint: "rgba(24, 30, 72, 0.16)",
    highlightTint: "rgba(255, 244, 210, 0.14)",
    tintOpacity: 0.65,
    vignetteOpacity: 0.2,
    vignetteColor: "rgba(12, 10, 28, 0.62)",
  },
  coolDoc: {
    label: "Cool Documentary",
    filter: "contrast(1.1) saturate(0.86) brightness(0.99)",
    shadowTint: "rgba(18, 32, 54, 0.28)",
    highlightTint: "rgba(206, 230, 255, 0.14)",
    tintOpacity: 0.76,
    vignetteOpacity: 0.34,
    vignetteColor: "rgba(8, 14, 24, 0.76)",
  },
  cleanNeutral: {
    label: "Clean Neutral",
    filter: "contrast(1.02) saturate(1.0) brightness(1.0)",
    shadowTint: "rgba(20, 20, 28, 0.06)",
    highlightTint: "rgba(255, 255, 255, 0.04)",
    tintOpacity: 0.4,
    vignetteOpacity: 0.12,
    vignetteColor: "rgba(10, 10, 16, 0.5)",
  },
  highContrast: {
    label: "High Contrast",
    filter: "contrast(1.18) saturate(1.06) brightness(0.98)",
    shadowTint: "rgba(16, 16, 26, 0.26)",
    highlightTint: "rgba(255, 248, 236, 0.14)",
    tintOpacity: 0.7,
    vignetteOpacity: 0.38,
    vignetteColor: "rgba(8, 8, 12, 0.82)",
  },
  blockbuster: {
    label: "Blockbuster",
    filter: "contrast(1.15) saturate(1.12) brightness(0.99)",
    shadowTint: "rgba(10, 56, 74, 0.34)",
    highlightTint: "rgba(255, 184, 108, 0.22)",
    tintOpacity: 0.82,
    vignetteOpacity: 0.4,
    vignetteColor: "rgba(6, 14, 22, 0.8)",
  },
  kodakPortra: {
    label: "Portra Soft",
    filter: "contrast(1.02) saturate(1.05) brightness(1.03) sepia(0.06)",
    shadowTint: "rgba(56, 42, 48, 0.16)",
    highlightTint: "rgba(255, 228, 198, 0.18)",
    tintOpacity: 0.66,
    vignetteOpacity: 0.22,
    vignetteColor: "rgba(28, 18, 18, 0.52)",
    lift: 0.055,
  },
  midnightBlue: {
    label: "Midnight Blue",
    filter: "contrast(1.13) saturate(0.94) brightness(0.96)",
    shadowTint: "rgba(12, 26, 68, 0.36)",
    highlightTint: "rgba(164, 206, 255, 0.16)",
    tintOpacity: 0.82,
    vignetteOpacity: 0.44,
    vignetteColor: "rgba(4, 10, 26, 0.86)",
  },
  matteFilm: {
    label: "Matte Film",
    filter: "contrast(0.96) saturate(0.90) brightness(1.02)",
    shadowTint: "rgba(38, 34, 42, 0.22)",
    highlightTint: "rgba(244, 236, 222, 0.14)",
    tintOpacity: 0.72,
    vignetteOpacity: 0.3,
    vignetteColor: "rgba(16, 14, 20, 0.62)",
    lift: 0.075,
  },
};

export interface ColorGradeProps {
  preset?: GradePresetId;
  intensity?: number; // 0..1
  vignette?: number; // overrides preset vignette opacity (0..1)
  warmth?: number; // -1 cool .. +1 warm
  contrast?: number; // multiplier override (e.g. 1.08)
  saturation?: number; // multiplier override (e.g. 1.1)
  brightness?: number; // multiplier override (e.g. 1.02)
  lift?: number; // lifted-black fade override (0..0.18)
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

/** Applies a deterministic filmic color grade + split-tone wash + lifted blacks + vignette without grain. */
export const ColorGrade: React.FC<ColorGradeProps> = ({
  preset = "cinemaWarm",
  intensity = 0.75,
  vignette,
  warmth = 0,
  contrast,
  saturation,
  brightness,
  lift,
  children,
  style,
}) => {
  const g = GRADE_PRESETS[preset] ?? GRADE_PRESETS.cinemaWarm;
  const k = Math.max(0, Math.min(1, intensity));
  const vigOp = Math.max(0, Math.min(1, vignette ?? g.vignetteOpacity * k));
  const liftAmt = Math.max(0, Math.min(0.18, (lift ?? g.lift ?? 0) * k));

  const extraFilter = [
    contrast !== undefined ? `contrast(${contrast.toFixed(3)})` : "",
    saturation !== undefined ? `saturate(${saturation.toFixed(3)})` : "",
    brightness !== undefined ? `brightness(${brightness.toFixed(3)})` : "",
    warmth > 0.01 ? `sepia(${(warmth * 0.22).toFixed(3)}) hue-rotate(-${(warmth * 6).toFixed(1)}deg)` : "",
    warmth < -0.01 ? `hue-rotate(${(Math.abs(warmth) * 10).toFixed(1)}deg)` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const filterCss = k > 0.01 ? `${g.filter} ${extraFilter}`.trim() : extraFilter || "none";

  return (
    <AbsoluteFill style={{ overflow: "hidden", ...style }}>
      <AbsoluteFill style={{ filter: filterCss }}>{children}</AbsoluteFill>
      {/* Subtle filmic lifted-black fade (no washed grey haze) */}
      {liftAmt > 0.002 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: `rgba(28, 24, 34, ${liftAmt.toFixed(3)})`,
            mixBlendMode: "lighten",
          }}
        />
      )}
      {/* Split-tone atmospheric wash (subtle top highlight, bottom/edge shadow) */}
      {k > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            opacity: g.tintOpacity * k,
            mixBlendMode: "soft-light",
            background: `linear-gradient(165deg, ${g.highlightTint} 0%, rgba(128,128,128,0) 48%, ${g.shadowTint} 100%)`,
          }}
        />
      )}
      {vigOp > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            opacity: vigOp,
            background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 54%, ${g.vignetteColor} 100%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export const TRANSITION_KINDS = [
  "none",
  "dissolve",
  "whipLeft",
  "whipRight",
  "whipUp",
  "whipDown",
  "zoomPunch",
  "zoomOut",
  "zoomThrough",
  "spinWhip",
  "iris",
  "wipeUp",
  "wipeLeft",
  "wipeRight",
  "diagonalWipe",
  "shutterBlinds",
  "splitOpen",
  "cardFlip",
  "glitchSlice",
  "filmFlash",
  "flashBurn",
  "swishBlur",
  "pageTurn",
  "clockWipe",
  "barSlice",
  "morphScale",
  "lumaDrop",
  "fadeBlack",
] as const;

export const TRANSITION_PRESETS = {
  viralHook: { kind: "zoomPunch" as const, inFrames: 7, outFrames: 5, overlapFrames: 4, pushScale: 0.035, overshoot: true },
  docReveal: { kind: "filmFlash" as const, inFrames: 10, outFrames: 8, overlapFrames: 5, pushScale: 0.02, overshoot: false },
  animeHit: { kind: "zoomThrough" as const, inFrames: 6, outFrames: 5, overlapFrames: 3, pushScale: 0.04, overshoot: true },
  mapJump: { kind: "diagonalWipe" as const, inFrames: 8, outFrames: 6, overlapFrames: 4, pushScale: 0.02, edgeGlow: "#ffd23f" },
  dataFlip: { kind: "cardFlip" as const, inFrames: 9, outFrames: 6, overlapFrames: 4, pushScale: 0.015, overshoot: false },
  cinematicFade: { kind: "lumaDrop" as const, inFrames: 12, outFrames: 10, overlapFrames: 6, pushScale: 0.02, overshoot: false },
} as const;

export type TransitionKind = (typeof TRANSITION_KINDS)[number];

export interface SceneTransitionProps {
  kind?: TransitionKind;
  durationInFrames?: number;
  inFrames?: number;
  outFrames?: number;
  pushScale?: number; // gentle continuous camera drift/push during hold (e.g. 0.03)
  focalPoint?: readonly [number, number]; // [0..1, 0..1] transformOrigin for zoom/iris cuts
  edgeGlow?: string; // optional accent glow on wipes/splits/diagonal cuts
  overshoot?: boolean; // adds springy overshoot settle on whip/zoom/spin cuts
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

const easeOutCubic = (u: number) => {
  const x = clamp01(u);
  return 1 - Math.pow(1 - x, 3);
};

const easeInCubic = (u: number) => {
  const x = clamp01(u);
  return x * x * x;
};

const easeOutQuint = (u: number) => {
  const x = clamp01(u);
  return 1 - Math.pow(1 - x, 5);
};

const easeOutBack = (u: number) => {
  const x = clamp01(u);
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export interface ComputedTransitionFrame {
  opacity: number;
  tx: number;
  ty: number;
  scale: number;
  rotDeg: number;
  skewXDeg: number;
  skewYDeg: number;
  rotYDeg: number;
  clipPath?: string;
  filter?: string;
  flashOp: number;
  flashColor: string;
  edgeLinePct?: number;
}

/** Pure deterministic transition state calculator (22 transitions, testable outside React). */
export function computeTransitionStyle(
  kind: TransitionKind,
  pIn: number,
  pOut: number,
  uLife: number,
  opts: { pushScale?: number; focalPoint?: readonly [number, number]; overshoot?: boolean; frame?: number } = {},
): ComputedTransitionFrame {
  const pushScale = opts.pushScale ?? 0;
  const focal = opts.focalPoint ?? [0.5, 0.5];
  const overshoot = opts.overshoot ?? false;
  const frame = opts.frame ?? Math.round(uLife * 60);

  let opacity = 1;
  let tx = 0;
  let ty = 0;
  let scale = 1 + pushScale * clamp01(uLife);
  let rotDeg = 0;
  let skewXDeg = 0;
  let skewYDeg = 0;
  let rotYDeg = 0;
  let clipPath: string | undefined;
  let blurPx = 0;
  let brightness = 1;
  let contrast = 1;
  let flashOp = 0;
  let flashColor = "rgba(255,250,240,1)";
  let edgeLinePct: number | undefined;

  const inCurve = overshoot ? easeOutBack : easeOutQuint;

  if (kind === "dissolve") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeOutCubic(pOut);
    opacity = Math.min(eIn, eOut);
    scale += (1 - eIn) * 0.035;
  } else if (kind === "fadeBlack") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeInCubic(pOut);
    opacity = Math.min(eIn, eOut);
  } else if (kind === "whipLeft") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    tx = (1 - eIn) * 180 - (1 - eOut) * 150;
    skewXDeg = -(1 - clamp01(eIn)) * 7 + (1 - eOut) * 6;
    scale += (1 - clamp01(eIn)) * 0.05;
    blurPx = (1 - clamp01(eIn)) * 7 + (1 - eOut) * 5.5;
    opacity = Math.min(1, pIn * 2.4, pOut * 2.4);
  } else if (kind === "whipRight") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    tx = -(1 - eIn) * 180 + (1 - eOut) * 150;
    skewXDeg = (1 - clamp01(eIn)) * 7 - (1 - eOut) * 6;
    scale += (1 - clamp01(eIn)) * 0.05;
    blurPx = (1 - clamp01(eIn)) * 7 + (1 - eOut) * 5.5;
    opacity = Math.min(1, pIn * 2.4, pOut * 2.4);
  } else if (kind === "whipUp") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    ty = (1 - eIn) * 240 - (1 - eOut) * 200;
    skewYDeg = -(1 - clamp01(eIn)) * 4 + (1 - eOut) * 3.5;
    scale += (1 - clamp01(eIn)) * 0.05;
    blurPx = (1 - clamp01(eIn)) * 7 + (1 - eOut) * 5.5;
    opacity = Math.min(1, pIn * 2.4, pOut * 2.4);
  } else if (kind === "whipDown") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    ty = -(1 - eIn) * 240 + (1 - eOut) * 200;
    skewYDeg = (1 - clamp01(eIn)) * 4 - (1 - eOut) * 3.5;
    scale += (1 - clamp01(eIn)) * 0.05;
    blurPx = (1 - clamp01(eIn)) * 7 + (1 - eOut) * 5.5;
    opacity = Math.min(1, pIn * 2.4, pOut * 2.4);
  } else if (kind === "zoomPunch") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    scale += (1 - eIn) * 0.18 + (1 - eOut) * 0.09;
    opacity = Math.min(easeOutCubic(pIn), eOut);
    flashOp = Math.max(0, (1 - clamp01(eIn)) * 0.2);
  } else if (kind === "zoomThrough") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeInCubic(pOut);
    scale += (1 - eIn) * 0.34 + (1 - eOut) * 0.4;
    blurPx = (1 - eIn) * 6 + (1 - eOut) * 7;
    opacity = Math.min(easeOutCubic(pIn), eOut);
    flashOp = Math.max((1 - eIn) * 0.26, (1 - eOut) * 0.22);
  } else if (kind === "zoomOut") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    scale = 1 + pushScale * clamp01(uLife) - (1 - eIn) * 0.12 - (1 - eOut) * 0.07;
    opacity = Math.min(easeOutCubic(pIn), eOut);
  } else if (kind === "spinWhip") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    rotDeg = (1 - eIn) * -14 + (1 - eOut) * 12;
    scale += (1 - clamp01(eIn)) * 0.18 + (1 - eOut) * 0.14;
    blurPx = (1 - clamp01(eIn)) * 6 + (1 - eOut) * 5;
    opacity = Math.min(1, pIn * 2.2, pOut * 2.2);
  } else if (kind === "iris") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeOutCubic(pOut);
    const r = Math.min(eIn, eOut) * 125;
    clipPath = `circle(${r.toFixed(2)}% at ${(focal[0] * 100).toFixed(1)}% ${(focal[1] * 100).toFixed(1)}%)`;
  } else if (kind === "wipeUp") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const topPct = (1 - eIn) * 100;
    const botPct = (1 - eOut) * 100;
    clipPath = `inset(${topPct.toFixed(2)}% 0% ${botPct.toFixed(2)}% 0%)`;
    ty = (1 - eIn) * 28;
    if (pIn < 1) edgeLinePct = topPct;
  } else if (kind === "wipeLeft") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const leftPct = (1 - eIn) * 100;
    const rightPct = (1 - eOut) * 100;
    clipPath = `inset(0% ${rightPct.toFixed(2)}% 0% ${leftPct.toFixed(2)}%)`;
    tx = (1 - eIn) * 32;
    if (pIn < 1) edgeLinePct = leftPct;
  } else if (kind === "wipeRight") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const rightPct = (1 - eIn) * 100;
    const leftPct = (1 - eOut) * 100;
    clipPath = `inset(0% ${rightPct.toFixed(2)}% 0% ${leftPct.toFixed(2)}%)`;
    tx = -(1 - eIn) * 32;
    if (pIn < 1) edgeLinePct = 100 - rightPct;
  } else if (kind === "diagonalWipe") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const prog = Math.min(eIn, eOut);
    const xTop = prog * 122;
    const xBot = Math.max(0, prog * 122 - 22);
    clipPath = `polygon(0% 0%, ${Math.min(100, xTop).toFixed(2)}% 0%, ${Math.min(100, xBot).toFixed(2)}% 100%, 0% 100%)`;
    tx = (1 - eIn) * 26;
  } else if (kind === "shutterBlinds") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const open = Math.min(eIn, eOut);
    const top = (1 - open) * 50;
    const left = (1 - open) * 8;
    clipPath = `inset(${top.toFixed(2)}% ${left.toFixed(2)}% ${top.toFixed(2)}% ${left.toFixed(2)}%)`;
    scale += (1 - open) * 0.04;
  } else if (kind === "splitOpen") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const closed = Math.max(1 - eIn, 1 - eOut) * 50;
    clipPath = `inset(${closed.toFixed(2)}% 0% ${closed.toFixed(2)}% 0%)`;
  } else if (kind === "cardFlip") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    rotYDeg = (1 - eIn) * -78 + (1 - eOut) * 78;
    scale -= Math.max(1 - eIn, 1 - eOut) * 0.08;
    opacity = Math.min(1, pIn * 1.9, pOut * 1.9);
  } else if (kind === "glitchSlice") {
    const active = Math.max(1 - pIn, 1 - pOut);
    const jitter = (h1(frame * 31 + 7) - 0.5) * 2;
    const jitterY = (h1(frame * 17 + 13) - 0.5) * 2;
    tx = jitter * 44 * active;
    ty = jitterY * 14 * active;
    skewXDeg = jitter * 9 * active;
    contrast = 1 + active * 0.35;
    opacity = Math.min(1, pIn * 2.5, pOut * 2.5);
    if (active > 0.15) {
      const top = Math.max(0, Math.min(28, h1(frame * 11) * 24 * active));
      const bot = Math.max(0, Math.min(28, h1(frame * 23) * 24 * active));
      clipPath = `inset(${top.toFixed(1)}% 0% ${bot.toFixed(1)}% 0%)`;
    }
  } else if (kind === "filmFlash") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeOutCubic(pOut);
    const peak = Math.max(1 - eIn, 1 - eOut);
    brightness = 1 + peak * 0.85;
    scale += peak * 0.04;
    opacity = Math.min(1, pIn * 2.1, pOut * 2.1);
    flashOp = peak * 0.42;
    flashColor = "rgba(255,214,158,1)";
  } else if (kind === "flashBurn") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeOutCubic(pOut);
    const peak = Math.max(1 - eIn, 1 - eOut);
    brightness = 1 + peak * 0.95;
    contrast = 1 + peak * 0.25;
    scale += peak * 0.05;
    opacity = Math.min(1, pIn * 2.0, pOut * 2.0);
    flashOp = peak * 0.5;
    flashColor = "rgba(255,148,54,1)";
  } else if (kind === "swishBlur") {
    const eIn = inCurve(pIn);
    const eOut = easeOutCubic(pOut);
    tx = (1 - eIn) * 260 - (1 - eOut) * 220;
    skewXDeg = -(1 - clamp01(eIn)) * 12 + (1 - eOut) * 10;
    scale += (1 - clamp01(eIn)) * 0.08;
    blurPx = (1 - clamp01(eIn)) * 10 + (1 - eOut) * 8;
    opacity = Math.min(1, pIn * 2.5, pOut * 2.5);
    flashOp = Math.max(1 - clamp01(eIn), 1 - eOut) * 0.14;
  } else if (kind === "pageTurn") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    rotYDeg = (1 - eIn) * -86 + (1 - eOut) * 86;
    tx = (1 - eIn) * 90 - (1 - eOut) * 90;
    brightness = 1 - Math.max(1 - eIn, 1 - eOut) * 0.25;
    opacity = Math.min(1, pIn * 2.1, pOut * 2.1);
  } else if (kind === "clockWipe") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeOutCubic(pOut);
    const p = Math.min(eIn, eOut);
    const ang = p * Math.PI * 2;
    const x = 50 + Math.sin(ang) * 90;
    const y = 50 - Math.cos(ang) * 90;
    if (p < 0.25) clipPath = `polygon(50% 50%, 50% 0%, ${x.toFixed(1)}% ${y.toFixed(1)}%)`;
    else if (p < 0.5) clipPath = `polygon(50% 50%, 50% 0%, 100% 0%, ${x.toFixed(1)}% ${y.toFixed(1)}%)`;
    else if (p < 0.75) clipPath = `polygon(50% 50%, 50% 0%, 100% 0%, 100% 100%, ${x.toFixed(1)}% ${y.toFixed(1)}%)`;
    else if (p < 0.995) clipPath = `polygon(50% 50%, 50% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${x.toFixed(1)}% ${y.toFixed(1)}%)`;
  } else if (kind === "barSlice") {
    const eIn = easeOutQuint(pIn);
    const eOut = easeOutCubic(pOut);
    const open = Math.min(eIn, eOut);
    const side = (1 - open) * 50;
    clipPath = `inset(0% ${side.toFixed(2)}% 0% ${side.toFixed(2)}%)`;
    scale += (1 - open) * 0.06;
  } else if (kind === "morphScale") {
    const eIn = easeOutBack(pIn);
    const eOut = easeOutCubic(pOut);
    scale += (1 - eIn) * -0.18 + (1 - eOut) * 0.14;
    rotDeg = (1 - clamp01(eIn)) * 5 - (1 - eOut) * 4;
    opacity = Math.min(easeOutCubic(pIn), eOut);
  } else if (kind === "lumaDrop") {
    const eIn = easeOutCubic(pIn);
    const eOut = easeInCubic(pOut);
    const v = Math.min(eIn, eOut);
    brightness = 0.25 + 0.75 * v;
    opacity = v;
    scale += (1 - eIn) * 0.03;
  }

  const filters: string[] = [];
  if (blurPx > 0.25) filters.push(`blur(${blurPx.toFixed(1)}px)`);
  if (Math.abs(brightness - 1) > 0.01) filters.push(`brightness(${brightness.toFixed(3)})`);
  if (Math.abs(contrast - 1) > 0.01) filters.push(`contrast(${contrast.toFixed(3)})`);

  return {
    opacity: clamp01(opacity),
    tx: tx + 0,
    ty: ty + 0,
    scale,
    rotDeg: rotDeg + 0,
    skewXDeg: skewXDeg + 0,
    skewYDeg: skewYDeg + 0,
    rotYDeg: rotYDeg + 0,
    clipPath,
    filter: filters.length ? filters.join(" ") : undefined,
    flashOp: clamp01(flashOp),
    flashColor,
    edgeLinePct,
  };
}

/** Smooth deterministic entry/exit transition (22 kinds) + focal-point zoom + gentle breathing push for hybrid cuts. */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  kind = "dissolve",
  durationInFrames: durOverride,
  inFrames = 8,
  outFrames = 6,
  pushScale = 0.0,
  focalPoint = [0.5, 0.5],
  edgeGlow,
  overshoot = false,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames: seqDur } = useVideoConfig();
  const total = Math.max(1, durOverride ?? seqDur);
  const pIn = inFrames > 0 ? clamp01(frame / inFrames) : 1;
  const pOut = outFrames > 0 ? clamp01((total - 1 - frame) / outFrames) : 1;
  const uLife = total > 1 ? clamp01(frame / (total - 1)) : 0;

  const st = computeTransitionStyle(kind, pIn, pOut, uLife, { pushScale, focalPoint, overshoot, frame });
  const tfParts = [
    st.rotYDeg !== 0 ? `perspective(1400px) rotateY(${st.rotYDeg.toFixed(2)}deg)` : "",
    `translate3d(${st.tx.toFixed(2)}px, ${st.ty.toFixed(2)}px, 0)`,
    `scale(${st.scale.toFixed(4)})`,
    st.rotDeg !== 0 ? `rotate(${st.rotDeg.toFixed(2)}deg)` : "",
    st.skewXDeg !== 0 ? `skewX(${st.skewXDeg.toFixed(2)}deg)` : "",
    st.skewYDeg !== 0 ? `skewY(${st.skewYDeg.toFixed(2)}deg)` : "",
  ].filter(Boolean);

  return (
    <AbsoluteFill style={{ overflow: "hidden", opacity: st.opacity, clipPath: st.clipPath, ...style }}>
      <AbsoluteFill
        style={{
          transformOrigin: `${(focalPoint[0] * 100).toFixed(1)}% ${(focalPoint[1] * 100).toFixed(1)}%`,
          transform: tfParts.join(" "),
          filter: st.filter,
        }}
      >
        {children}
      </AbsoluteFill>
      {edgeGlow && st.edgeLinePct !== undefined && st.edgeLinePct > 1 && st.edgeLinePct < 99 ? (
        <div
          style={{
            position: "absolute",
            ...(kind === "wipeUp"
              ? { left: 0, right: 0, top: `${st.edgeLinePct.toFixed(2)}%`, height: 4 }
              : { top: 0, bottom: 0, left: `${st.edgeLinePct.toFixed(2)}%`, width: 4 }),
            background: edgeGlow,
            boxShadow: `0 0 22px ${edgeGlow}, 0 0 8px #ffffff`,
            pointerEvents: "none",
          }}
        />
      ) : null}
      {st.flashOp > 0.005 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: st.flashColor, opacity: st.flashOp }} />
      )}
    </AbsoluteFill>
  );
};

/** Optional cinematic widescreen matte bars (subtle editorial framing on payoffs/intros). */
export const LetterboxBars: React.FC<{ barPct?: number; color?: string; animateIn?: number }> = ({
  barPct = 5.5,
  color = "#05070c",
  animateIn = 10,
}) => {
  const frame = useCurrentFrame();
  const p = animateIn > 0 ? easeOutCubic(frame / animateIn) : 1;
  const h = `${(barPct * p).toFixed(2)}%`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h, background: color }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: h, background: color }} />
    </AbsoluteFill>
  );
};

/** Deterministic single-beat impact flash triggered at `atFrame`. */
export const BeatFlash: React.FC<{ atFrame: number; dur?: number; color?: string; intensity?: number }> = ({
  atFrame,
  dur = 6,
  color = "#fff8eb",
  intensity = 0.24,
}) => {
  const frame = useCurrentFrame();
  const age = frame - atFrame;
  if (age < 0 || age > dur) return null;
  const op = intensity * Math.pow(1 - age / dur, 2.2);
  return <AbsoluteFill style={{ pointerEvents: "none", background: color, opacity: op }} />;
};

/** Deterministic radial speed/impact lines for punchy payoff reveals. */
export const SpeedLines: React.FC<{ count?: number; color?: string; opacity?: number; width?: number; height?: number }> = ({
  count = 28,
  color = "rgba(255,244,210,0.45)",
  opacity = 0.65,
  width = 1080,
  height = 1920,
}) => {
  const frame = useCurrentFrame();
  const q = Math.floor(frame / 2);
  const cx = width / 2;
  const cy = height / 2;
  const outer = Math.hypot(cx, cy) * 1.05;
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity }}>
      {Array.from({ length: count }, (_, i) => {
        const a = ((i + h1(q * 13 + i) * 0.45) / count) * Math.PI * 2;
        const rIn = outer * (0.42 + h1(q * 7 + i * 3) * 0.24);
        const w = 1.6 + h1(i * 19 + q) * 3.4;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * rIn}
            y1={cy + Math.sin(a) * rIn}
            x2={cx + Math.cos(a) * outer}
            y2={cy + Math.sin(a) * outer}
            stroke={color}
            strokeWidth={w}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
};
