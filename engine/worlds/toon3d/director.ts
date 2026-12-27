// Track 4 — Toon3D Director's Acting, Squash-and-Stretch, Pose Blending & Two-Shot Staging.
// 100% deterministic (zero Math.random/Date.now).
import { h1 } from "../../core/random.ts";
import type { Cam, V3 } from "../../core/types.ts";
import type { FaceState, Pose } from "./Character3D.tsx";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smoothstep = (u: number): number => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
const lerpNum = (a: number, b: number, u: number): number => a + (b - a) * u;

export const ACTING_PRESETS = [
  "hostExplain",
  "excitedPoint",
  "shockedGasp",
  "thinkingChin",
  "victoryCheer",
  "facepalm",
  "shrug",
  "dramaticLean",
  "walkingTalk",
  "listeningNod",
  "typingDesk",
  "heroStance",
] as const;

export type ActingPreset = (typeof ACTING_PRESETS)[number];

export interface ActingFrame {
  pose: Pose;
  face: FaceState;
  bodyBounceY: number;
  scaleSquash: V3;
}

/** Deterministic expressive character acting + squash-and-stretch generator for Character3D. */
export function actingAt(preset: ActingPreset, t: number, intensity = 1): ActingFrame {
  const k = Math.max(0, Math.min(1.6, intensity));
  const breath = Math.sin(t * 2.6);
  const talkBeat = Math.sin(t * 5.4);
  const fastBeat = Math.sin(t * 9.5);

  switch (preset) {
    case "hostExplain":
      return {
        pose: {
          headTilt: Math.sin(t * 1.9) * 0.08 * k,
          headNod: Math.sin(t * 4.2) * 0.06 * k,
          headYaw: Math.sin(t * 1.3) * 0.1 * k,
          armL: [24 + talkBeat * 10 * k, 46 + talkBeat * 8 * k],
          armR: [28 - talkBeat * 12 * k, 52 - talkBeat * 8 * k],
          armLFwd: 38,
          armRFwd: 42,
          lean: 2 * k,
        },
        face: { eyes: "open", mouth: "smile", brows: "raised" },
        bodyBounceY: Math.abs(breath) * 0.014 * k,
        scaleSquash: [1 - breath * 0.01 * k, 1 + breath * 0.014 * k, 1 - breath * 0.01 * k],
      };

    case "excitedPoint":
      return {
        pose: {
          headTilt: -0.09 * k,
          headNod: 0.05 * Math.sin(t * 6) * k,
          headYaw: 0.12 * k,
          armL: [16, 28],
          armR: [96 + fastBeat * 8 * k, 14],
          armLFwd: 15,
          armRFwd: 72,
          lean: 6 * k,
        },
        face: { eyes: "wide", mouth: "grin", brows: "raised" },
        bodyBounceY: Math.abs(Math.sin(t * 6.5)) * 0.045 * k,
        scaleSquash: [1 - 0.03 * Math.abs(fastBeat) * k, 1 + 0.045 * Math.abs(fastBeat) * k, 1 - 0.03 * Math.abs(fastBeat) * k],
      };

    case "shockedGasp":
      return {
        pose: {
          headTilt: 0.04 * Math.sin(t * 14) * k,
          headNod: -0.14 * k,
          headYaw: 0,
          armL: [62, 84 + fastBeat * 6 * k],
          armR: [62, 84 - fastBeat * 6 * k],
          armLFwd: 54,
          armRFwd: 54,
          lean: -7 * k,
        },
        face: { eyes: "wide", mouth: "o", brows: "raised" },
        bodyBounceY: 0.03 * k,
        scaleSquash: [0.95, 1.07, 0.95],
      };

    case "thinkingChin":
      return {
        pose: {
          headTilt: 0.14 * k,
          headNod: 0.08 * k,
          headYaw: -0.15 * k,
          armL: [12, 32],
          armR: [54, 108 + breath * 4 * k],
          armLFwd: 20,
          armRFwd: 64,
          lean: 3 * k,
        },
        face: { eyes: "squint", mouth: "flat", brows: "worried" },
        bodyBounceY: breath * 0.008 * k,
        scaleSquash: [1, 1, 1],
      };

    case "victoryCheer": {
      const hop = Math.abs(Math.sin(t * 7.2));
      return {
        pose: {
          headTilt: Math.sin(t * 3.6) * 0.1 * k,
          headNod: -0.12 * k,
          headYaw: 0,
          armL: [138 + hop * 12 * k, 18],
          armR: [138 + hop * 12 * k, 18],
          armLFwd: 22,
          armRFwd: 22,
          lean: -3 * k,
        },
        face: { eyes: "wide", mouth: "grin", brows: "raised" },
        bodyBounceY: hop * 0.14 * k,
        scaleSquash: [1 - hop * 0.06 * k, 1 + hop * 0.09 * k, 1 - hop * 0.06 * k],
      };
    }

    case "facepalm":
      return {
        pose: {
          headTilt: -0.12 * k,
          headNod: 0.24 * k,
          headYaw: 0,
          armL: [8, 14],
          armR: [76, 118],
          armRFwd: 74,
          lean: 5 * k,
        },
        face: { eyes: "closed", mouth: "frown", brows: "worried" },
        bodyBounceY: -0.02 * k,
        scaleSquash: [1.03, 0.96, 1.03],
      };

    case "shrug":
      return {
        pose: {
          headTilt: 0.16 * k,
          headNod: -0.04 * k,
          headYaw: 0.06 * k,
          armL: [52 + breath * 5 * k, 72],
          armR: [52 + breath * 5 * k, 72],
          armLFwd: 28,
          armRFwd: 28,
          lean: -2 * k,
        },
        face: { eyes: "open", mouth: "smirk", brows: "raised" },
        bodyBounceY: 0.015 * k,
        scaleSquash: [1.04, 0.97, 1.04],
      };

    case "dramaticLean":
      return {
        pose: {
          headTilt: -0.07 * k,
          headNod: 0.12 * k,
          headYaw: 0.08 * k,
          armL: [26, 48],
          armR: [34, 56],
          armLFwd: 44,
          armRFwd: 52,
          lean: 11 * k,
        },
        face: { eyes: "squint", mouth: "smirk", brows: "angry" },
        bodyBounceY: breath * 0.01 * k,
        scaleSquash: [1, 1.02, 1],
      };

    case "walkingTalk":
      return {
        pose: {
          walk: t * 2.2 * k,
          headTilt: Math.sin(t * 2.2) * 0.06 * k,
          headNod: Math.sin(t * 4.4) * 0.05 * k,
          headYaw: Math.sin(t * 1.4) * 0.08 * k,
          lean: 4 * k,
        },
        face: { eyes: "open", mouth: "smile", brows: "neutral" },
        bodyBounceY: Math.abs(Math.sin(t * 4.4)) * 0.035 * k,
        scaleSquash: [1, 1 + Math.abs(Math.sin(t * 4.4)) * 0.02 * k, 1],
      };

    case "listeningNod":
      return {
        pose: {
          headTilt: 0.05 * k,
          headNod: Math.sin(t * 3.4) * 0.12 * k,
          headYaw: -0.06 * k,
          armL: [10, 22],
          armR: [10, 22],
          lean: 2 * k,
        },
        face: { eyes: "open", mouth: "smile", brows: "neutral" },
        bodyBounceY: breath * 0.008 * k,
        scaleSquash: [1, 1, 1],
      };

    case "typingDesk":
      return {
        pose: {
          headTilt: Math.sin(t * 2.1) * 0.04 * k,
          headNod: 0.18 * k,
          headYaw: Math.sin(t * 3.8) * 0.05 * k,
          armL: [34, 78 + Math.sin(t * 16) * 8 * k],
          armR: [34, 78 + Math.cos(t * 17) * 8 * k],
          armLFwd: 68,
          armRFwd: 68,
          lean: 6 * k,
        },
        face: { eyes: "squint", mouth: "flat", brows: "neutral" },
        bodyBounceY: 0,
        scaleSquash: [1, 1, 1],
      };

    case "heroStance":
    default:
      return {
        pose: {
          headTilt: -0.05 * k,
          headNod: -0.08 * k,
          headYaw: 0.12 * k,
          armL: [32, 62],
          armR: [32, 62],
          armLFwd: -8,
          armRFwd: -8,
          lean: -3 * k,
        },
        face: { eyes: "squint", mouth: "smirk", brows: "angry" },
        bodyBounceY: breath * 0.012 * k,
        scaleSquash: [1.02, 1.03, 1.02],
      };
  }
}

/** Smooth deterministic interpolation between two Character3D Pose objects. */
export function blendPoses(a: Pose, b: Pose, u: number): Pose {
  const s = smoothstep(u);
  const mixOpt = (va?: number, vb?: number): number | undefined => {
    if (va === undefined && vb === undefined) return undefined;
    return lerpNum(va ?? 0, vb ?? 0, s);
  };
  const mixPair = (va?: [number, number], vb?: [number, number]): [number, number] | undefined => {
    if (!va && !vb) return undefined;
    const p0: [number, number] = va ?? [0, 0];
    const p1: [number, number] = vb ?? [0, 0];
    return [lerpNum(p0[0], p1[0], s), lerpNum(p0[1], p1[1], s)];
  };
  return {
    walk: mixOpt(a.walk, b.walk),
    headTilt: mixOpt(a.headTilt, b.headTilt),
    headNod: mixOpt(a.headNod, b.headNod),
    headYaw: mixOpt(a.headYaw, b.headYaw),
    armL: mixPair(a.armL, b.armL),
    armR: mixPair(a.armR, b.armR),
    armLFwd: mixOpt(a.armLFwd, b.armLFwd),
    armRFwd: mixOpt(a.armRFwd, b.armRFwd),
    lean: mixOpt(a.lean, b.lean),
  };
}

export type TwoShotFocus = "both" | "left" | "right" | "overLeft" | "overRight";

/** Classic cinema two-shot / shot-reverse-shot camera & character yaw staging helper. */
export function stageTwoShot(
  leftPos: V3,
  rightPos: V3,
  focus: TwoShotFocus = "both",
  headHeight = 1.48,
): { cam: Cam; leftYaw: number; rightYaw: number } {
  const midX = (leftPos[0] + rightPos[0]) / 2;
  const midZ = (leftPos[2] + rightPos[2]) / 2;
  const span = Math.max(1.2, Math.hypot(rightPos[0] - leftPos[0], rightPos[2] - leftPos[2]));
  const leftYaw = Math.atan2(rightPos[0] - leftPos[0], rightPos[2] - leftPos[2]) * 0.65;
  const rightYaw = Math.atan2(leftPos[0] - rightPos[0], leftPos[2] - rightPos[2]) * 0.65;

  if (focus === "left") {
    return { cam: { pos: [leftPos[0] + 0.35, headHeight + 0.08, leftPos[2] + 2.3], look: [leftPos[0], headHeight, leftPos[2]], fov: 38 }, leftYaw, rightYaw };
  }
  if (focus === "right") {
    return { cam: { pos: [rightPos[0] - 0.35, headHeight + 0.08, rightPos[2] + 2.3], look: [rightPos[0], headHeight, rightPos[2]], fov: 38 }, leftYaw, rightYaw };
  }
  if (focus === "overLeft") {
    return { cam: { pos: [leftPos[0] - 0.55, headHeight + 0.22, leftPos[2] + 1.15], look: [rightPos[0], headHeight - 0.04, rightPos[2]], fov: 40 }, leftYaw, rightYaw };
  }
  if (focus === "overRight") {
    return { cam: { pos: [rightPos[0] + 0.55, headHeight + 0.22, rightPos[2] + 1.15], look: [leftPos[0], headHeight - 0.04, leftPos[2]], fov: 40 }, leftYaw, rightYaw };
  }
  return {
    cam: { pos: [midX, headHeight + 0.14, midZ + Math.max(3.2, span * 1.9)], look: [midX, headHeight - 0.08, midZ], fov: 44 },
    leftYaw,
    rightYaw,
  };
}

export interface CrowdSlot {
  position: V3;
  yaw: number;
  phase: number;
  scale: number;
}

/** Deterministic non-overlapping semicircular crowd placement helper for Toon3D scenes. */
export function crowdLayout(count: number, center: V3 = [0, 0, -2], radius = 2.8, seed = 17): CrowdSlot[] {
  const n = Math.max(0, Math.floor(count));
  const out: CrowdSlot[] = [];
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5;
    const angle = -Math.PI * 0.42 + u * Math.PI * 0.84;
    const r = radius + (h1(seed + i * 5 + 1) - 0.5) * 0.55;
    const x = center[0] + Math.sin(angle) * r;
    const z = center[2] - Math.cos(angle) * r * 0.65;
    const yaw = Math.atan2(center[0] - x, center[2] + 2 - z);
    out.push({
      position: [x, center[1], z],
      yaw,
      phase: h1(seed + i * 5 + 2) * Math.PI * 2,
      scale: 0.92 + h1(seed + i * 5 + 3) * 0.16,
    });
  }
  return out;
}
