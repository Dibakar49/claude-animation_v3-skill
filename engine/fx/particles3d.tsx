// Deterministic 2D & 3D particle/atmosphere helpers (SteamPuffs, SmokePlume, DustMotes, Spark2D, Grade2D, Vignette2D).
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { h1 } from "../core/random.ts";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import type { V3 } from "../core/types.ts";

const boxCache = new Map<string, THREE.BoxGeometry>();
const coneCache = new Map<string, THREE.ConeGeometry>();
const sphCache = new Map<string, THREE.SphereGeometry>();
const boxG = (w: number, h: number, d: number) => {
  const k = `${w},${h},${d}`;
  let g = boxCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); boxCache.set(k, g); }
  return g;
};
const coneG = (r: number, h: number, s = 8) => {
  const k = `${r},${h},${s}`;
  let g = coneCache.get(k);
  if (!g) { g = new THREE.ConeGeometry(r, h, s); coneCache.set(k, g); }
  return g;
};
const sphG = (r = 1, s = 12) => {
  const k = `${r},${s}`;
  let g = sphCache.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, s, s); sphCache.set(k, g); }
  return g;
};

export const SteamPuffs: React.FC<{ p: V3; t: number; scale?: number; intensity?: number; color?: string }> = ({ p, t, scale = 1, intensity = 1, color = "#ff5a5f" }) => {
  if (intensity <= 0.05) return null;
  const k = Math.min(1, Math.max(0.2, intensity));
  const pulse = 0.85 + 0.2 * Math.sin(t * 14);
  return (
    <group position={p} scale={scale}>
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 0.21, 0.04, 0.08]} rotation={[0, 0, side * -0.35]} scale={pulse * k}>
          <mesh geometry={boxG(0.055, 0.016, 0.016)} position={[-0.015, 0.015, 0]} rotation={[0, 0, 0.7]}>
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh geometry={boxG(0.055, 0.016, 0.016)} position={[0.015, -0.015, 0]} rotation={[0, 0, 0.7]}>
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh geometry={coneG(0.022, 0.09, 8)} position={[side * 0.05, 0.04, 0]} rotation={[0, 0, side * -1.1]}>
            <meshBasicMaterial color="#fff3e0" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const SmokePlume: React.FC<{ p: V3; t: number; dir?: V3; scale?: number; count?: number; speed?: number; color?: string }> = ({
  p,
  t,
  dir = [0, 1, -0.6],
  scale = 1,
  count = 12,
  speed = 0.85,
  color = "#6d646b",
}) => (
  <group position={p} scale={scale}>
    {Array.from({ length: count }, (_, i) => {
      const ph = (t * speed + i / count) % 1;
      const sway = Math.sin(ph * 5.2 + i * 1.3) * 0.14 * ph;
      const r = 0.14 + ph * 0.58;
      const op = Math.max(0.08, (1 - ph * 0.85) * 0.9);
      return (
        <mesh key={i} geometry={sphG(1, 14)} position={[dir[0] * ph * 3.2 + sway, dir[1] * ph * 2.8, dir[2] * ph * 3.2 + sway * 0.5]} scale={[r, r * 0.88, r]} userData={{ outline: false }}>
          <meshStandardMaterial color={color} transparent opacity={op} roughness={0.95} />
        </mesh>
      );
    })}
  </group>
);

export const DustMotes: React.FC<{ center: V3; spread?: V3; t: number; count?: number; color?: string }> = ({ center, spread = [3, 2, 2], t, count = 16, color = "#fff3d6" }) => (
  <group position={center}>
    {Array.from({ length: count }, (_, i) => {
      const x0 = (h1(i * 3 + 1) - 0.5) * spread[0];
      const y0 = (h1(i * 3 + 2) - 0.5) * spread[1];
      const z0 = (h1(i * 3 + 3) - 0.5) * spread[2];
      const x = x0 + Math.sin(t * 0.55 + i) * 0.12;
      const y = y0 + Math.cos(t * 0.42 + i * 1.7) * 0.1;
      const s = 0.012 + h1(i + 19) * 0.014;
      return (
        <mesh key={i} geometry={sphG(1, 8)} position={[x, y, z0]} scale={s} userData={{ outline: false }}>
          <meshBasicMaterial color={color} transparent opacity={0.55} />
        </mesh>
      );
    })}
  </group>
);

export const Grade2D: React.FC<{ tint?: string; opacity?: number }> = ({ tint = "#735b49", opacity = 0.16 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ backgroundColor: tint, mixBlendMode: "soft-light", opacity }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.12), transparent 28%, transparent 72%, rgba(0,0,0,0.24))" }} />
  </AbsoluteFill>
);

export const Vignette2D: React.FC<{ strength?: number }> = ({ strength = 0.24 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${strength}) 100%)` }} />
);

export const SunShafts: React.FC<{ position?: V3; count?: number; color?: string; opacity?: number; height?: number; tilt?: number }> = ({
  position = [0, 3.8, -2.5],
  count = 3,
  color = "#ffe8b8",
  opacity = 0.14,
  height = 8.5,
  tilt = -0.32,
}) => (
  <group position={position} rotation={[0, 0, tilt]}>
    {Array.from({ length: count }, (_, i) => (
      <mesh key={i} position={[(i - (count - 1) / 2) * 1.4, -height * 0.25, -i * 0.25]} userData={{ outline: false }}>
        <coneGeometry args={[0.85 + i * 0.18, height, 12, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * (0.85 + (i % 2) * 0.3)} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

export const GroundGlow: React.FC<{ position?: V3; radius?: number; color?: string; opacity?: number }> = ({
  position = [0, 0.015, 0],
  radius = 1.4,
  color = "#ffcf7d",
  opacity = 0.24,
}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
    <circleGeometry args={[radius, 36]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

export const Spark2D: React.FC<{ size?: number; delay?: number; color?: string; rays?: number; frame?: number; fps?: number }> = ({
  size = 140,
  delay = 0,
  color = MOTION_THEME.colors.accent,
  rays = 12,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const f = Math.max(0, frame - delay);
  const scale = spring({ frame: f, fps, config: MOTION_THEME.spring.bouncy });
  const rot = spring({ frame: f, fps, config: MOTION_THEME.spring.smooth });
  return (
    <div style={{ position: "relative", width: size, height: size, opacity: frame < delay ? 0 : 1, transform: `scale(${scale}) rotate(${interpolate(rot, [0, 1], [-120, 0], CLAMP)}deg)`, filter: `drop-shadow(0 0 ${size * 0.22}px ${color}66)` }}>
      {Array.from({ length: rays }).map((_, i) => {
        const p = spring({ frame: Math.max(0, frame - delay - i * 1.2), fps, config: MOTION_THEME.spring.snappy });
        return (
          <div
            key={i}
            style={{ position: "absolute", left: "50%", top: "50%", width: size * 0.085, height: size * 0.46 * p, background: color, borderRadius: size, transformOrigin: "50% 0%", transform: `translateX(-50%) rotate(${(360 / rays) * i}deg) translateY(${size * 0.07}px)` }}
          />
        );
      })}
    </div>
  );
};

// ─── Track 3: 3D Atmospheric & Energy VFX (all outline: false for clean toon ink) ──

/** Angled falling 3D rain streaks with deterministic wind slant and height wrap. */
export const RainStreaks3D: React.FC<{
  center?: V3;
  spread?: V3;
  t: number;
  count?: number;
  speed?: number;
  slant?: number;
  color?: string;
}> = ({ center = [0, 2.5, 0], spread = [8, 6, 6], t, count = 48, speed = 7.5, slant = -0.18, color = "#bae6fd" }) => (
  <group position={center}>
    {Array.from({ length: count }, (_, i) => {
      const x0 = (h1(i * 5 + 11) - 0.5) * spread[0];
      const z0 = (h1(i * 5 + 12) - 0.5) * spread[2];
      const phase = h1(i * 5 + 13);
      const prog = (phase + (t * speed) / Math.max(0.5, spread[1])) % 1;
      const y = (0.5 - prog) * spread[1];
      const x = x0 + slant * prog * spread[1];
      return (
        <mesh
          key={i}
          geometry={boxG(0.014, 0.42, 0.014)}
          position={[x, y, z0]}
          rotation={[0, 0, slant]}
          userData={{ outline: false }}
        >
          <meshBasicMaterial color={color} transparent opacity={0.48} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Gently swirling 3D snowflakes with sinusoidal drift and depth distribution. */
export const SnowFall3D: React.FC<{
  center?: V3;
  spread?: V3;
  t: number;
  count?: number;
  speed?: number;
  color?: string;
}> = ({ center = [0, 2.4, 0], spread = [8, 6, 6], t, count = 42, speed = 1.1, color = "#f8fafc" }) => (
  <group position={center}>
    {Array.from({ length: count }, (_, i) => {
      const x0 = (h1(i * 7 + 21) - 0.5) * spread[0];
      const z0 = (h1(i * 7 + 22) - 0.5) * spread[2];
      const phase = h1(i * 7 + 23);
      const prog = (phase + (t * speed) / Math.max(0.5, spread[1])) % 1;
      const y = (0.5 - prog) * spread[1];
      const swayX = Math.sin(t * 1.4 + i * 1.7) * 0.28;
      const swayZ = Math.cos(t * 1.1 + i * 2.1) * 0.22;
      const s = 0.022 + h1(i * 7 + 24) * 0.026;
      return (
        <mesh key={i} geometry={sphG(1, 8)} position={[x0 + swayX, y, z0 + swayZ]} scale={s} userData={{ outline: false }}>
          <meshBasicMaterial color={color} transparent opacity={0.78} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Warm glowing nocturnal fireflies / magic spores orbiting smoothly with pulsing scale. */
export const Fireflies3D: React.FC<{
  center?: V3;
  spread?: V3;
  t: number;
  count?: number;
  color?: string;
}> = ({ center = [0, 1.4, 0], spread = [5, 2.5, 4], t, count = 24, color = "#fde047" }) => (
  <group position={center}>
    {Array.from({ length: count }, (_, i) => {
      const x0 = (h1(i * 6 + 31) - 0.5) * spread[0];
      const y0 = (h1(i * 6 + 32) - 0.5) * spread[1];
      const z0 = (h1(i * 6 + 33) - 0.5) * spread[2];
      const x = x0 + Math.sin(t * (0.7 + h1(i + 40) * 0.6) + i) * 0.45;
      const y = y0 + Math.cos(t * (0.6 + h1(i + 50) * 0.5) + i * 1.4) * 0.32;
      const z = z0 + Math.sin(t * 0.5 + i * 2.1) * 0.35;
      const pulse = 0.55 + 0.45 * Math.sin(t * (3.2 + (i % 4)) + i * 1.9);
      return (
        <mesh key={i} geometry={sphG(1, 8)} position={[x, y, z]} scale={0.028 * (0.7 + 0.5 * pulse)} userData={{ outline: false }}>
          <meshBasicMaterial color={color} transparent opacity={0.35 + 0.6 * pulse} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Pure deterministic 3D jagged lightning / energy beam segments between `from` and `to`. */
export const EnergyArc3D: React.FC<{
  from: V3;
  to: V3;
  t: number;
  segments?: number;
  jitter?: number;
  color?: string;
  thickness?: number;
}> = ({ from, to, t, segments = 8, jitter = 0.24, color = "#38bdf8", thickness = 0.032 }) => {
  const stepSeed = Math.floor(t * 15);
  const pts: V3[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const env = i === 0 || i === segments ? 0 : Math.sin(u * Math.PI);
    const jx = (h1(stepSeed * 31 + i * 7 + 1) - 0.5) * 2 * jitter * env;
    const jy = (h1(stepSeed * 31 + i * 7 + 2) - 0.5) * 2 * jitter * env;
    const jz = (h1(stepSeed * 31 + i * 7 + 3) - 0.5) * 2 * jitter * env;
    pts.push([
      from[0] + (to[0] - from[0]) * u + jx,
      from[1] + (to[1] - from[1]) * u + jy,
      from[2] + (to[2] - from[2]) * u + jz,
    ]);
  }
  return (
    <group>
      {pts.slice(0, -1).map((a, i) => {
        const b = pts[i + 1];
        const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const dz = b[2] - a[2];
        const len = Math.max(0.001, Math.hypot(dx, dy, dz));
        const dir = new THREE.Vector3(dx, dy, dz).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const euler = new THREE.Euler().setFromQuaternion(quat);
        return (
          <mesh key={i} geometry={boxG(thickness, len, thickness)} position={mid} rotation={[euler.x, euler.y, euler.z]} userData={{ outline: false }}>
            <meshBasicMaterial color={color} transparent opacity={0.92} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Expanding 3D ground impact shockwave ring starting at `startT`. */
export const ShockRing3D: React.FC<{
  position?: V3;
  t: number;
  startT: number;
  duration?: number;
  maxRadius?: number;
  color?: string;
}> = ({ position = [0, 0.04, 0], t, startT, duration = 0.65, maxRadius = 2.8, color = "#ffd23f" }) => {
  if (t < startT || t > startT + duration) return null;
  const u = Math.max(0, Math.min(1, (t - startT) / Math.max(0.05, duration)));
  const eased = 1 - Math.pow(1 - u, 4);
  const rad = 0.2 + eased * maxRadius;
  const op = (1 - u) * 0.85;
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[rad, rad, 1]} userData={{ outline: false }}>
      <ringGeometry args={[0.82, 1.0, 36]} />
      <meshBasicMaterial color={color} transparent opacity={op} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

// ─── Track 3 Ultra: 3D Volumetric & Energy Vortex VFX (all outline: false) ───

/** Undulating 3D Aurora Borealis / sky energy ribbon curtain. */
export const AuroraRibbon3D: React.FC<{
  position?: V3;
  t: number;
  strips?: number;
  width?: number;
  height?: number;
  colorA?: string;
  colorB?: string;
  opacity?: number;
}> = ({
  position = [0, 5.2, -6],
  t,
  strips = 18,
  width = 11,
  height = 2.6,
  colorA = "#2dd4bf",
  colorB = "#a855f7",
  opacity = 0.34,
}) => (
  <group position={position}>
    {Array.from({ length: strips }, (_, i) => {
      const u = strips > 1 ? i / (strips - 1) : 0.5;
      const x = (u - 0.5) * width;
      const z = Math.sin(u * Math.PI * 2.5 + t * 0.9) * 1.1;
      const y = Math.cos(u * Math.PI * 2 + t * 0.65) * 0.35;
      const hScale = 0.75 + 0.35 * Math.sin(u * Math.PI * 3 + t * 1.3);
      return (
        <mesh
          key={i}
          geometry={boxG((width / strips) * 1.25, height * hScale, 0.04)}
          position={[x, y, z]}
          rotation={[0, Math.cos(u * Math.PI * 2.5 + t * 0.9) * 0.35, 0]}
          userData={{ outline: false }}
        >
          <meshBasicMaterial color={i % 2 === 0 ? colorA : colorB} transparent opacity={opacity * Math.sin(u * Math.PI)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Swirling 3D power-up / energy vortex sparks spiraling around a subject. */
export const OrbitalSparks3D: React.FC<{
  center?: V3;
  t: number;
  count?: number;
  radius?: number;
  height?: number;
  speed?: number;
  color?: string;
}> = ({ center = [0, 0.2, 0], t, count = 26, radius = 0.95, height = 2.2, speed = 2.4, color = "#ffd23f" }) => (
  <group position={center}>
    {Array.from({ length: count }, (_, i) => {
      const phase = h1(i * 9 + 41);
      const prog = (phase + t * 0.45) % 1;
      const angle = t * speed + i * 1.1 + prog * Math.PI * 3;
      const r = radius * (0.7 + 0.35 * Math.sin(prog * Math.PI));
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = prog * height;
      const s = 0.025 + Math.sin(prog * Math.PI) * 0.045;
      return (
        <mesh key={i} geometry={sphG(1, 8)} position={[x, y, z]} scale={s} userData={{ outline: false }}>
          <meshBasicMaterial color={color} transparent opacity={Math.sin(prog * Math.PI) * 0.9} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Low-lying 3D ground mist / fog drift layers gliding across a scene floor. */
export const MistLayer3D: React.FC<{
  y?: number;
  spread?: number;
  t: number;
  count?: number;
  speed?: number;
  color?: string;
  opacity?: number;
}> = ({ y = 0.22, spread = 7, t, count = 10, speed = 0.45, color = "#dbeafe", opacity = 0.16 }) => (
  <group position={[0, y, 0]}>
    {Array.from({ length: count }, (_, i) => {
      const x0 = (h1(i * 7 + 61) - 0.5) * spread;
      const z0 = (h1(i * 7 + 62) - 0.5) * spread;
      const x = ((x0 + t * speed + spread / 2) % spread) - spread / 2;
      const r = 1.1 + h1(i * 7 + 63) * 1.6;
      return (
        <mesh key={i} position={[x, (i % 3) * 0.08, z0]} rotation={[-Math.PI / 2, 0, h1(i + 70) * Math.PI]} userData={{ outline: false }}>
          <circleGeometry args={[r, 24]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);
