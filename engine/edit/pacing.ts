// VO-driven automatic pacing, beat detection, J-cut/L-cut audio offset calculator, and deterministic speed-ramping.
// 100% deterministic (pure functions, zero Math.random/Date.now).
import type { Word } from "../core/types.ts";
import type { TransitionKind } from "../fx/colorGrade.tsx";

export type PacingStyle = "viralFast" | "documentary" | "animeImpact" | "explainerClean";

export interface DetectedBeat {
  frame: number;
  timeS: number;
  word: string;
  reason: "sentence" | "number" | "emphasis" | "pause";
  strength: number; // 0..1
}

export interface PacingSegment {
  index: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  transition: TransitionKind;
  jumpCutBeats: number[];
  impactFrames: number[];
  pulseFrames: number[];
}

export interface PacingPlan {
  style: PacingStyle;
  fps: number;
  totalFrames: number;
  beats: DetectedBeat[];
  segments: PacingSegment[];
  jumpCutFrames: number[];
  impactFrames: number[];
  pulseFrames: number[];
}

export const PACING_PROFILES: Record<
  PacingStyle,
  {
    targetCutS: number;
    minCutS: number;
    transitions: readonly TransitionKind[];
    useJumpCuts: boolean;
    useImpactFreeze: boolean;
    jCutMs: number;
    lCutMs: number;
  }
> = {
  viralFast: {
    targetCutS: 2.2,
    minCutS: 1.2,
    transitions: ["zoomPunch", "whipLeft", "whipUp", "zoomThrough", "diagonalWipe", "swishBlur"],
    useJumpCuts: true,
    useImpactFreeze: false,
    jCutMs: 180,
    lCutMs: 120,
  },
  documentary: {
    targetCutS: 3.8,
    minCutS: 2.0,
    transitions: ["dissolve", "filmFlash", "lumaDrop", "wipeLeft", "flashBurn", "pageTurn"],
    useJumpCuts: false,
    useImpactFreeze: false,
    jCutMs: 260,
    lCutMs: 220,
  },
  animeImpact: {
    targetCutS: 2.0,
    minCutS: 1.0,
    transitions: ["zoomThrough", "spinWhip", "whipRight", "glitchSlice", "morphScale", "zoomPunch"],
    useJumpCuts: true,
    useImpactFreeze: true,
    jCutMs: 140,
    lCutMs: 80,
  },
  explainerClean: {
    targetCutS: 3.0,
    minCutS: 1.6,
    transitions: ["wipeLeft", "diagonalWipe", "cardFlip", "splitOpen", "shutterBlinds", "dissolve"],
    useJumpCuts: true,
    useImpactFreeze: false,
    jCutMs: 200,
    lCutMs: 150,
  },
};

const NUMBER_RE = /\d|%|\$|₹|€|£/;
const EMPHASIS_RE = /[!?]$|^[A-Z]{2,}$/;
const SENTENCE_END_RE = /[.?!।]$/;

/** Detect high-energy visual beat frames directly from aligned VO `Word[]` timestamps. */
export function detectWordBeats(
  words: readonly Word[],
  fps = 30,
  opts: { pauseThresholdS?: number; minGapFrames?: number } = {},
): DetectedBeat[] {
  const pauseThresholdS = opts.pauseThresholdS ?? 0.28;
  const minGapFrames = opts.minGapFrames ?? Math.round(fps * 0.45);
  const beats: DetectedBeat[] = [];
  let lastFrame = -Infinity;

  for (let i = 0; i < words.length; i++) {
    const [raw, onsetS] = words[i];
    const frame = Math.max(0, Math.round(onsetS * fps));
    const prev = i > 0 ? words[i - 1] : null;
    const gap = prev ? onsetS - prev[2] : 0;

    let reason: DetectedBeat["reason"] | null = null;
    let strength = 0;

    if (EMPHASIS_RE.test(raw)) {
      reason = "emphasis";
      strength = 0.95;
    } else if (NUMBER_RE.test(raw)) {
      reason = "number";
      strength = 0.85;
    } else if (prev && gap >= pauseThresholdS) {
      reason = "pause";
      strength = 0.78;
    } else if (prev && SENTENCE_END_RE.test(prev[0])) {
      reason = "sentence";
      strength = 0.7;
    }

    if (reason && frame - lastFrame >= minGapFrames) {
      beats.push({ frame, timeS: onsetS, word: raw, reason, strength });
      lastFrame = frame;
    }
  }
  return beats;
}

/** Generate a complete deterministic Shorts pacing plan (cuts, transitions, jump-cuts, impacts, pulses) from VO words. */
export function buildPacingPlan(
  words: readonly Word[],
  totalDurationS: number,
  fps = 30,
  style: PacingStyle = "viralFast",
): PacingPlan {
  const profile = PACING_PROFILES[style];
  const totalFrames = Math.max(1, Math.round(totalDurationS * fps));
  const beats = detectWordBeats(words, fps);
  const targetFrames = Math.max(15, Math.round(profile.targetCutS * fps));
  const minCutFrames = Math.max(12, Math.round(profile.minCutS * fps));

  const cutPoints: number[] = [0];
  let cursor = 0;
  while (cursor + targetFrames < totalFrames - Math.round(minCutFrames * 0.5)) {
    const ideal = cursor + targetFrames;
    // Snap to nearest detected word beat within ±40% of target window for musical/speech-locked cuts
    const window = Math.round(targetFrames * 0.4);
    let chosen = ideal;
    let bestScore = Infinity;
    for (const b of beats) {
      const dist = Math.abs(b.frame - ideal);
      if (dist <= window && b.frame - cursor >= minCutFrames && totalFrames - b.frame >= minCutFrames) {
        const score = dist / Math.max(0.2, b.strength);
        if (score < bestScore) {
          bestScore = score;
          chosen = b.frame;
        }
      }
    }
    cutPoints.push(chosen);
    cursor = chosen;
  }
  cutPoints.push(totalFrames);

  const jumpCutFrames = profile.useJumpCuts
    ? beats.filter((b) => b.reason === "pause" || b.reason === "number").map((b) => b.frame)
    : [];
  const impactFrames = profile.useImpactFreeze
    ? beats.filter((b) => b.reason === "emphasis").map((b) => b.frame)
    : [];
  const pulseFrames = beats.filter((b) => b.strength >= 0.78).map((b) => b.frame);

  const segments: PacingSegment[] = [];
  for (let i = 0; i < cutPoints.length - 1; i++) {
    const startFrame = cutPoints[i];
    const endFrame = cutPoints[i + 1];
    segments.push({
      index: i,
      startFrame,
      endFrame,
      durationInFrames: Math.max(1, endFrame - startFrame),
      transition: i === 0 ? "dissolve" : profile.transitions[(i - 1) % profile.transitions.length],
      jumpCutBeats: jumpCutFrames.filter((f) => f > startFrame && f < endFrame),
      impactFrames: impactFrames.filter((f) => f >= startFrame && f < endFrame),
      pulseFrames: pulseFrames.filter((f) => f >= startFrame && f < endFrame),
    });
  }

  return {
    style,
    fps,
    totalFrames,
    beats,
    segments,
    jumpCutFrames,
    impactFrames,
    pulseFrames,
  };
}

export interface JLCutSlot {
  id: string;
  videoFrom: number;
  videoDuration: number;
  audioFrom: number;
  audioDuration: number;
  cutType: "straight" | "jCut" | "lCut" | "jlCut";
}

/** Compute cinema J-Cut (audio leads video) and L-Cut (audio trails video) frame offsets cleanly. */
export function computeJLCutOffsets(
  clips: readonly { id: string; durationInFrames: number; cutType?: "straight" | "jCut" | "lCut" | "jlCut" }[],
  fps = 30,
  audioLeadMs = 200,
  audioTrailMs = 160,
): JLCutSlot[] {
  const leadF = Math.max(0, Math.round((audioLeadMs / 1000) * fps));
  const trailF = Math.max(0, Math.round((audioTrailMs / 1000) * fps));
  const out: JLCutSlot[] = [];
  let cursor = 0;

  for (let i = 0; i < clips.length; i++) {
    const c = clips[i];
    const dur = Math.max(1, Math.round(c.durationInFrames));
    const cutType = c.cutType ?? (i === 0 ? "lCut" : i === clips.length - 1 ? "jCut" : "jlCut");
    const pre = (cutType === "jCut" || cutType === "jlCut") && i > 0 ? Math.min(leadF, cursor) : 0;
    const post = (cutType === "lCut" || cutType === "jlCut") && i < clips.length - 1 ? trailF : 0;

    out.push({
      id: c.id,
      videoFrom: cursor,
      videoDuration: dur,
      audioFrom: cursor - pre,
      audioDuration: dur + pre + post,
      cutType,
    });
    cursor += dur;
  }
  return out;
}

export interface SpeedRampSegment {
  fromFrame: number;
  toFrame: number;
  speed: number; // e.g. 0.25 for 4x slow-mo, 2.0 for 2x fast-forward
}

/**
 * Deterministic time-remapping integrator for smooth slow-mo / speed-whip ramps.
 * Returns the remapped continuous time `t` in seconds at `frame`.
 */
export function speedRampTime(frame: number, fps = 30, segments: readonly SpeedRampSegment[] = []): number {
  const fMax = Math.max(0, Math.floor(frame));
  const frac = Math.max(0, frame - fMax);
  const speedAt = (f: number): number => {
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (f >= s.fromFrame && f < s.toFrame) {
        // 3-frame smooth ramp-in / ramp-out at segment edges so velocity never snaps harshly
        const span = Math.max(1, s.toFrame - s.fromFrame);
        const edge = Math.min(3, span * 0.25);
        const uIn = edge > 0 ? Math.min(1, (f - s.fromFrame) / edge) : 1;
        const uOut = edge > 0 ? Math.min(1, (s.toFrame - f) / edge) : 1;
        const blend = Math.min(uIn, uOut);
        const smoothBlend = blend * blend * (3 - 2 * blend);
        return 1 + (Math.max(0.05, s.speed) - 1) * smoothBlend;
      }
    }
    return 1;
  };

  let acc = 0;
  for (let f = 0; f < fMax; f++) {
    acc += speedAt(f) / fps;
  }
  if (frac > 0) acc += (speedAt(fMax) * frac) / fps;
  return acc;
}

export interface PacingAuditReport {
  score: number; // 0..100 retention health score
  avgCutS: number;
  hookDurationS: number;
  warnings: string[];
  passed: boolean;
}

/** Automated Shorts retention auditor: checks hook speed, dead zones (>4.5s), and transition fatigue. */
export function auditPacingHealth(plan: PacingPlan): PacingAuditReport {
  const warnings: string[] = [];
  let score = 100;
  const fps = Math.max(1, plan.fps);
  const segs = plan.segments;
  const hookDurationS = segs[0] ? segs[0].durationInFrames / fps : 0;
  const avgCutS = segs.length > 0 ? plan.totalFrames / fps / segs.length : 0;

  if (hookDurationS > 2.8 && plan.style !== "documentary") {
    warnings.push(`Hook segment is ${hookDurationS.toFixed(2)}s (>2.8s); add a jump-cut or visual change earlier.`);
    score -= 15;
  }

  for (const s of segs) {
    const durS = s.durationInFrames / fps;
    const hasInternalEnergy = s.jumpCutBeats.length > 0 || s.impactFrames.length > 0 || s.pulseFrames.length > 0;
    if (durS > 4.5 && !hasInternalEnergy) {
      warnings.push(`Dead zone on segment #${s.index} (${durS.toFixed(2)}s with zero cuts/pulses).`);
      score -= 18;
    }
  }

  for (let i = 2; i < segs.length; i++) {
    if (segs[i].transition === segs[i - 1].transition && segs[i].transition === segs[i - 2].transition) {
      warnings.push(`Transition fatigue: "${segs[i].transition}" repeated 3x in a row at segment #${i}.`);
      score -= 12;
      break;
    }
  }

  score = Math.max(0, Math.min(100, score));
  return {
    score,
    avgCutS: Number(avgCutS.toFixed(2)),
    hookDurationS: Number(hookDurationS.toFixed(2)),
    warnings,
    passed: score >= 75,
  };
}
