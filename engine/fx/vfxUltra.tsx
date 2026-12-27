// Track 3 Ultra — Anime, Cinema & Documentary 2D Screen VFX Suite:
// HitStopFlash2D, SpeedTunnel2D, VhsRetroOverlay2D, HeatmapPulse2D, StarfieldWarp2D,
// FireAura2D, SpotlightCone2D, WaterRipple2D, ComicHalftone2D, VfxLayerStack2D.
// 100% deterministic (h1 hash + frame/fps math, zero Math.random/Date.now).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { h1 } from "../core/random.ts";
import { CLAMP, useTiming } from "../core/safeZones.ts";
import { EmberDrift2D, LensFlare2D, LightLeak2D, ScanlineHud2D, WeatherOverlay2D } from "./vfx2d.tsx";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);

// ─── 1. HitStopFlash2D ───────────────────────────────────────────────────────

/** High-impact anime/gaming hit-stop flash with directional tint & crisp radial burst. */
export const HitStopFlash2D: React.FC<{
  atFrame: number;
  durationFrames?: number;
  color?: string;
  xPct?: number;
  yPct?: number;
  intensity?: number;
  frame?: number;
  fps?: number;
}> = ({ atFrame, durationFrames = 6, color = "#ffd23f", xPct = 0.5, yPct = 0.5, intensity = 0.85, frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  if (frame < atFrame || frame >= atFrame + durationFrames) return null;
  const f = frame - atFrame;
  const u = clamp01(f / Math.max(1, durationFrames));
  const flashOp = (f === 0 ? 1 : Math.pow(1 - u, 1.8)) * clamp01(intensity);
  const ringScale = 0.35 + easeOutQuint(u) * 2.1;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${(xPct * 100).toFixed(1)}% ${(yPct * 100).toFixed(1)}%, #ffffff 0%, ${color}cc 38%, transparent 78%)`,
          mixBlendMode: "screen",
          opacity: flashOp,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${(xPct * 100).toFixed(1)}%`,
          top: `${(yPct * 100).toFixed(1)}%`,
          width: 340,
          height: 340,
          borderRadius: 9999,
          border: `10px solid #ffffff`,
          boxShadow: `0 0 42px ${color}`,
          transform: `translate(-50%, -50%) scale(${ringScale.toFixed(3)})`,
          opacity: flashOp * 0.9,
        }}
      />
    </AbsoluteFill>
  );
};

// ─── 2. SpeedTunnel2D + computeSpeedTunnelRays ───────────────────────────────

export interface SpeedTunnelRay {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth: number;
  opacity: number;
}

/** Pure deterministic radial warp speed-line ray generator. */
export function computeSpeedTunnelRays(
  count: number,
  elapsedS: number,
  cx = 540,
  cy = 960,
  maxR = 1250,
  speed = 2.4,
  seed = 53,
): SpeedTunnelRay[] {
  const t = Math.max(0, elapsedS);
  const out: SpeedTunnelRay[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + (h1(seed + i * 7 + 1) - 0.5) * 0.08;
    const phase = h1(seed + i * 7 + 2);
    const prog = (phase + t * speed * (0.75 + h1(seed + i * 7 + 3) * 0.6)) % 1;
    const rStart = 180 + prog * prog * (maxR - 180);
    const len = 85 + prog * 340;
    const rEnd = Math.min(maxR + 120, rStart + len);
    const strokeWidth = 1.5 + prog * (2.5 + h1(seed + i * 7 + 4) * 5.5);
    const opacity = clamp01(Math.sin(prog * Math.PI) * 0.92);
    out.push({
      x1: cx + Math.cos(angle) * rStart,
      y1: cy + Math.sin(angle) * rStart,
      x2: cx + Math.cos(angle) * rEnd,
      y2: cy + Math.sin(angle) * rEnd,
      strokeWidth,
      opacity,
    });
  }
  return out;
}

export const SpeedTunnel2D: React.FC<{
  count?: number;
  xPct?: number;
  yPct?: number;
  color?: string;
  speed?: number;
  opacity?: number;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ count = 44, xPct = 0.5, yPct = 0.5, color = "#ffffff", speed = 2.4, opacity = 0.72, width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const cx = width * xPct;
  const cy = height * yPct;
  const maxR = Math.hypot(width, height) * 0.75;
  const rays = computeSpeedTunnelRays(count, frame / Math.max(1, fps), cx, cy, maxR, speed);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", opacity, mixBlendMode: "screen" }}>
      <svg width={width} height={height}>
        {rays.map((r, i) => (
          <line
            key={i}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke={color}
            strokeWidth={r.strokeWidth}
            strokeLinecap="round"
            opacity={r.opacity}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

// ─── 3. VhsRetroOverlay2D ────────────────────────────────────────────────────

/** Authentic deterministic VHS / camcorder archival overlay for documentary flashbacks. */
export const VhsRetroOverlay2D: React.FC<{
  dateStamp?: string;
  playLabel?: string;
  trackingBar?: boolean;
  intensity?: number;
  frame?: number;
  fps?: number;
}> = ({ dateStamp = "OCT 14 1998", playLabel = "PLAY ►", trackingBar = true, intensity = 0.85, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = frame / Math.max(1, fps);
  const barY = ((t * 28) % 115) - 10;
  const jitterX = (h1(frame * 19 + 3) - 0.5) * 6;
  const mins = String(Math.floor(t / 60)).padStart(2, "0");
  const secs = String(Math.floor(t % 60)).padStart(2, "0");

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: clamp01(intensity), fontFamily: "ui-monospace, Menlo, monospace" }}>
      {/* Subtle CRT horizontal scanlines */}
      <AbsoluteFill
        style={{
          opacity: 0.14,
          backgroundImage: "repeating-linear-gradient(180deg, rgba(0,0,0,0.8) 0px, rgba(0,0,0,0.8) 2px, transparent 2px, transparent 5px)",
        }}
      />
      {/* Tracking distortion band */}
      {trackingBar && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: `${barY.toFixed(1)}%`,
            height: 22,
            background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.22), rgba(56,189,248,0.18), transparent)",
            transform: `translateX(${jitterX.toFixed(1)}px)`,
          }}
        />
      )}
      {/* PLAY stamp & timer */}
      <div style={{ position: "absolute", top: 64, left: 64, color: "#f8fafc", fontSize: 30, fontWeight: 900, letterSpacing: 2, textShadow: "2px 0 #ef4444, -2px 0 #38bdf8" }}>
        {playLabel}
      </div>
      <div style={{ position: "absolute", top: 64, right: 64, color: "#f8fafc", fontSize: 26, fontWeight: 800, letterSpacing: 2, textShadow: "2px 0 #ef4444, -2px 0 #38bdf8" }}>
        SP 00:{mins}:{secs}
      </div>
      <div style={{ position: "absolute", bottom: 72, left: 64, color: "#fde047", fontSize: 26, fontWeight: 900, letterSpacing: 2.5, textShadow: "0 2px 10px rgba(0,0,0,0.9)" }}>
        {dateStamp}
      </div>
    </AbsoluteFill>
  );
};

// ─── 4. HeatmapPulse2D ───────────────────────────────────────────────────────

export interface HotspotPoint {
  xPct: number;
  yPct: number;
  label?: string;
  color?: string;
  radius?: number;
}

/** Multi-point pulsing radar / thermal hotspot overlay for maps, geopolitics, and investigations. */
export const HeatmapPulse2D: React.FC<{
  hotspots: readonly HotspotPoint[];
  speed?: number;
  frame?: number;
  fps?: number;
}> = ({ hotspots, speed = 1.2, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = (frame / Math.max(1, fps)) * speed;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {hotspots.map((hs, i) => {
        const col = hs.color ?? "#ef4444";
        const maxR = hs.radius ?? 140;
        const p1 = (t + i * 0.27) % 1;
        const p2 = (t + i * 0.27 + 0.5) % 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${(hs.xPct * 100).toFixed(2)}%`,
              top: `${(hs.yPct * 100).toFixed(2)}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            {[p1, p2].map((p, k) => (
              <div
                key={k}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: maxR * 2 * p,
                  height: maxR * 2 * p,
                  borderRadius: 9999,
                  transform: "translate(-50%, -50%)",
                  border: `3px solid ${col}`,
                  background: `radial-gradient(circle, ${col}33 0%, transparent 72%)`,
                  opacity: clamp01(1 - p),
                }}
              />
            ))}
            <div style={{ width: 16, height: 16, borderRadius: 999, background: col, border: "3px solid #ffffff", transform: "translate(-50%, -50%)", boxShadow: `0 0 18px ${col}` }} />
            {hs.label ? (
              <div
                style={{
                  position: "absolute",
                  left: 16,
                  top: -16,
                  padding: "4px 10px",
                  borderRadius: 8,
                  background: "rgba(10,14,24,0.88)",
                  border: `1.5px solid ${col}`,
                  color: "#ffffff",
                  fontSize: 16,
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {hs.label}
              </div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ─── 5. StarfieldWarp2D + computeStarfieldWarp ───────────────────────────────

export interface WarpStar {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  size: number;
  opacity: number;
}

/** Pure deterministic 3D-projected hyperspace starfield streak evaluator. */
export function computeStarfieldWarp(
  count: number,
  elapsedS: number,
  width = 1080,
  height = 1920,
  warpSpeed = 1.4,
  seed = 89,
): WarpStar[] {
  const cx = width / 2;
  const cy = height / 2;
  const fov = Math.min(width, height) * 0.55;
  const t = Math.max(0, elapsedS);
  const out: WarpStar[] = [];

  for (let i = 0; i < count; i++) {
    const sx = (h1(seed + i * 5 + 1) - 0.5) * 2.4;
    const sy = (h1(seed + i * 5 + 2) - 0.5) * 3.6;
    const z0 = h1(seed + i * 5 + 3);
    const z = 1 - ((z0 + t * warpSpeed * 0.65) % 1);
    const zClamped = Math.max(0.06, z);
    const zTail = Math.min(1, zClamped + 0.045 * warpSpeed);
    const x1 = cx + (sx / zClamped) * fov;
    const y1 = cy + (sy / zClamped) * fov;
    const x2 = cx + (sx / zTail) * fov;
    const y2 = cy + (sy / zTail) * fov;
    const size = 1.4 + (1 - zClamped) * 3.8;
    const opacity = clamp01((1 - zClamped) * 1.25);
    out.push({ x1, y1, x2, y2, size, opacity });
  }
  return out;
}

export const StarfieldWarp2D: React.FC<{
  count?: number;
  warpSpeed?: number;
  color?: string;
  width?: number;
  height?: number;
  frame?: number;
  fps?: number;
}> = ({ count = 72, warpSpeed = 1.4, color = "#e0f2fe", width = 1080, height = 1920, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const stars = computeStarfieldWarp(count, frame / Math.max(1, fps), width, height, warpSpeed);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", mixBlendMode: "screen" }}>
      <svg width={width} height={height}>
        {stars.map((s, i) => (
          <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={color} strokeWidth={s.size} strokeLinecap="round" opacity={s.opacity} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

// ─── 6. FireAura2D ───────────────────────────────────────────────────────────

export type AuraTheme = "gold" | "blue" | "crimson" | "violet";

const AURA_PALETTES: Record<AuraTheme, [string, string]> = {
  gold: ["#facc15", "#f97316"],
  blue: ["#38bdf8", "#2563eb"],
  crimson: ["#fb7185", "#dc2626"],
  violet: ["#c084fc", "#7c3aed"],
};

/** Layered anime power-up / energy flame aura around an anchor coordinate. */
export const FireAura2D: React.FC<{
  xPct?: number;
  yPct?: number;
  scale?: number;
  palette?: AuraTheme;
  intensity?: number;
  frame?: number;
  fps?: number;
}> = ({ xPct = 0.5, yPct = 0.62, scale = 1, palette = "gold", intensity = 0.8, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = frame / Math.max(1, fps);
  const [inner, outer] = AURA_PALETTES[palette] ?? AURA_PALETTES.gold;
  const pulse = 0.92 + 0.1 * Math.sin(t * 14);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", mixBlendMode: "screen", opacity: clamp01(intensity) }}>
      <div
        style={{
          position: "absolute",
          left: `${(xPct * 100).toFixed(1)}%`,
          top: `${(yPct * 100).toFixed(1)}%`,
          width: 480 * scale * pulse,
          height: 680 * scale * pulse,
          transform: "translate(-50%, -50%)",
          borderRadius: "50% 50% 42% 42%",
          background: `radial-gradient(ellipse at 50% 62%, #ffffffaa 0%, ${inner}cc 28%, ${outer}66 56%, transparent 74%)`,
          filter: "blur(18px)",
        }}
      />
    </AbsoluteFill>
  );
};

// ─── 7. SpotlightCone2D ──────────────────────────────────────────────────────

/** Theatrical / documentary noir spotlight cone focusing onto (targetXPct, targetYPct). */
export const SpotlightCone2D: React.FC<{
  targetXPct?: number;
  targetYPct?: number;
  radiusPct?: number;
  dimStrength?: number;
  sweep?: boolean;
  frame?: number;
  fps?: number;
}> = ({ targetXPct = 0.5, targetYPct = 0.45, radiusPct = 34, dimStrength = 0.72, sweep = false, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = frame / Math.max(1, fps);
  const x = (targetXPct + (sweep ? Math.sin(t * 1.1) * 0.14 : 0)) * 100;
  const y = (targetYPct + (sweep ? Math.cos(t * 0.8) * 0.06 : 0)) * 100;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background: `radial-gradient(circle ${radiusPct}% at ${x.toFixed(1)}% ${y.toFixed(1)}%, transparent 0%, rgba(4,6,12,${(dimStrength * 0.45).toFixed(2)}) 58%, rgba(4,6,12,${dimStrength.toFixed(2)}) 100%)`,
      }}
    />
  );
};

// ─── 8. WaterRipple2D ────────────────────────────────────────────────────────

export const WaterRipple2D: React.FC<{
  xPct?: number;
  yPct?: number;
  rings?: number;
  maxRadius?: number;
  color?: string;
  speed?: number;
  frame?: number;
  fps?: number;
}> = ({ xPct = 0.5, yPct = 0.5, rings = 3, maxRadius = 260, color = "#bae6fd", speed = 0.85, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = (frame / Math.max(1, fps)) * speed;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: rings }, (_, i) => {
        const p = (t + i / Math.max(1, rings)) % 1;
        const r = p * maxRadius;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${(xPct * 100).toFixed(1)}%`,
              top: `${(yPct * 100).toFixed(1)}%`,
              width: r * 2,
              height: r * 2,
              borderRadius: 9999,
              border: `3px solid ${color}`,
              transform: "translate(-50%, -50%)",
              opacity: clamp01((1 - p) * 0.72),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ─── 9. ComicHalftone2D ──────────────────────────────────────────────────────

/** Spider-Verse / manga crisp SVG halftone dot vignette overlay. */
export const ComicHalftone2D: React.FC<{
  color?: string;
  opacity?: number;
  dotSpacing?: number;
  dotRadius?: number;
}> = ({ color = "#000000", opacity = 0.16, dotSpacing = 18, dotRadius = 3.2 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      opacity: clamp01(opacity),
      maskImage: "radial-gradient(ellipse at center, transparent 48%, black 100%)",
      WebkitMaskImage: "radial-gradient(ellipse at center, transparent 48%, black 100%)",
    }}
  >
    <svg width="100%" height="100%">
      <defs>
        <pattern id="comic-halftone-dots" width={dotSpacing} height={dotSpacing} patternUnits="userSpaceOnUse">
          <circle cx={dotSpacing / 2} cy={dotSpacing / 2} r={dotRadius} fill={color} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#comic-halftone-dots)" />
    </svg>
  </AbsoluteFill>
);

// ─── 10. VfxLayerStack2D (One-Line Coordinated VFX Presets) ──────────────────

export const VFX_STACK_PRESETS = [
  "cinematicWarm",
  "cyberStrike",
  "animeHype",
  "stormDrama",
  "retroDoc",
  "mysteryNoir",
] as const;

export type VfxStackPreset = (typeof VFX_STACK_PRESETS)[number];

/** One-line coordinated 2D VFX preset layer stack (zero grain over 3D <View>). */
export const VfxLayerStack2D: React.FC<{
  preset: VfxStackPreset;
  intensity?: number;
  frame?: number;
  fps?: number;
}> = ({ preset, intensity = 1, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const k = clamp01(intensity);
  const fade = interpolate(k, [0, 1], [0, 1], CLAMP);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: fade }}>
      {preset === "cinematicWarm" && (
        <>
          <LightLeak2D palette="warmSunset" intensity={0.28} frame={frame} fps={fps} />
          <LensFlare2D xPct={0.78} yPct={0.2} color="#ffb86b" intensity={0.45} frame={frame} fps={fps} />
        </>
      )}
      {preset === "cyberStrike" && (
        <>
          <LightLeak2D palette="cyberCyan" intensity={0.26} frame={frame} fps={fps} />
          <ScanlineHud2D label="SYS // ONLINE" sublabel="9:16 30FPS" accentColor="#38bdf8" scanlineOpacity={0.07} frame={frame} fps={fps} />
        </>
      )}
      {preset === "animeHype" && (
        <>
          <SpeedTunnel2D count={34} color="#fde047" opacity={0.45} frame={frame} fps={fps} />
          <EmberDrift2D count={26} color="#fb923c" frame={frame} fps={fps} />
          <ComicHalftone2D opacity={0.14} />
        </>
      )}
      {preset === "stormDrama" && (
        <>
          <WeatherOverlay2D kind="rain" count={52} opacity={0.5} frame={frame} fps={fps} />
          <SpotlightCone2D targetXPct={0.5} targetYPct={0.42} radiusPct={44} dimStrength={0.52} frame={frame} fps={fps} />
        </>
      )}
      {preset === "retroDoc" && (
        <>
          <VhsRetroOverlay2D intensity={0.8} frame={frame} fps={fps} />
          <LightLeak2D palette="amberBurn" intensity={0.18} frame={frame} fps={fps} />
        </>
      )}
      {preset === "mysteryNoir" && (
        <>
          <SpotlightCone2D targetXPct={0.5} targetYPct={0.44} radiusPct={36} dimStrength={0.68} sweep frame={frame} fps={fps} />
          <EmberDrift2D count={18} color="#94a3b8" frame={frame} fps={fps} />
        </>
      )}
    </AbsoluteFill>
  );
};
