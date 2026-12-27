// Studio-grade Shorts editing & cut primitives:
// JumpCutZoom, ImpactFreeze, BeatPulse, CutReel (auto-overlap sequencer), PunchCrop2D, MatchCutAnchor.
// 100% deterministic (frame-driven, zero Math.random/Date.now).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { h1 } from "../core/random.ts";
import { CLAMP, MOTION_THEME } from "../core/safeZones.ts";
import { SceneTransition, SpeedLines, type TransitionKind } from "../fx/colorGrade.tsx";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);
const easeOutBack = (u: number): number => {
  const x = clamp01(u);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export interface JumpCutZoomProps {
  /** Frame numbers where the jump-cut zoom toggles or punches. */
  beats: readonly number[];
  /** Scale multiplier on zoomed beats (default 1.09). */
  zoomScale?: number;
  /** Mode: "toggle" alternates 1.0 <-> zoomScale on each beat; "punch" snaps in and decays over holdFrames. */
  mode?: "toggle" | "punch";
  /** Hold + settle duration in frames when mode="punch" (default 14). */
  holdFrames?: number;
  /** Subtle horizontal pan alternating left/right in px on zoomed beats (default 14). */
  alternatePanPx?: number;
  /** Zoom anchor [0..1, 0..1] (default [0.5, 0.36] for head/face). */
  focalPoint?: readonly [number, number];
  /** Slight rotation nudge in degrees on zoomed beats (default 0.6). */
  microTiltDeg?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/** Deterministic talking-head / 3D host jump-cut punch-in for high Shorts retention. */
export const JumpCutZoom: React.FC<JumpCutZoomProps> = ({
  beats,
  zoomScale = 1.09,
  mode = "toggle",
  holdFrames = 14,
  alternatePanPx = 14,
  focalPoint = [0.5, 0.36],
  microTiltDeg = 0.6,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  let scale = 1;
  let tx = 0;
  let rot = 0;

  if (mode === "toggle") {
    let passed = 0;
    for (let i = 0; i < beats.length; i++) {
      if (frame >= beats[i]) passed++;
    }
    if (passed % 2 === 1) {
      const side = Math.floor(passed / 2) % 2 === 0 ? 1 : -1;
      scale = zoomScale;
      tx = side * alternatePanPx;
      rot = side * microTiltDeg;
    }
  } else {
    for (let i = beats.length - 1; i >= 0; i--) {
      const age = frame - beats[i];
      if (age >= 0 && age < holdFrames) {
        const u = age / Math.max(1, holdFrames);
        const env = u < 0.2 ? easeOutQuint(u / 0.2) : 1 - easeOutQuint((u - 0.2) / 0.8);
        const side = i % 2 === 0 ? 1 : -1;
        scale = 1 + (zoomScale - 1) * env;
        tx = side * alternatePanPx * env;
        rot = side * microTiltDeg * env;
        break;
      }
    }
  }

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        transformOrigin: `${(focalPoint[0] * 100).toFixed(1)}% ${(focalPoint[1] * 100).toFixed(1)}%`,
        transform: `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export type ImpactFreezeMode = "bwContrast" | "crimson" | "invert" | "warmNoir";

export interface ImpactFreezeProps {
  /** Frame when impact hits. */
  atFrame: number;
  /** Duration of impact treatment in frames (default 14). */
  dur?: number;
  /** Visual styling during the impact beat. */
  mode?: ImpactFreezeMode;
  /** Scale punch during impact (default 1.07). */
  zoom?: number;
  /** Dramatic Dutch tilt in degrees (default -2.2). */
  tiltDeg?: number;
  /** Optional bold stamp text displayed during the impact window. */
  label?: string;
  /** Accent color for stamp / border (default #ffd23f). */
  accentColor?: string;
  /** Trigger 2-frame white flash at impact start (default true). */
  flash?: boolean;
  /** Layer radial speed lines during impact (default true). */
  speedLines?: boolean;
  /** Micro camera shake intensity in px (default 10). */
  shakePx?: number;
  children: React.ReactNode;
}

/** Dramatic anime/documentary impact cut (high-contrast punch, micro-shake, speed lines, optional stamp). */
export const ImpactFreeze: React.FC<ImpactFreezeProps> = ({
  atFrame,
  dur = 14,
  mode = "bwContrast",
  zoom = 1.07,
  tiltDeg = -2.2,
  label,
  accentColor = "#ffd23f",
  flash = true,
  speedLines = true,
  shakePx = 10,
  children,
}) => {
  const frame = useCurrentFrame();
  const age = frame - atFrame;
  const active = age >= 0 && age < dur;
  if (!active) return <AbsoluteFill>{children}</AbsoluteFill>;

  const u = age / Math.max(1, dur);
  const decay = Math.pow(1 - u, 1.8);
  const sx = (h1(frame * 17 + 3) - 0.5) * 2 * shakePx * decay;
  const sy = (h1(frame * 29 + 11) - 0.5) * 2 * shakePx * decay;
  const sc = 1 + (zoom - 1) * (u < 0.18 ? easeOutBack(u / 0.18) : 1 - (u - 0.18) * 0.25);
  const rot = tiltDeg * (1 - u * 0.25);

  const filterMap: Record<ImpactFreezeMode, string> = {
    bwContrast: "grayscale(1) contrast(1.85) brightness(1.08)",
    crimson: "grayscale(0.7) contrast(1.55) sepia(0.5) hue-rotate(-48deg) saturate(2.6)",
    invert: "invert(0.92) contrast(1.6)",
    warmNoir: "sepia(0.45) contrast(1.5) brightness(0.94)",
  };

  const flashOp = flash && age < 4 ? (1 - age / 4) * 0.55 : 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#06080d" }}>
      <AbsoluteFill
        style={{
          filter: filterMap[mode],
          transform: `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        }}
      >
        {children}
      </AbsoluteFill>
      {speedLines && <SpeedLines count={34} color={mode === "crimson" ? "rgba(255,90,95,0.55)" : "rgba(255,255,255,0.52)"} opacity={0.75 * (1 - u * 0.35)} />}
      {label ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "24%",
            transform: `translate(-50%, -50%) rotate(${(-tiltDeg * 1.4).toFixed(1)}deg) scale(${(0.85 + 0.2 * easeOutBack(Math.min(1, u * 4))).toFixed(3)})`,
            padding: "14px 34px",
            borderRadius: 16,
            border: `4px solid ${accentColor}`,
            background: "rgba(10, 12, 18, 0.88)",
            color: accentColor,
            fontFamily: MOTION_THEME.font,
            fontWeight: 900,
            fontSize: 58,
            letterSpacing: 3,
            textTransform: "uppercase",
            boxShadow: `0 18px 44px rgba(0,0,0,0.7), 0 0 28px ${accentColor}55`,
            pointerEvents: "none",
          }}
        >
          {label}
        </div>
      ) : null}
      {flashOp > 0.01 && <AbsoluteFill style={{ pointerEvents: "none", background: "#ffffff", opacity: flashOp }} />}
    </AbsoluteFill>
  );
};

export interface BeatPulseProps {
  /** Frame numbers to pulse on. */
  atFrames: readonly number[];
  /** Pulse decay duration in frames (default 8). */
  dur?: number;
  /** Subtle scale bump on each hit (default 0.032). */
  scaleBump?: number;
  /** Optional tint flash color (default "#fff6e5"). */
  flashColor?: string;
  /** Peak flash opacity (default 0.18). */
  flashOpacity?: number;
  children: React.ReactNode;
}

/** Multi-beat rhythmic scale + flash pulse wrapper synced to VO or music hits. */
export const BeatPulse: React.FC<BeatPulseProps> = ({
  atFrames,
  dur = 8,
  scaleBump = 0.032,
  flashColor = "#fff6e5",
  flashOpacity = 0.18,
  children,
}) => {
  const frame = useCurrentFrame();
  let energy = 0;
  for (let i = 0; i < atFrames.length; i++) {
    const age = frame - atFrames[i];
    if (age >= 0 && age < dur) {
      const e = Math.pow(1 - age / dur, 2.2);
      if (e > energy) energy = e;
    }
  }
  const sc = 1 + scaleBump * energy;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: energy > 0.002 ? `scale(${sc.toFixed(4)})` : undefined }}>
        {children}
      </AbsoluteFill>
      {energy * flashOpacity > 0.004 && (
        <AbsoluteFill style={{ pointerEvents: "none", background: flashColor, opacity: energy * flashOpacity }} />
      )}
    </AbsoluteFill>
  );
};

export interface CutReelClip {
  id: string;
  /** Visible nominal duration of this clip in frames (before overlap extension). */
  durationInFrames: number;
  /** Transition style into/out of this clip (default "dissolve"). */
  transition?: TransitionKind;
  /** Entry transition frames (default 8, 0 on first clip if omitted). */
  inFrames?: number;
  /** Exit transition frames (default 6, 0 on last clip if omitted). */
  outFrames?: number;
  /** Overlap frames with the previous clip (default 4 on clips after index 0). */
  overlapFrames?: number;
  /** Gentle push scale during hold (default 0.025). */
  pushScale?: number;
  /** Optional focal point [0..1, 0..1] for zoom/iris transitions. */
  focalPoint?: readonly [number, number];
  /** Optional edge glow color for wipes/splits. */
  edgeGlow?: string;
  /** Render function receiving clip-local timing metadata. */
  render: (ctx: { clipIndex: number; from: number; durationInFrames: number }) => React.ReactNode;
}

export interface ComputedCutClip {
  id: string;
  from: number;
  durationInFrames: number;
  inFrames: number;
  outFrames: number;
  transition: TransitionKind;
  pushScale: number;
}

/** Pure layout calculator for CutReel: guarantees zero black-frame gaps and clean transition overlaps. */
export function computeCutReelLayout(clips: readonly Pick<CutReelClip, "id" | "durationInFrames" | "transition" | "inFrames" | "outFrames" | "overlapFrames" | "pushScale">[]): {
  clips: ComputedCutClip[];
  totalFrames: number;
} {
  const out: ComputedCutClip[] = [];
  let cursor = 0;

  for (let i = 0; i < clips.length; i++) {
    const c = clips[i];
    const isFirst = i === 0;
    const isLast = i === clips.length - 1;
    const nominal = Math.max(1, Math.round(c.durationInFrames));
    const overlapPrev = isFirst ? 0 : Math.min(Math.floor(nominal / 2), Math.max(0, Math.round(c.overlapFrames ?? 4)));
    const nextOverlap = isLast
      ? 0
      : Math.min(Math.floor(Math.max(1, clips[i + 1].durationInFrames) / 2), Math.max(0, Math.round(clips[i + 1].overlapFrames ?? 4)));

    const from = Math.max(0, cursor - overlapPrev);
    const seqDur = nominal + overlapPrev + nextOverlap;
    const inFrames = c.inFrames ?? (isFirst ? 6 : Math.max(6, overlapPrev * 2));
    const outFrames = c.outFrames ?? (isLast ? 0 : Math.max(6, nextOverlap * 2));

    out.push({
      id: c.id,
      from,
      durationInFrames: seqDur,
      inFrames,
      outFrames,
      transition: c.transition ?? "dissolve",
      pushScale: c.pushScale ?? 0.025,
    });
    cursor += nominal;
  }

  return { clips: out, totalFrames: cursor };
}

/** Declarative auto-overlap sequence orchestrator — eliminates manual off-by-one Sequence math. */
export const CutReel: React.FC<{ clips: readonly CutReelClip[]; backgroundColor?: string }> = ({
  clips,
  backgroundColor = "#0a101a",
}) => {
  const layout = computeCutReelLayout(clips);
  return (
    <AbsoluteFill style={{ backgroundColor }}>
      {layout.clips.map((slot, i) => {
        const src = clips[i];
        return (
          <Sequence key={slot.id} from={slot.from} durationInFrames={slot.durationInFrames}>
            <SceneTransition
              kind={slot.transition}
              durationInFrames={slot.durationInFrames}
              inFrames={slot.inFrames}
              outFrames={slot.outFrames}
              pushScale={slot.pushScale}
              focalPoint={src.focalPoint}
              edgeGlow={src.edgeGlow}
            >
              {src.render({ clipIndex: i, from: slot.from, durationInFrames: slot.durationInFrames })}
            </SceneTransition>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export interface PunchCrop2DProps {
  /** Frame when the inset box snaps open to full-bleed (default 18). */
  expandAtFrame?: number;
  /** Initial inset percentage [top, right, bottom, left] (default [14, 9, 14, 9]). */
  insetPct?: readonly [number, number, number, number];
  /** Corner radius in inset state (default 36). */
  borderRadius?: number;
  /** Optional border accent color (default "rgba(255,255,255,0.22)"). */
  borderColor?: string;
  children: React.ReactNode;
}

/** Editorial spotlight frame-within-frame that snaps open to full 9:16 on beat hit. */
export const PunchCrop2D: React.FC<PunchCrop2DProps> = ({
  expandAtFrame = 18,
  insetPct = [14, 9, 14, 9],
  borderRadius = 36,
  borderColor = "rgba(255,255,255,0.22)",
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: Math.max(0, frame - expandAtFrame),
    fps,
    config: { damping: 18, stiffness: 170, mass: 0.7 },
  });
  const k = 1 - clamp01(p);
  const top = insetPct[0] * k;
  const right = insetPct[1] * k;
  const bottom = insetPct[2] * k;
  const left = insetPct[3] * k;
  const rad = borderRadius * k;

  return (
    <AbsoluteFill
      style={{
        clipPath: `inset(${top.toFixed(2)}% ${right.toFixed(2)}% ${bottom.toFixed(2)}% ${left.toFixed(2)}% round ${rad.toFixed(1)}px)`,
        boxShadow: k > 0.05 ? `inset 0 0 0 ${(2.5 * k).toFixed(1)}px ${borderColor}` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export interface MatchCutAnchorProps {
  /** Starting anchor [0..1, 0..1] (e.g. where subject sat in previous shot). */
  fromFocal: readonly [number, number];
  /** Target anchor [0..1, 0..1] (default [0.5, 0.5]). */
  toFocal?: readonly [number, number];
  /** Starting scale (default 1.24). */
  fromScale?: number;
  /** Ending scale (default 1.0). */
  toScale?: number;
  /** Starting rotation in degrees (default -4). */
  fromRotDeg?: number;
  /** Duration of the handoff settle in frames (default 12). */
  durFrames?: number;
  children: React.ReactNode;
}

/** Smooth match-cut focal-point & scale handoff between consecutive visual beats. */
export const MatchCutAnchor: React.FC<MatchCutAnchorProps> = ({
  fromFocal,
  toFocal = [0.5, 0.5],
  fromScale = 1.24,
  toScale = 1.0,
  fromRotDeg = -4,
  durFrames = 12,
  children,
}) => {
  const frame = useCurrentFrame();
  const u = easeOutQuint(interpolate(frame, [0, Math.max(1, durFrames)], [0, 1], CLAMP));
  const fx = fromFocal[0] + (toFocal[0] - fromFocal[0]) * u;
  const fy = fromFocal[1] + (toFocal[1] - fromFocal[1]) * u;
  const sc = fromScale + (toScale - fromScale) * u;
  const rot = fromRotDeg * (1 - u);

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        transformOrigin: `${(fx * 100).toFixed(1)}% ${(fy * 100).toFixed(1)}%`,
        transform: `scale(${sc.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export type PipCorner = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

export interface PictureInPicture2DProps {
  corner?: PipCorner;
  widthPct?: number;
  heightPct?: number;
  marginPx?: number;
  borderRadius?: number;
  accentColor?: string;
  pulseActive?: boolean;
  label?: string;
  enterFrame?: number;
  children: React.ReactNode;
}

/** Safe-zone aware floating Picture-in-Picture overlay with spring entrance and active speaker ring. */
export const PictureInPicture2D: React.FC<PictureInPicture2DProps> = ({
  corner = "bottomRight",
  widthPct = 35,
  heightPct = 22,
  marginPx = 36,
  borderRadius = 26,
  accentColor = "#ffd23f",
  pulseActive = false,
  label,
  enterFrame = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: Math.max(0, frame - enterFrame),
    fps,
    config: { damping: 16, stiffness: 175, mass: 0.7 },
  });
  const pos: React.CSSProperties = {
    top: corner.startsWith("top") ? marginPx + 84 : undefined,
    bottom: corner.startsWith("bottom") ? marginPx + 180 : undefined,
    left: corner.endsWith("Left") ? marginPx : undefined,
    right: corner.endsWith("Right") ? marginPx : undefined,
  };
  const ringGlow = pulseActive ? 14 + Math.sin(frame * 0.45) * 6 : 0;

  return (
    <div
      style={{
        position: "absolute",
        ...pos,
        width: `${widthPct}%`,
        height: `${heightPct}%`,
        borderRadius,
        overflow: "hidden",
        transform: `scale(${(0.76 + 0.24 * p).toFixed(4)}) translateY(${((1 - p) * 24).toFixed(1)}px)`,
        opacity: clamp01(p * 1.2),
        border: `3px solid ${accentColor}`,
        boxShadow: `0 22px 48px rgba(0,0,0,0.68), 0 0 ${ringGlow.toFixed(1)}px ${accentColor}99`,
        background: "#0b0f18",
        zIndex: 20,
      }}
    >
      {children}
      {label ? (
        <div
          style={{
            position: "absolute",
            left: 12,
            bottom: 12,
            padding: "4px 12px",
            borderRadius: 999,
            background: "rgba(10, 12, 18, 0.86)",
            color: "#ffffff",
            fontFamily: MOTION_THEME.font,
            fontWeight: 800,
            fontSize: 18,
            letterSpacing: 0.6,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};

export interface SplitWipeReveal2DProps {
  before: React.ReactNode;
  after: React.ReactNode;
  startFrame?: number;
  durFrames?: number;
  orientation?: "horizontal" | "vertical";
  beforeLabel?: string;
  afterLabel?: string;
  accentColor?: string;
}

/** Animated Before-vs-After comparison slider wipe with glowing handle and labels. */
export const SplitWipeReveal2D: React.FC<SplitWipeReveal2DProps> = ({
  before,
  after,
  startFrame = 8,
  durFrames = 26,
  orientation = "horizontal",
  beforeLabel,
  afterLabel,
  accentColor = "#ffd23f",
}) => {
  const frame = useCurrentFrame();
  const u = easeOutQuint(interpolate(frame, [startFrame, startFrame + Math.max(1, durFrames)], [0, 1], CLAMP));
  const pct = (u * 100).toFixed(2);
  const clip = orientation === "horizontal" ? `inset(0% ${(100 - u * 100).toFixed(2)}% 0% 0%)` : `inset(0% 0% ${(100 - u * 100).toFixed(2)}% 0%)`;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill>{before}</AbsoluteFill>
      <AbsoluteFill style={{ clipPath: clip }}>{after}</AbsoluteFill>
      <div
        style={{
          position: "absolute",
          ...(orientation === "horizontal"
            ? { top: 0, bottom: 0, left: `calc(${pct}% - 2px)`, width: 4 }
            : { left: 0, right: 0, top: `calc(${pct}% - 2px)`, height: 4 }),
          background: accentColor,
          boxShadow: `0 0 20px ${accentColor}, 0 0 8px #ffffff`,
          pointerEvents: "none",
        }}
      />
      {beforeLabel ? (
        <div
          style={{
            position: "absolute",
            right: 28,
            top: 130,
            padding: "8px 18px",
            borderRadius: 999,
            background: "rgba(12, 15, 22, 0.85)",
            border: "1px solid rgba(255,255,255,0.22)",
            color: "#d4dce8",
            fontFamily: MOTION_THEME.font,
            fontWeight: 800,
            fontSize: 22,
          }}
        >
          {beforeLabel}
        </div>
      ) : null}
      {afterLabel ? (
        <div
          style={{
            position: "absolute",
            left: 28,
            top: 130,
            padding: "8px 18px",
            borderRadius: 999,
            background: "rgba(12, 15, 22, 0.88)",
            border: `2px solid ${accentColor}`,
            color: accentColor,
            fontFamily: MOTION_THEME.font,
            fontWeight: 800,
            fontSize: 22,
          }}
        >
          {afterLabel}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export interface TraumaEvent {
  atFrame: number;
  dur?: number;
  intensity?: number; // px amplitude (default 14)
}

/** Deterministic 2D trauma-based camera shake wrapper for bass drops, hits, and reveals. */
export const CameraShake2D: React.FC<{ traumas: readonly TraumaEvent[]; children: React.ReactNode }> = ({ traumas, children }) => {
  const frame = useCurrentFrame();
  let amp = 0;
  for (let i = 0; i < traumas.length; i++) {
    const tr = traumas[i];
    const dur = Math.max(1, tr.dur ?? 10);
    const age = frame - tr.atFrame;
    if (age >= 0 && age < dur) {
      const decay = Math.pow(1 - age / dur, 2);
      const a = (tr.intensity ?? 14) * decay;
      if (a > amp) amp = a;
    }
  }
  if (amp < 0.15) return <AbsoluteFill>{children}</AbsoluteFill>;
  const sx = (h1(frame * 41 + 5) - 0.5) * 2 * amp;
  const sy = (h1(frame * 53 + 17) - 0.5) * 2 * amp;
  const rot = (h1(frame * 67 + 29) - 0.5) * 2 * (amp * 0.08);
  const scale = 1 + amp * 0.0025;

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        transform: `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const TRANSITION_PAIR_KINDS = [
  "pushLeft",
  "pushRight",
  "pushUp",
  "pushDown",
  "whipSwapLeft",
  "whipSwapRight",
  "zoomSeamless",
  "curtainReveal",
  "irisReveal",
  "slideOver",
  "cubeRotate",
] as const;

export type TransitionPairKind = (typeof TRANSITION_PAIR_KINDS)[number];

export interface TransitionPairLayerState {
  txPct: number;
  tyPct: number;
  scale: number;
  rotYDeg: number;
  skewXDeg: number;
  opacity: number;
  blurPx: number;
  clipPath?: string;
}

/** Pure dual-clip lockstep transition math for TransitionPair (outgoing A + incoming B move together). */
export function computeTransitionPairState(
  kind: TransitionPairKind,
  progress: number,
  focalPoint: readonly [number, number] = [0.5, 0.5],
): { out: TransitionPairLayerState; inc: TransitionPairLayerState; seamPct?: number } {
  const u = clamp01(progress);
  const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const vel = Math.sin(Math.PI * u); // peaks at midpoint u=0.5

  const base = (): TransitionPairLayerState => ({
    txPct: 0,
    tyPct: 0,
    scale: 1,
    rotYDeg: 0,
    skewXDeg: 0,
    opacity: 1,
    blurPx: 0,
  });
  const out = base();
  const inc = base();
  let seamPct: number | undefined;

  if (kind === "pushLeft") {
    out.txPct = -e * 100;
    inc.txPct = (1 - e) * 100;
    out.blurPx = vel * 4;
    inc.blurPx = vel * 4;
    seamPct = (1 - e) * 100;
  } else if (kind === "pushRight") {
    out.txPct = e * 100;
    inc.txPct = -(1 - e) * 100;
    out.blurPx = vel * 4;
    inc.blurPx = vel * 4;
    seamPct = e * 100;
  } else if (kind === "pushUp") {
    out.tyPct = -e * 100;
    inc.tyPct = (1 - e) * 100;
    out.blurPx = vel * 4;
    inc.blurPx = vel * 4;
    seamPct = (1 - e) * 100;
  } else if (kind === "pushDown") {
    out.tyPct = e * 100;
    inc.tyPct = -(1 - e) * 100;
    out.blurPx = vel * 4;
    inc.blurPx = vel * 4;
    seamPct = e * 100;
  } else if (kind === "whipSwapLeft") {
    out.txPct = -e * 105;
    inc.txPct = (1 - e) * 105;
    out.skewXDeg = -vel * 10;
    inc.skewXDeg = -vel * 10;
    out.blurPx = vel * 10;
    inc.blurPx = vel * 10;
  } else if (kind === "whipSwapRight") {
    out.txPct = e * 105;
    inc.txPct = -(1 - e) * 105;
    out.skewXDeg = vel * 10;
    inc.skewXDeg = vel * 10;
    out.blurPx = vel * 10;
    inc.blurPx = vel * 10;
  } else if (kind === "zoomSeamless") {
    out.scale = 1 + e * 0.55;
    out.opacity = clamp01(1 - e * 1.35);
    out.blurPx = vel * 8;
    inc.scale = 0.72 + e * 0.28;
    inc.opacity = clamp01(e * 1.35);
    inc.blurPx = vel * 6;
  } else if (kind === "curtainReveal") {
    const open = e * 50;
    out.clipPath = `inset(${open.toFixed(2)}% 0% ${open.toFixed(2)}% 0%)`;
    out.opacity = clamp01(1 - e * 1.15);
    inc.scale = 1.06 - e * 0.06;
  } else if (kind === "irisReveal") {
    const r = e * 130;
    inc.clipPath = `circle(${r.toFixed(2)}% at ${(focalPoint[0] * 100).toFixed(1)}% ${(focalPoint[1] * 100).toFixed(1)}%)`;
    out.scale = 1 + e * 0.05;
  } else if (kind === "slideOver") {
    inc.txPct = (1 - e) * 100;
    out.scale = 1 - e * 0.06;
    out.opacity = 1 - e * 0.35;
    seamPct = (1 - e) * 100;
  } else if (kind === "cubeRotate") {
    out.rotYDeg = -e * 90;
    out.txPct = -e * 50;
    out.opacity = clamp01(1 - Math.max(0, (e - 0.45) * 2.2));
    inc.rotYDeg = (1 - e) * 90;
    inc.txPct = (1 - e) * 50;
    inc.opacity = clamp01(e * 2.0);
  }

  for (const s of [out, inc]) {
    s.txPct += 0;
    s.tyPct += 0;
    s.rotYDeg += 0;
    s.skewXDeg += 0;
  }
  return { out, inc, seamPct };
}

export interface TransitionPairProps {
  from: React.ReactNode;
  to: React.ReactNode;
  /** Frame where the cross-transition starts. */
  atFrame: number;
  /** Duration of the lockstep transition in frames (default 12). */
  durFrames?: number;
  kind?: TransitionPairKind;
  focalPoint?: readonly [number, number];
  edgeGlow?: string;
}

/** True dual-clip lockstep cross-transition (outgoing A and incoming B move simultaneously with zero gap). */
export const TransitionPair: React.FC<TransitionPairProps> = ({
  from,
  to,
  atFrame,
  durFrames = 12,
  kind = "pushLeft",
  focalPoint = [0.5, 0.5],
  edgeGlow,
}) => {
  const frame = useCurrentFrame();
  if (frame < atFrame) return <AbsoluteFill>{from}</AbsoluteFill>;
  if (frame >= atFrame + durFrames) return <AbsoluteFill>{to}</AbsoluteFill>;

  const u = (frame - atFrame) / Math.max(1, durFrames);
  const { out, inc, seamPct } = computeTransitionPairState(kind, u, focalPoint);

  const layerStyle = (s: TransitionPairLayerState): React.CSSProperties => ({
    overflow: "hidden",
    opacity: s.opacity,
    clipPath: s.clipPath,
    transformOrigin: `${(focalPoint[0] * 100).toFixed(1)}% ${(focalPoint[1] * 100).toFixed(1)}%`,
    transform: [
      s.rotYDeg !== 0 ? `perspective(1400px) rotateY(${s.rotYDeg.toFixed(2)}deg)` : "",
      `translate3d(${s.txPct.toFixed(2)}%, ${s.tyPct.toFixed(2)}%, 0)`,
      `scale(${s.scale.toFixed(4)})`,
      s.skewXDeg !== 0 ? `skewX(${s.skewXDeg.toFixed(2)}deg)` : "",
    ]
      .filter(Boolean)
      .join(" "),
    filter: s.blurPx > 0.3 ? `blur(${s.blurPx.toFixed(1)}px)` : undefined,
  });

  const isVertical = kind === "pushUp" || kind === "pushDown";
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#06080f" }}>
      <AbsoluteFill style={layerStyle(out)}>{from}</AbsoluteFill>
      <AbsoluteFill style={layerStyle(inc)}>{to}</AbsoluteFill>
      {edgeGlow && seamPct !== undefined && seamPct > 1 && seamPct < 99 ? (
        <div
          style={{
            position: "absolute",
            ...(isVertical
              ? { left: 0, right: 0, top: `${seamPct.toFixed(2)}%`, height: 5 }
              : { top: 0, bottom: 0, left: `${seamPct.toFixed(2)}%`, width: 5 }),
            background: edgeGlow,
            boxShadow: `0 0 24px ${edgeGlow}, 0 0 10px #ffffff`,
            pointerEvents: "none",
            zIndex: 15,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

export interface WhipCutOverlayProps {
  atFrame: number;
  dir?: "left" | "right" | "up" | "down";
  dur?: number;
  color?: string;
}

/** Directional speed-streak light-sweep bridge layered over hard cuts between different engines. */
export const WhipCutOverlay: React.FC<WhipCutOverlayProps> = ({
  atFrame,
  dir = "left",
  dur = 8,
  color = "#ffd23f",
}) => {
  const frame = useCurrentFrame();
  const age = frame - atFrame;
  if (age < 0 || age > dur) return null;
  const u = age / Math.max(1, dur);
  const env = Math.sin(Math.PI * u);
  const pos = dir === "left" || dir === "up" ? (1 - u) * 140 - 20 : u * 140 - 20;
  const horiz = dir === "left" || dir === "right";

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", zIndex: 30 }}>
      <div
        style={{
          position: "absolute",
          ...(horiz
            ? { top: 0, bottom: 0, left: `${pos.toFixed(1)}%`, width: "26%" }
            : { left: 0, right: 0, top: `${pos.toFixed(1)}%`, height: "26%" }),
          background: horiz
            ? `linear-gradient(90deg, transparent 0%, ${color}55 45%, #ffffffaa 52%, ${color}44 65%, transparent 100%)`
            : `linear-gradient(180deg, transparent 0%, ${color}55 45%, #ffffffaa 52%, ${color}44 65%, transparent 100%)`,
          opacity: env * 0.85,
          filter: "blur(8px)",
        }}
      />
    </AbsoluteFill>
  );
};

/** Documentary / director viewfinder REC + SMPTE timecode HUD (safe-zone aware). */
export const TimecodeHud2D: React.FC<{ camLabel?: string; fps?: number; showRec?: boolean }> = ({
  camLabel = "CAM A",
  fps = 30,
  showRec = true,
}) => {
  const frame = useCurrentFrame();
  const ff = frame % fps;
  const totalSec = Math.floor(frame / fps);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const blink = Math.floor(frame / Math.max(1, Math.round(fps / 2))) % 2 === 0;

  return (
    <div
      style={{
        position: "absolute",
        top: 120,
        left: 44,
        right: 44,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontFamily: "'Space Mono', monospace",
        fontSize: 22,
        fontWeight: 700,
        color: "rgba(245, 248, 255, 0.88)",
        textShadow: "0 2px 8px rgba(0,0,0,0.75)",
        pointerEvents: "none",
        zIndex: 25,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {showRec && (
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              background: "#ff3b30",
              opacity: blink ? 1 : 0.25,
              boxShadow: "0 0 10px #ff3b30",
              display: "inline-block",
            }}
          />
        )}
        <span>{showRec ? `REC • ${camLabel}` : camLabel}</span>
      </div>
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{`00:${pad(mm)}:${pad(ss)}:${pad(ff)}`}</span>
    </div>
  );
};
