// Universal 17 Animation, Motion Graphics & Camera Principles — 100% deterministic.
// Usable across toon3d, maps, story, motionCards/motionGraphics/motionUltra, and edit pipelines.
// Zero Math.random(), Date.now(), performance.now(), or new Date().
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { EASING_CURVES, type EasingName } from "./keyframes.ts";

const clamp01 = (u: number): number => Math.max(0, Math.min(1, u));

// ---------------------------------------------------------------------------
// 1. EASE OUT & 2. OVERSHOOT
// ---------------------------------------------------------------------------

/** 1. Ease Out — fast launch, smooth deceleration into final rest. */
export function computeEaseOut(u: number, power = 3): number {
  const x = clamp01(u);
  const p = Math.max(1, power);
  return 1 - Math.pow(1 - x, p);
}

/** 2. Overshoot — passes target (1.0) by `amount` and settles cleanly back to 1.0. */
export function computeOvershoot(u: number, amount = 1.70158): number {
  const x = clamp01(u);
  if (x <= 0 || x >= 1) return x;
  const c1 = Math.max(0, amount);
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// ---------------------------------------------------------------------------
// 3. STAGGER & 4. CASCADE
// ---------------------------------------------------------------------------

export interface StaggerItemState {
  index: number;
  progress: number;
  eased: number;
  active: boolean;
}

/** 3. Stagger — rhythmic per-item delay across lists, cards, or words. */
export function computeStagger(
  index: number,
  frame: number,
  startFrame = 0,
  staggerFrames = 4,
  durationFrames = 14,
  ease: EasingName = "outCubic",
): StaggerItemState {
  const itemStart = startFrame + Math.max(0, index) * Math.max(0, staggerFrames);
  const raw = (frame - itemStart) / Math.max(1, durationFrames);
  const progress = clamp01(raw);
  const eased = EASING_CURVES[ease](progress);
  return { index, progress, eased, active: frame >= itemStart };
}

export type CascadeDirection = "down" | "up" | "centerOut" | "edgesIn";

/** 4. Cascade — directional chain-reaction wave where each element triggers the next. */
export function computeCascade(
  index: number,
  total: number,
  progress: number,
  direction: CascadeDirection = "down",
  overlap = 0.55,
): number {
  const n = Math.max(1, total);
  const clampedIdx = Math.max(0, Math.min(n - 1, index));
  let order = clampedIdx / Math.max(1, n - 1);
  if (direction === "up") {
    order = 1 - order;
  } else if (direction === "centerOut") {
    const mid = (n - 1) / 2;
    order = mid > 0 ? Math.abs(clampedIdx - mid) / mid : 0;
  } else if (direction === "edgesIn") {
    const mid = (n - 1) / 2;
    order = mid > 0 ? 1 - Math.abs(clampedIdx - mid) / mid : 0;
  }
  const ov = Math.max(0.1, Math.min(0.95, overlap));
  const windowSize = 1 - ov * (1 - 1 / n);
  const start = order * (1 - windowSize);
  const local = clamp01((clamp01(progress) - start) / Math.max(1e-4, windowSize));
  return computeEaseOut(local, 3);
}

// ---------------------------------------------------------------------------
// 5. ANTICIPATION
// ---------------------------------------------------------------------------

/**
 * 5. Anticipation — subtle counter-motion wind-up (returns negative during [0..windupRatio])
 * before launching decisively to 1.0.
 */
export function computeAnticipation(u: number, windupRatio = 0.25, pullback = 0.18): number {
  const x = clamp01(u);
  const w = Math.max(0.05, Math.min(0.5, windupRatio));
  const pb = Math.max(0, pullback);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x < w) {
    const t = x / w;
    return -pb * Math.sin(t * Math.PI);
  }
  const launch = (x - w) / (1 - w);
  return computeEaseOut(launch, 3);
}

// ---------------------------------------------------------------------------
// 6. SQUASH AND STRETCH (VOLUME-PRESERVING)
// ---------------------------------------------------------------------------

export interface SquashStretch {
  scaleX: number;
  scaleY: number;
}

/**
 * 6. Squash & Stretch — stretches along motion axis at high velocity and squashes on impact
 * while preserving area/volume (scaleX * scaleY === 1).
 */
export function computeSquashStretch(
  velocity: number,
  impact = 0,
  maxDeform = 0.28,
): SquashStretch {
  const cap = Math.max(0.05, Math.min(0.55, maxDeform));
  const imp = clamp01(impact);
  if (imp > 0.01) {
    const squash = 1 - imp * cap;
    return { scaleX: 1 / squash, scaleY: squash };
  }
  const speed = Math.min(1, Math.abs(velocity));
  const stretch = 1 + speed * cap;
  return { scaleX: 1 / stretch, scaleY: stretch };
}

// ---------------------------------------------------------------------------
// 7. FOLLOW-THROUGH (OVERLAPPING SECONDARY SETTLE)
// ---------------------------------------------------------------------------

/**
 * 7. Follow-Through — secondary damped spring oscillation that continues briefly after
 * primary motion stops at `settleAt` (in seconds).
 */
export function computeFollowThrough(
  t: number,
  settleAt: number,
  amplitude = 14,
  damping = 6.5,
  freqHz = 2.8,
): number {
  const dt = t - settleAt;
  if (dt <= 0) return 0;
  return amplitude * Math.exp(-damping * dt) * Math.sin(dt * freqHz * Math.PI * 2);
}

// ---------------------------------------------------------------------------
// 8. DIRECTIONAL MOTION BLUR
// ---------------------------------------------------------------------------

export interface MotionBlurSpec {
  blurX: number;
  blurY: number;
  speed: number;
}

/** 8. Motion Blur — deterministic directional blur proportional to per-frame velocity. */
export function computeMotionBlur(
  vx: number,
  vy: number,
  shutterScale = 0.22,
  maxBlurPx = 18,
): MotionBlurSpec {
  const speed = Math.hypot(vx, vy);
  const bx = Math.min(maxBlurPx, Math.abs(vx) * shutterScale);
  const by = Math.min(maxBlurPx, Math.abs(vy) * shutterScale);
  return { blurX: bx, blurY: by, speed };
}

// ---------------------------------------------------------------------------
// 9. PARALLAX (MULTI-PLANE DEPTH)
// ---------------------------------------------------------------------------

export interface ParallaxOffset {
  x: number;
  y: number;
}

/**
 * 9. Parallax — depth=0 stays locked far away, depth=0.3 drifts slowly (background),
 * depth=1.0 tracks hero plane, depth=1.5 moves faster (foreground).
 */
export function computeParallaxLayer(
  cameraX: number,
  cameraY: number,
  depth: number,
): ParallaxOffset {
  return { x: -cameraX * depth, y: -cameraY * depth };
}

// ---------------------------------------------------------------------------
// 12. KEN BURNS EFFECT (PHOTO / MAP MOTION)
// ---------------------------------------------------------------------------

export type KenBurnsPreset =
  | "zoomInCenter"
  | "zoomOutCenter"
  | "panLeftZoom"
  | "panRightZoom"
  | "panUpReveal"
  | "diagonalDrift";

export interface KenBurnsTransform {
  scale: number;
  translateX: number;
  translateY: number;
}

/** 12. Ken Burns — slow documentary zoom + pan for static imagery, boards, and maps. */
export function computeKenBurns(
  u: number,
  preset: KenBurnsPreset = "zoomInCenter",
  intensity = 1,
): KenBurnsTransform {
  const t = clamp01(u);
  const k = Math.max(0.2, Math.min(2.5, intensity));
  switch (preset) {
    case "zoomInCenter":
      return { scale: 1 + 0.12 * k * t, translateX: 0, translateY: 0 };
    case "zoomOutCenter":
      return { scale: 1 + 0.14 * k * (1 - t), translateX: 0, translateY: 0 };
    case "panLeftZoom":
      return { scale: 1.06 + 0.08 * k * t, translateX: -40 * k * (t - 0.5), translateY: 0 };
    case "panRightZoom":
      return { scale: 1.06 + 0.08 * k * t, translateX: 40 * k * (t - 0.5), translateY: 0 };
    case "panUpReveal":
      return { scale: 1.08 + 0.06 * k * t, translateX: 0, translateY: 36 * k * (t - 0.5) };
    case "diagonalDrift":
      return {
        scale: 1.05 + 0.1 * k * t,
        translateX: 32 * k * (t - 0.5),
        translateY: -24 * k * (t - 0.5),
      };
  }
}

// ---------------------------------------------------------------------------
// 14. DOLLY ZOOM 2D (VERTIGO EFFECT)
// ---------------------------------------------------------------------------

export interface Vertigo2DState {
  bgScale: number;
  fgScale: number;
}

/** 14. Dolly Zoom 2D — background stretches/compresses while hero foreground holds size. */
export function computeVertigo2D(u: number, intensity = 0.35, reverse = false): Vertigo2DState {
  const t = computeEaseOut(clamp01(u), 2);
  const k = Math.max(0.05, Math.min(0.85, intensity));
  const bgScale = reverse ? 1 + k * (1 - t) : 1 + k * t;
  const fgScale = 1 + (reverse ? 0.015 * t : -0.015 * t);
  return { bgScale, fgScale };
}

// ---------------------------------------------------------------------------
// 17. MASK REVEAL (INVISIBLE LINE / OBJECT EDGE REVEAL)
// ---------------------------------------------------------------------------

export type MaskRevealMode =
  | "lineUp"
  | "lineDown"
  | "lineLeft"
  | "lineRight"
  | "pillar"
  | "circle"
  | "diagonal"
  | "splitCenter";

/** 17. Mask Reveal — clean CSS clipPath reveal from behind an invisible line or object edge. */
export function computeMaskReveal(u: number, mode: MaskRevealMode = "lineUp"): string {
  const e = computeEaseOut(clamp01(u), 3);
  const pct = (v: number) => `${(Math.max(0, Math.min(100, v))).toFixed(2)}%`;
  switch (mode) {
    case "lineUp":
      return `inset(${pct((1 - e) * 100)} 0% 0% 0%)`;
    case "lineDown":
      return `inset(0% 0% ${pct((1 - e) * 100)} 0%)`;
    case "lineLeft":
      return `inset(0% 0% 0% ${pct((1 - e) * 100)})`;
    case "lineRight":
    case "pillar":
      return `inset(0% ${pct((1 - e) * 100)} 0% 0%)`;
    case "splitCenter": {
      const half = (1 - e) * 50;
      return `inset(0% ${pct(half)} 0% ${pct(half)})`;
    }
    case "circle":
      return `circle(${pct(e * 78)} at 50% 50%)`;
    case "diagonal": {
      const x = e * 140;
      return `polygon(0% 0%, ${pct(Math.min(100, x))} 0%, ${pct(Math.max(0, x - 40))} 100%, 0% 100%)`;
    }
  }
}

// ---------------------------------------------------------------------------
// MASTER 17-TECHNIQUE CATALOG (FOR ROUTING & VALIDATION)
// ---------------------------------------------------------------------------

export const TECHNIQUE_CATALOG = [
  { id: 1, name: "Ease Out", category: "motion", apis: ["computeEaseOut", "EASING_CURVES.outCubic", "EASING_CURVES.outExpo"] },
  { id: 2, name: "Overshoot", category: "motion", apis: ["computeOvershoot", "EASING_CURVES.outBack", "EASING_CURVES.elasticSnap"] },
  { id: 3, name: "Stagger", category: "motion", apis: ["computeStagger", "StaggerGroup2D", "computeMotionChoreography"] },
  { id: 4, name: "Cascade", category: "motion", apis: ["computeCascade", "CascadeGroup2D"] },
  { id: 5, name: "Anticipation", category: "motion", apis: ["computeAnticipation", "AnticipationMove2D"] },
  { id: 6, name: "Squash and Stretch", category: "motion", apis: ["computeSquashStretch", "computeCharacterEntrance"] },
  { id: 7, name: "Follow-Through", category: "motion", apis: ["computeFollowThrough", "FollowThrough2D"] },
  { id: 8, name: "Motion Blur", category: "motion", apis: ["computeMotionBlur", "DirectionalMotionBlur2D"] },
  { id: 9, name: "Parallax", category: "camera", apis: ["computeParallaxLayer", "ParallaxStage2D", "ParallaxCardStack2D"] },
  { id: 10, name: "Camera Push In", category: "camera", apis: ["CameraPushIn2D", "orbitPushCam"] },
  { id: 11, name: "Whip Pan", category: "camera", apis: ["WhipCutOverlay", "TransitionPair(whip)", "SceneTransition(whipL/whipR)"] },
  { id: 12, name: "Ken Burns Effect", category: "camera", apis: ["computeKenBurns", "KenBurnsStage2D"] },
  { id: 13, name: "Camera Shake / Handheld", category: "camera", apis: ["CameraShake2D", "withShake", "handheldBreath"] },
  { id: 14, name: "Dolly Zoom (Vertigo)", category: "camera", apis: ["dollyZoomCam", "DOLLY_ZOOM", "computeVertigo2D", "DollyZoom2D"] },
  { id: 15, name: "Match Cut", category: "editing", apis: ["MatchCutAnchor", "TransitionPair(zoomPunch)"] },
  { id: 16, name: "Speed Ramping", category: "editing", apis: ["speedRampTime"] },
  { id: 17, name: "Mask Reveal", category: "editing", apis: ["computeMaskReveal", "MaskReveal2D", "SplitWipeReveal2D"] },
] as const;

// ---------------------------------------------------------------------------
// COMPOSABLE REACT / REMOTION 2D COMPONENTS
// ---------------------------------------------------------------------------

/** 3. StaggerGroup2D — staggers every child with ease-out or overshoot entry. */
export const StaggerGroup2D: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  staggerFrames?: number;
  durationFrames?: number;
  offsetY?: number;
  overshoot?: boolean;
  style?: React.CSSProperties;
}> = ({
  children,
  startFrame = 0,
  staggerFrames = 4,
  durationFrames = 14,
  offsetY = 26,
  overshoot = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const items = React.Children.toArray(children);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, ...style }}>
      {items.map((child, i) => {
        const st = computeStagger(i, frame, startFrame, staggerFrames, durationFrames, overshoot ? "outBack" : "outCubic");
        const y = (1 - st.eased) * offsetY;
        return (
          <div key={i} style={{ opacity: clamp01(st.progress * 1.4), transform: `translate3d(0, ${y.toFixed(2)}px, 0)` }}>
            {child}
          </div>
        );
      })}
    </div>
  );
};

/** 4. CascadeGroup2D — directional domino/wave chain reaction across children. */
export const CascadeGroup2D: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  totalDurationFrames?: number;
  direction?: CascadeDirection;
  slidePx?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  startFrame = 0,
  totalDurationFrames = 26,
  direction = "down",
  slidePx = 36,
  style,
}) => {
  const frame = useCurrentFrame();
  const items = React.Children.toArray(children);
  const progress = clamp01((frame - startFrame) / Math.max(1, totalDurationFrames));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, ...style }}>
      {items.map((child, i) => {
        const e = computeCascade(i, items.length, progress, direction);
        const shift = (1 - e) * slidePx;
        return (
          <div
            key={i}
            style={{
              opacity: clamp01(e * 1.25),
              transform: `translate3d(${shift.toFixed(2)}px, 0, 0) scale(${(0.94 + 0.06 * e).toFixed(4)})`,
            }}
          >
            {child}
          </div>
        );
      })}
    </div>
  );
};

/** 5 + 6 + 7. AnticipationMove2D — wind-up pullback, squash/stretch, and follow-through settle. */
export const AnticipationMove2D: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  durationFrames?: number;
  fromX?: number;
  fromY?: number;
  squash?: boolean;
  followThrough?: boolean;
  style?: React.CSSProperties;
}> = ({
  children,
  startFrame = 0,
  durationFrames = 20,
  fromX = 0,
  fromY = 120,
  squash = true,
  followThrough = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = clamp01((frame - startFrame) / Math.max(1, durationFrames));
  const uPrev = clamp01((frame - 1 - startFrame) / Math.max(1, durationFrames));
  const p = computeAnticipation(u);
  const pPrev = computeAnticipation(uPrev);
  const vel = (p - pPrev) * 8;
  const impact = u > 0.88 && u < 1 ? (1 - u) / 0.12 : 0;
  const sq = squash ? computeSquashStretch(vel, impact, 0.2) : { scaleX: 1, scaleY: 1 };
  const t = frame / fps;
  const settleAt = (startFrame + durationFrames) / fps;
  const ft = followThrough ? computeFollowThrough(t, settleAt, 5, 7, 3) : 0;
  const x = fromX * (1 - p);
  const y = fromY * (1 - p) + ft;
  return (
    <div
      style={{
        transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sq.scaleX.toFixed(4)}, ${sq.scaleY.toFixed(4)})`,
        transformOrigin: "center bottom",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** 7. FollowThrough2D — secondary damped rotational/positional settle for badges, hair, or tags. */
export const FollowThrough2D: React.FC<{
  children: React.ReactNode;
  settleFrame: number;
  amplitudeDeg?: number;
  damping?: number;
  freqHz?: number;
  style?: React.CSSProperties;
}> = ({ children, settleFrame, amplitudeDeg = 10, damping = 6, freqHz = 2.6, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const angle = computeFollowThrough(frame / fps, settleFrame / fps, amplitudeDeg, damping, freqHz);
  return (
    <div style={{ transform: `rotate(${angle.toFixed(2)}deg)`, transformOrigin: "top center", ...style }}>
      {children}
    </div>
  );
};

/** 8. DirectionalMotionBlur2D — SVG directional velocity blur for swift slides/whips. */
export const DirectionalMotionBlur2D: React.FC<{
  children: React.ReactNode;
  vx: number;
  vy?: number;
  filterId?: string;
  style?: React.CSSProperties;
}> = ({ children, vx, vy = 0, filterId = "studio-mblur", style }) => {
  const { blurX, blurY } = computeMotionBlur(vx, vy);
  const active = blurX > 0.25 || blurY > 0.25;
  return (
    <div style={{ position: "relative", ...style }}>
      {active && (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
          <defs>
            <filter id={filterId}>
              <feGaussianBlur in="SourceGraphic" stdDeviation={`${blurX.toFixed(2)} ${blurY.toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      )}
      <div style={{ filter: active ? `url(#${filterId})` : undefined }}>{children}</div>
    </div>
  );
};

/** 9. ParallaxStage2D — multi-plane 2D depth container (background slow, foreground fast). */
export const ParallaxStage2D: React.FC<{
  layers: ReadonlyArray<{ depth: number; content: React.ReactNode }>;
  panX?: number;
  panY?: number;
  durationFrames?: number;
  style?: React.CSSProperties;
}> = ({ layers, panX = 120, panY = 0, durationFrames = 90, style }) => {
  const frame = useCurrentFrame();
  const u = computeEaseOut(clamp01(frame / Math.max(1, durationFrames)), 2);
  const camX = (u - 0.5) * panX;
  const camY = (u - 0.5) * panY;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", ...style }}>
      {layers.map((layer, idx) => {
        const off = computeParallaxLayer(camX, camY, layer.depth);
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              inset: 0,
              transform: `translate3d(${off.x.toFixed(2)}px, ${off.y.toFixed(2)}px, 0)`,
            }}
          >
            {layer.content}
          </div>
        );
      })}
    </div>
  );
};

/** 10. CameraPushIn2D — smooth focal push-in to build tension on key moments. */
export const CameraPushIn2D: React.FC<{
  children: React.ReactNode;
  fromScale?: number;
  toScale?: number;
  focalX?: string;
  focalY?: string;
  durationFrames?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  fromScale = 1,
  toScale = 1.14,
  focalX = "50%",
  focalY = "45%",
  durationFrames = 90,
  style,
}) => {
  const frame = useCurrentFrame();
  const e = computeEaseOut(clamp01(frame / Math.max(1, durationFrames)), 2);
  const scale = fromScale + (toScale - fromScale) * e;
  return (
    <div style={{ width: "100%", height: "100%", overflow: "hidden", ...style }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          transform: `scale(${scale.toFixed(4)})`,
          transformOrigin: `${focalX} ${focalY}`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** 12. KenBurnsStage2D — brings static photos, archival plates, or maps to life. */
export const KenBurnsStage2D: React.FC<{
  children: React.ReactNode;
  preset?: KenBurnsPreset;
  intensity?: number;
  durationFrames?: number;
  style?: React.CSSProperties;
}> = ({ children, preset = "zoomInCenter", intensity = 1, durationFrames = 120, style }) => {
  const frame = useCurrentFrame();
  const kb = computeKenBurns(frame / Math.max(1, durationFrames), preset, intensity);
  return (
    <div style={{ width: "100%", height: "100%", overflow: "hidden", ...style }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          transform: `translate3d(${kb.translateX.toFixed(2)}px, ${kb.translateY.toFixed(2)}px, 0) scale(${kb.scale.toFixed(4)})`,
          transformOrigin: "center center",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** 14. DollyZoom2D — 2D Vertigo split where background stretches while subject holds steady. */
export const DollyZoom2D: React.FC<{
  background: React.ReactNode;
  foreground: React.ReactNode;
  intensity?: number;
  reverse?: boolean;
  durationFrames?: number;
  style?: React.CSSProperties;
}> = ({ background, foreground, intensity = 0.35, reverse = false, durationFrames = 75, style }) => {
  const frame = useCurrentFrame();
  const v = computeVertigo2D(frame / Math.max(1, durationFrames), intensity, reverse);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", ...style }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${v.bgScale.toFixed(4)})`,
          transformOrigin: "center center",
        }}
      >
        {background}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${v.fgScale.toFixed(4)})`,
          transformOrigin: "center center",
        }}
      >
        {foreground}
      </div>
    </div>
  );
};

/** 17. MaskReveal2D — reveals titles or scenes cleanly from behind an invisible line or pillar. */
export const MaskReveal2D: React.FC<{
  children: React.ReactNode;
  mode?: MaskRevealMode;
  startFrame?: number;
  durationFrames?: number;
  slidePx?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  mode = "lineUp",
  startFrame = 0,
  durationFrames = 16,
  slidePx = 24,
  style,
}) => {
  const frame = useCurrentFrame();
  const u = clamp01((frame - startFrame) / Math.max(1, durationFrames));
  const e = computeEaseOut(u, 3);
  const clipPath = computeMaskReveal(u, mode);
  const dy = mode === "lineUp" ? (1 - e) * slidePx : mode === "lineDown" ? -(1 - e) * slidePx : 0;
  const dx = mode === "lineLeft" ? (1 - e) * slidePx : mode === "lineRight" || mode === "pillar" ? -(1 - e) * slidePx : 0;
  return (
    <div style={{ clipPath, WebkitClipPath: clipPath, ...style }}>
      <div style={{ transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)` }}>{children}</div>
    </div>
  );
};
