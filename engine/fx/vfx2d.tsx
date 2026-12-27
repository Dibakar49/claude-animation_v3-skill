// Track 3 — Deterministic 2D Screen VFX & Anime/Cinema Overlays:
// ShockwaveRing2D, ChromaticHit2D, LightLeak2D, LensFlare2D, ScanlineHud2D,
// FocusBracket2D, ConfettiBurst2D, EmberDrift2D, WeatherOverlay2D,
// AnimeImpactFrame2D, LightningFlash2D, GlitchOverlay2D.
// 100% deterministic (uses h1 hash, zero Math.random/Date.now).
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { h1 } from "../core/random.ts";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);
const easeOutCubic = (u: number): number => 1 - Math.pow(1 - clamp01(u), 3);

// ─── 1. ShockwaveRing2D ──────────────────────────────────────────────────────

export interface ShockwaveRing2DProps {
  atFrame: number;
  durationFrames?: number;
  xPct?: number; // 0..1
  yPct?: number; // 0..1
  maxRadius?: number;
  color?: string;
  doubleRing?: boolean;
  frame?: number;
  fps?: number;
}

/** Expanding radial impact shockwave ripple (single or concentric double ring). */
export const ShockwaveRing2D: React.FC<ShockwaveRing2DProps> = ({
  atFrame,
  durationFrames = 18,
  xPct = 0.5,
  yPct = 0.5,
  maxRadius = 460,
  color = "#ffd23f",
  doubleRing = true,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame } = useTiming(frameIn, fpsIn);
  if (frame < atFrame || frame > atFrame + durationFrames) return null;
  const u = clamp01((frame - atFrame) / Math.max(1, durationFrames));
  const r1 = easeOutQuint(u) * maxRadius;
  const op1 = (1 - u) * 0.9;
  const w1 = Math.max(2, (1 - u) * 18);

  const u2 = clamp01((frame - atFrame - 3) / Math.max(1, durationFrames - 3));
  const r2 = easeOutQuint(u2) * maxRadius * 0.78;
  const op2 = (1 - u2) * 0.65;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: `${(xPct * 100).toFixed(2)}%`,
          top: `${(yPct * 100).toFixed(2)}%`,
          width: r1 * 2,
          height: r1 * 2,
          borderRadius: 9999,
          border: `${w1.toFixed(1)}px solid ${color}`,
          boxShadow: `0 0 36px ${color}, inset 0 0 24px ${color}88`,
          transform: "translate(-50%, -50%)",
          opacity: op1,
        }}
      />
      {doubleRing && u2 > 0 && (
        <div
          style={{
            position: "absolute",
            left: `${(xPct * 100).toFixed(2)}%`,
            top: `${(yPct * 100).toFixed(2)}%`,
            width: r2 * 2,
            height: r2 * 2,
            borderRadius: 9999,
            border: `${Math.max(1.5, (1 - u2) * 10).toFixed(1)}px solid #ffffff`,
            transform: "translate(-50%, -50%)",
            opacity: op2,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// ─── 2. ChromaticHit2D ───────────────────────────────────────────────────────

export const ChromaticHit2D: React.FC<{
  children: React.ReactNode;
  hitFrame: number;
  durationFrames?: number;
  maxShiftPx?: number;
  frame?: number;
  fps?: number;
}> = ({ children, hitFrame, durationFrames = 10, maxShiftPx = 14, frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const active = frame >= hitFrame && frame < hitFrame + durationFrames;
  if (!active) return <AbsoluteFill>{children}</AbsoluteFill>;
  const u = clamp01((frame - hitFrame) / Math.max(1, durationFrames));
  const decay = Math.pow(1 - u, 2);
  const shift = maxShiftPx * decay;
  const jitter = (h1(frame * 13 + 7) - 0.5) * 4 * decay;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill>{children}</AbsoluteFill>
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          mixBlendMode: "screen",
          opacity: 0.45 * decay,
          transform: `translate(${(shift + jitter).toFixed(1)}px, 0px)`,
          filter: "saturate(2) hue-rotate(-35deg)",
        }}
      >
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          mixBlendMode: "screen",
          opacity: 0.45 * decay,
          transform: `translate(${(-shift - jitter).toFixed(1)}px, 0px)`,
          filter: "saturate(2) hue-rotate(155deg)",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ─── 3. LightLeak2D ──────────────────────────────────────────────────────────

export type LightLeakPalette = "warmSunset" | "cyberCyan" | "amberBurn" | "neonPink" | "prism";

const LEAK_COLORS: Record<LightLeakPalette, [string, string, string]> = {
  warmSunset: ["#ff6b2b", "#ffd166", "#ff3d71"],
  cyberCyan: ["#00f5d4", "#38bdf8", "#818cf8"],
  amberBurn: ["#f59e0b", "#ef4444", "#fde047"],
  neonPink: ["#f43f5e", "#a855f7", "#38bdf8"],
  prism: ["#38bdf8", "#facc15", "#f43f5e"],
};

/** Organic drifting film light leak overlay (screen blend, 100% deterministic). */
export const LightLeak2D: React.FC<{
  palette?: LightLeakPalette;
  intensity?: number;
  speed?: number;
  frame?: number;
  fps?: number;
}> = ({ palette = "warmSunset", intensity = 0.34, speed = 1, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = (frame / Math.max(1, fps)) * speed;
  const [c1, c2, c3] = LEAK_COLORS[palette] ?? LEAK_COLORS.warmSunset;
  const x1 = 18 + Math.sin(t * 0.9) * 22;
  const y1 = 16 + Math.cos(t * 0.7) * 18;
  const x2 = 82 + Math.cos(t * 0.8 + 1.2) * 20;
  const y2 = 76 + Math.sin(t * 0.65 + 0.8) * 18;
  const breath = 0.82 + 0.18 * Math.sin(t * 1.5);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        mixBlendMode: "screen",
        opacity: clamp01(intensity * breath),
        background: `
          radial-gradient(ellipse 68% 48% at ${x1.toFixed(1)}% ${y1.toFixed(1)}%, ${c1}cc 0%, transparent 65%),
          radial-gradient(ellipse 60% 52% at ${x2.toFixed(1)}% ${y2.toFixed(1)}%, ${c2}bb 0%, transparent 68%),
          radial-gradient(ellipse 50% 35% at 50% ${(50 + Math.sin(t * 1.1) * 24).toFixed(1)}%, ${c3}66 0%, transparent 72%)
        `,
      }}
    />
  );
};

// ─── 4. LensFlare2D ──────────────────────────────────────────────────────────

/** Anamorphic horizontal streak + polygonal bokeh ghost orbs drifting across a light source. */
export const LensFlare2D: React.FC<{
  xPct?: number;
  yPct?: number;
  color?: string;
  intensity?: number;
  drift?: boolean;
  frame?: number;
  fps?: number;
}> = ({ xPct = 0.75, yPct = 0.22, color = "#38bdf8", intensity = 0.65, drift = true, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = frame / Math.max(1, fps);
  const sx = xPct + (drift ? Math.sin(t * 0.8) * 0.05 : 0);
  const sy = yPct + (drift ? Math.cos(t * 0.6) * 0.03 : 0);
  const ghosts = [0.25, 0.55, 0.82, 1.18];

  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: clamp01(intensity) }}>
      {/* Anamorphic streak */}
      <div
        style={{
          position: "absolute",
          left: `${(sx * 100).toFixed(1)}%`,
          top: `${(sy * 100).toFixed(1)}%`,
          width: "120%",
          height: 16,
          transform: "translate(-50%, -50%)",
          background: `linear-gradient(90deg, transparent 0%, ${color}44 35%, #ffffffdd 50%, ${color}44 65%, transparent 100%)`,
          filter: "blur(4px)",
        }}
      />
      {/* Core glow */}
      <div
        style={{
          position: "absolute",
          left: `${(sx * 100).toFixed(1)}%`,
          top: `${(sy * 100).toFixed(1)}%`,
          width: 240,
          height: 240,
          borderRadius: 9999,
          transform: "translate(-50%, -50%)",
          background: `radial-gradient(circle, #ffffffdd 0%, ${color}77 35%, transparent 72%)`,
        }}
      />
      {/* Opposite bokeh ghosts */}
      {ghosts.map((g, i) => {
        const gx = 0.5 + (0.5 - sx) * g;
        const gy = 0.5 + (0.5 - sy) * g;
        const size = 44 + i * 26;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${(gx * 100).toFixed(1)}%`,
              top: `${(gy * 100).toFixed(1)}%`,
              width: size,
              height: size,
              borderRadius: 9999,
              transform: "translate(-50%, -50%)",
              border: `2px solid ${color}55`,
              background: `radial-gradient(circle, ${color}28 0%, transparent 70%)`,
              opacity: 0.45 - i * 0.08,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ─── 5. ScanlineHud2D ────────────────────────────────────────────────────────

/** Camera / tactical viewfinder HUD overlay with corner brackets, scanlines, and REC dot. */
export const ScanlineHud2D: React.FC<{
  label?: string;
  sublabel?: string;
  accentColor?: string;
  showRec?: boolean;
  scanlineOpacity?: number;
  frame?: number;
  fps?: number;
}> = ({
  label = "REC 4K 30FPS",
  sublabel = "ISO 800 · f/1.8",
  accentColor = "#22c55e",
  showRec = true,
  scanlineOpacity = 0.08,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const recOn = Math.floor(frame / Math.max(1, Math.round(fps * 0.5))) % 2 === 0;
  const cornerStyle: React.CSSProperties = { position: "absolute", width: 42, height: 42, borderColor: accentColor, borderStyle: "solid", borderWidth: 0 };

  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: "ui-monospace, Menlo, monospace" }}>
      {scanlineOpacity > 0 && (
        <AbsoluteFill
          style={{
            opacity: scanlineOpacity,
            backgroundImage: "repeating-linear-gradient(180deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 4px)",
          }}
        />
      )}
      <div style={{ ...cornerStyle, top: 44, left: 44, borderTopWidth: 4, borderLeftWidth: 4 }} />
      <div style={{ ...cornerStyle, top: 44, right: 44, borderTopWidth: 4, borderRightWidth: 4 }} />
      <div style={{ ...cornerStyle, bottom: 44, left: 44, borderBottomWidth: 4, borderLeftWidth: 4 }} />
      <div style={{ ...cornerStyle, bottom: 44, right: 44, borderBottomWidth: 4, borderRightWidth: 4 }} />

      {/* Center crosshair */}
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 26, height: 2, background: `${accentColor}88`, transform: "translate(-50%, -50%)" }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 2, height: 26, background: `${accentColor}88`, transform: "translate(-50%, -50%)" }} />

      {/* Top telemetry */}
      <div style={{ position: "absolute", top: 56, left: 100, display: "flex", alignItems: "center", gap: 10, color: "#ffffff", fontSize: 20, fontWeight: 800, letterSpacing: 1.5, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
        {showRec && <span style={{ width: 12, height: 12, borderRadius: 999, background: "#ef4444", opacity: recOn ? 1 : 0.25 }} />}
        <span>{label}</span>
      </div>
      <div style={{ position: "absolute", bottom: 56, right: 100, color: accentColor, fontSize: 18, fontWeight: 700, letterSpacing: 1.2, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
        {sublabel}
      </div>
    </AbsoluteFill>
  );
};

// ─── 6. FocusBracket2D ───────────────────────────────────────────────────────

/** Animated camera autofocus lock-on reticle that snaps onto (xPct, yPct) and flashes locked. */
export const FocusBracket2D: React.FC<{
  xPct?: number;
  yPct?: number;
  size?: number;
  atFrame?: number;
  label?: string;
  color?: string;
  lockedColor?: string;
  frame?: number;
  fps?: number;
}> = ({
  xPct = 0.5,
  yPct = 0.45,
  size = 240,
  atFrame = 0,
  label = "AF LOCK",
  color = "#ffffff",
  lockedColor = "#22c55e",
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  if (frame < atFrame) return null;
  const f = frame - atFrame;
  const sp = spring({ frame: f, fps, config: { damping: 14, stiffness: 190, mass: 0.65 } });
  const locked = f >= 10;
  const col = locked ? lockedColor : color;
  const boxSize = interpolate(sp, [0, 1], [size * 1.45, size], CLAMP);

  const corner: React.CSSProperties = { position: "absolute", width: 28, height: 28, borderColor: col, borderStyle: "solid", borderWidth: 0 };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: `${(xPct * 100).toFixed(1)}%`,
          top: `${(yPct * 100).toFixed(1)}%`,
          width: boxSize,
          height: boxSize,
          transform: "translate(-50%, -50%)",
          opacity: clamp01(sp * 1.3),
        }}
      >
        <div style={{ ...corner, top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 }} />
        <div style={{ ...corner, top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 }} />
        <div style={{ ...corner, bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 }} />
        <div style={{ ...corner, bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 }} />
        {label && (
          <div
            style={{
              position: "absolute",
              top: -32,
              left: 0,
              fontFamily: MOTION_THEME.font,
              fontSize: 16,
              fontWeight: 900,
              color: col,
              letterSpacing: 1.4,
              textShadow: "0 2px 8px rgba(0,0,0,0.8)",
            }}
          >
            {label}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ─── 7. ConfettiBurst2D + computeConfettiParticles ───────────────────────────

export interface ConfettiParticle {
  x: number;
  y: number;
  rotDeg: number;
  size: number;
  color: string;
  opacity: number;
}

const CONFETTI_COLORS = ["#ffd23f", "#38bdf8", "#f43f5e", "#22c55e", "#a855f7", "#fb923c"] as const;

/** Pure deterministic confetti physics evaluator (radial burst + gravity + spin). */
export function computeConfettiParticles(
  count: number,
  elapsedS: number,
  originX = 540,
  originY = 720,
  seed = 11,
): ConfettiParticle[] {
  const t = Math.max(0, elapsedS);
  const gravity = 1450;
  const out: ConfettiParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * 0.92 + h1(seed + i * 7 + 1) * Math.PI * 0.84;
    const speed = 420 + h1(seed + i * 7 + 2) * 760;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const x = originX + vx * t;
    const y = originY + vy * t + 0.5 * gravity * t * t;
    const spin = (h1(seed + i * 7 + 3) - 0.5) * 720;
    const size = 10 + h1(seed + i * 7 + 4) * 14;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const opacity = clamp01(1 - Math.max(0, t - 1.2) / 0.8);
    out.push({ x, y, rotDeg: spin * t, size, color, opacity });
  }
  return out;
}

export const ConfettiBurst2D: React.FC<{
  atFrame: number;
  count?: number;
  originX?: number;
  originY?: number;
  seed?: number;
  frame?: number;
  fps?: number;
}> = ({ atFrame, count = 48, originX = 540, originY = 760, seed = 11, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  if (frame < atFrame) return null;
  const elapsedS = (frame - atFrame) / Math.max(1, fps);
  if (elapsedS > 2.2) return null;
  const pts = computeConfettiParticles(count, elapsedS, originX, originY, seed);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {pts.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size * 0.58,
            borderRadius: 3,
            background: p.color,
            opacity: p.opacity,
            transform: `translate(-50%, -50%) rotate(${p.rotDeg.toFixed(1)}deg)`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// ─── 8. EmberDrift2D + computeEmberParticles ─────────────────────────────────

export interface EmberParticle {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

/** Pure deterministic rising fire/spark ember particle evaluator. */
export function computeEmberParticles(
  count: number,
  elapsedS: number,
  width = 1080,
  height = 1920,
  seed = 31,
): EmberParticle[] {
  const t = Math.max(0, elapsedS);
  const out: EmberParticle[] = [];
  for (let i = 0; i < count; i++) {
    const xBase = h1(seed + i * 5 + 1) * width;
    const speedY = 120 + h1(seed + i * 5 + 2) * 260;
    const phase = h1(seed + i * 5 + 3);
    const prog = (phase + (t * speedY) / height) % 1;
    const y = height * (1 - prog);
    const sway = Math.sin(t * (1.8 + h1(seed + i * 5 + 4) * 2.2) + i) * 44;
    const radius = 2.5 + h1(seed + i * 5 + 5) * 5.5;
    const opacity = clamp01(Math.sin(prog * Math.PI) * (0.65 + 0.35 * Math.sin(t * 7 + i * 2)));
    out.push({ x: xBase + sway, y, radius, opacity });
  }
  return out;
}

export const EmberDrift2D: React.FC<{
  count?: number;
  color?: string;
  seed?: number;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ count = 36, color = "#fb923c", seed = 31, width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const pts = computeEmberParticles(count, frame / Math.max(1, fps), width, height, seed);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", mixBlendMode: "screen" }}>
      <svg width={width} height={height}>
        {pts.map((p, i) => (
          <g key={i} opacity={p.opacity}>
            <circle cx={p.x} cy={p.y} r={p.radius * 2.4} fill={color} opacity={0.28} />
            <circle cx={p.x} cy={p.y} r={p.radius} fill="#fff7ed" />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};

// ─── 9. WeatherOverlay2D (2D Rain & Snow) ────────────────────────────────────

export const WeatherOverlay2D: React.FC<{
  kind: "rain" | "snow";
  count?: number;
  color?: string;
  opacity?: number;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ kind, count = 48, color, opacity = 0.55, width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = frame / Math.max(1, fps);
  const col = color ?? (kind === "rain" ? "#bae6fd" : "#ffffff");

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", opacity }}>
      <svg width={width} height={height}>
        {Array.from({ length: count }, (_, i) => {
          const x0 = h1(i * 9 + 1) * width;
          const phase = h1(i * 9 + 2);
          if (kind === "rain") {
            const speed = 1300 + h1(i * 9 + 3) * 700;
            const prog = (phase + (t * speed) / height) % 1;
            const y = prog * (height + 120) - 60;
            const len = 34 + h1(i * 9 + 4) * 42;
            const slant = -len * 0.22;
            return (
              <line
                key={i}
                x1={x0}
                y1={y}
                x2={x0 + slant}
                y2={y + len}
                stroke={col}
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.35 + h1(i * 9 + 5) * 0.5}
              />
            );
          }
          const speed = 140 + h1(i * 9 + 3) * 180;
          const prog = (phase + (t * speed) / height) % 1;
          const y = prog * (height + 60) - 30;
          const x = x0 + Math.sin(t * 1.4 + i) * 32;
          const r = 3 + h1(i * 9 + 4) * 6;
          return <circle key={i} cx={x} cy={y} r={r} fill={col} opacity={0.4 + h1(i * 9 + 5) * 0.55} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ─── 10. AnimeImpactFrame2D ──────────────────────────────────────────────────

/** Classic 2-4 frame sakuga B&W / inverted impact flash with radial ink spikes. */
export const AnimeImpactFrame2D: React.FC<{
  atFrame: number;
  durationFrames?: number;
  rays?: number;
  invert?: boolean;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ atFrame, durationFrames = 3, rays = 28, invert = false, width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  if (frame < atFrame || frame >= atFrame + durationFrames) return null;
  const flip = (frame - atFrame) % 2 === 1 ? !invert : invert;
  const bg = flip ? "#ffffff" : "#07070a";
  const fg = flip ? "#07070a" : "#ffffff";
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.hypot(cx, cy) * 1.1;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", background: bg }}>
      <svg width={width} height={height}>
        {Array.from({ length: rays }, (_, i) => {
          const a = (i / rays) * Math.PI * 2 + (frame - atFrame) * 0.08;
          const spread = 0.025 + h1(i * 11 + frame) * 0.04;
          const innerR = 140 + h1(i * 11 + 3) * 260;
          const p1x = cx + Math.cos(a) * innerR;
          const p1y = cy + Math.sin(a) * innerR;
          const p2x = cx + Math.cos(a - spread) * maxR;
          const p2y = cy + Math.sin(a - spread) * maxR;
          const p3x = cx + Math.cos(a + spread) * maxR;
          const p3y = cy + Math.sin(a + spread) * maxR;
          return <polygon key={i} points={`${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)}`} fill={fg} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ─── 11. LightningFlash2D + computeLightningBoltPath ─────────────────────────

/** Pure deterministic jagged SVG lightning bolt polyline generator. */
export function computeLightningBoltPath(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  segments = 10,
  jitterPx = 55,
  seed = 77,
): { points: readonly { x: number; y: number }[]; path: string } {
  const n = Math.max(2, Math.floor(segments));
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const baseX = startX + (endX - startX) * u;
    const baseY = startY + (endY - startY) * u;
    const env = i === 0 || i === n ? 0 : Math.sin(u * Math.PI);
    const dx = (h1(seed + i * 17 + 1) - 0.5) * 2 * jitterPx * env;
    const dy = (h1(seed + i * 17 + 2) - 0.5) * jitterPx * 0.4 * env;
    points.push({ x: baseX + dx, y: baseY + dy });
  }
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  return { points, path };
}

export const LightningFlash2D: React.FC<{
  atFrame: number;
  durationFrames?: number;
  startX?: number;
  endX?: number;
  color?: string;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ atFrame, durationFrames = 10, startX = 620, endX = 480, color = "#bae6fd", width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  if (frame < atFrame || frame >= atFrame + durationFrames) return null;
  const f = frame - atFrame;
  const u = f / Math.max(1, durationFrames);
  const flicker = f === 0 || f === 2 || f === 4 ? 1 : Math.max(0, 1 - u * 1.25);
  const bolt = computeLightningBoltPath(startX, 0, endX, height * 0.68, 12, 68, 77 + Math.floor(f / 2));

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `rgba(224, 242, 254, ${(0.38 * flicker).toFixed(3)})`, mixBlendMode: "screen" }} />
      <svg width={width} height={height} style={{ opacity: flicker }}>
        <path d={bolt.path} fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.45} />
        <path d={bolt.path} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </AbsoluteFill>
  );
};

// ─── 12. GlitchOverlay2D ─────────────────────────────────────────────────────

/** Deterministic horizontal slice displacement + cyan/magenta scan glitch burst. */
export const GlitchOverlay2D: React.FC<{
  atFrame: number;
  durationFrames?: number;
  slices?: number;
  intensity?: number;
  frame?: number;
  fps?: number;
}> = ({ atFrame, durationFrames = 8, slices = 7, intensity = 1, frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  if (frame < atFrame || frame >= atFrame + durationFrames) return null;
  const u = clamp01((frame - atFrame) / Math.max(1, durationFrames));
  const env = (1 - easeOutCubic(u)) * clamp01(intensity);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: slices }, (_, i) => {
        const topPct = h1(frame * 29 + i * 7 + 1) * 92;
        const hPct = 1.5 + h1(frame * 29 + i * 7 + 2) * 6.5;
        const shiftPx = (h1(frame * 29 + i * 7 + 3) - 0.5) * 90 * env;
        const col = i % 2 === 0 ? "rgba(56, 189, 248, 0.36)" : "rgba(244, 63, 94, 0.36)";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${topPct.toFixed(1)}%`,
              height: `${hPct.toFixed(1)}%`,
              background: col,
              mixBlendMode: "screen",
              transform: `translateX(${shiftPx.toFixed(1)}px)`,
              opacity: env,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
