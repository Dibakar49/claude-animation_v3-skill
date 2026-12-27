// Deterministic keyframe interpolation engine + 14 pro easing curves + Catmull-Rom 3D camera splines.
// Zero Math.random / Date.now.
import type { V3 } from "../core/types.ts";

const clamp01 = (u: number): number => Math.max(0, Math.min(1, u));

export const EASING_CURVES = {
  linear: (u: number) => clamp01(u),
  inQuad: (u: number) => {
    const x = clamp01(u);
    return x * x;
  },
  outQuad: (u: number) => {
    const x = clamp01(u);
    return 1 - (1 - x) * (1 - x);
  },
  inOutQuad: (u: number) => {
    const x = clamp01(u);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  },
  inCubic: (u: number) => {
    const x = clamp01(u);
    return x * x * x;
  },
  outCubic: (u: number) => {
    const x = clamp01(u);
    return 1 - Math.pow(1 - x, 3);
  },
  inOutCubic: (u: number) => {
    const x = clamp01(u);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
  outQuint: (u: number) => {
    const x = clamp01(u);
    return 1 - Math.pow(1 - x, 5);
  },
  outExpo: (u: number) => {
    const x = clamp01(u);
    return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  },
  inOutExpo: (u: number) => {
    const x = clamp01(u);
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
  },
  outBack: (u: number) => {
    const x = clamp01(u);
    if (x <= 0 || x >= 1) return x;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  inBack: (u: number) => {
    const x = clamp01(u);
    if (x <= 0 || x >= 1) return x;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * x * x * x - c1 * x * x;
  },
  elasticSnap: (u: number) => {
    const x = clamp01(u);
    if (x <= 0 || x >= 1) return x;
    return Math.pow(2, -9 * x) * Math.sin(((x * 10 - 0.75) * (2 * Math.PI)) / 3) + 1;
  },
  step: (u: number) => (u >= 1 ? 1 : 0),
} as const;

export type EasingName = keyof typeof EASING_CURVES;

export interface ScalarKeyframe {
  frame: number;
  value: number;
  /** Easing applied to the segment starting at this keyframe (default "inOutCubic"). */
  ease?: EasingName;
}

export interface Vec3Keyframe {
  frame: number;
  value: V3;
  ease?: EasingName;
}

/** Evaluate a scalar keyframe track at `frame` with per-segment easing. */
export function animateKeyframes(frame: number, keys: readonly ScalarKeyframe[]): number {
  if (!keys.length) return 0;
  if (keys.length === 1 || frame <= keys[0].frame) return keys[0].value;
  const last = keys[keys.length - 1];
  if (frame >= last.frame) return last.value;

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(1e-6, b.frame - a.frame);
      const u = clamp01((frame - a.frame) / span);
      const fn = EASING_CURVES[a.ease ?? "inOutCubic"];
      return a.value + (b.value - a.value) * fn(u);
    }
  }
  return last.value;
}

/** Smooth Catmull-Rom 3D spline evaluation between p1 and p2 given neighbors p0, p3. */
export function catmullRomV3(p0: V3, p1: V3, p2: V3, p3: V3, t: number): V3 {
  const u = clamp01(t);
  const u2 = u * u;
  const u3 = u2 * u;
  const evalAxis = (v0: number, v1: number, v2: number, v3: number) =>
    0.5 * (2 * v1 + (-v0 + v2) * u + (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 + (-v0 + 3 * v1 - 3 * v2 + v3) * u3);
  return [
    evalAxis(p0[0], p1[0], p2[0], p3[0]),
    evalAxis(p0[1], p1[1], p2[1], p3[1]),
    evalAxis(p0[2], p1[2], p2[2], p3[2]),
  ];
}

/** Evaluate a 3D vector keyframe track at `frame` with optional Catmull-Rom spline smoothing. */
export function animateVec3Keyframes(frame: number, keys: readonly Vec3Keyframe[], smoothSpline = true): V3 {
  if (!keys.length) return [0, 0, 0];
  if (keys.length === 1 || frame <= keys[0].frame) return [...keys[0].value] as V3;
  const last = keys[keys.length - 1];
  if (frame >= last.frame) return [...last.value] as V3;

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(1e-6, b.frame - a.frame);
      const u = clamp01((frame - a.frame) / span);
      const e = EASING_CURVES[a.ease ?? "inOutCubic"](u);
      if (smoothSpline && keys.length >= 3) {
        const p0 = keys[Math.max(0, i - 1)].value;
        const p3 = keys[Math.min(keys.length - 1, i + 2)].value;
        return catmullRomV3(p0, a.value, b.value, p3, e);
      }
      return [
        a.value[0] + (b.value[0] - a.value[0]) * e,
        a.value[1] + (b.value[1] - a.value[1]) * e,
        a.value[2] + (b.value[2] - a.value[2]) * e,
      ];
    }
  }
  return [...last.value] as V3;
}
