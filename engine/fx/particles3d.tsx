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
