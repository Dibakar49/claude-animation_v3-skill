// Track 4 Apex — Toon3D Broadcast/Drama/Sci-Fi 3D Sets & Character Entrance Physics:
// NewsroomDesk3D, CourtroomStage3D, SpaceStationDeck3D, computeCharacterEntrance().
// 100% deterministic (zero Math.random/Date.now); floors/glows set outline: false.
import React from "react";
import type { V3 } from "../../core/types.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

// ─── 1. computeCharacterEntrance (Physics-based 3D Character Entrances) ──────

export type CharacterEntranceKind = "dropBounce" | "slideLeft" | "slideRight" | "popScale" | "heroLand";

export interface CharacterEntranceTransform {
  offsetX: number;
  offsetY: number;
  scale: V3;
  landingImpact: boolean;
}

/** Pure deterministic 3D character entrance motion with Disney squash-and-stretch settle. */
export function computeCharacterEntrance(
  kind: CharacterEntranceKind,
  progress: number,
): CharacterEntranceTransform {
  const u = clamp01(progress);
  if (u >= 1) {
    return { offsetX: 0, offsetY: 0, scale: [1, 1, 1], landingImpact: false };
  }

  if (kind === "dropBounce") {
    // Drops from y=3.2 and bounces once with squash on landing
    if (u < 0.65) {
      const f = u / 0.65;
      const y = (1 - f * f) * 3.2;
      const stretch = 1 + f * 0.14;
      return { offsetX: 0, offsetY: y, scale: [1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch)], landingImpact: f > 0.92 };
    }
    const b = (u - 0.65) / 0.35;
    const squash = Math.sin(b * Math.PI) * 0.18 * (1 - b);
    return { offsetX: 0, offsetY: 0, scale: [1 + squash, 1 - squash, 1 + squash], landingImpact: b < 0.2 };
  }

  if (kind === "heroLand") {
    if (u < 0.55) {
      const f = u / 0.55;
      const y = (1 - f * f) * 4.4;
      return { offsetX: 0, offsetY: y, scale: [0.9, 1.18, 0.9], landingImpact: f > 0.9 };
    }
    const b = (u - 0.55) / 0.45;
    const sq = Math.sin(b * Math.PI) * 0.24 * (1 - b * 0.6);
    return { offsetX: 0, offsetY: 0, scale: [1 + sq, 1 - sq, 1 + sq], landingImpact: b < 0.25 };
  }

  if (kind === "slideLeft" || kind === "slideRight") {
    const dir = kind === "slideLeft" ? -1 : 1;
    const ease = 1 - Math.pow(1 - u, 4);
    const overshoot = Math.sin(u * Math.PI) * 0.08;
    return { offsetX: dir * (1 - ease) * 3.8, offsetY: 0, scale: [1 + overshoot, 1 - overshoot * 0.5, 1], landingImpact: false };
  }

  // popScale
  const overshoot = u < 0.7 ? (u / 0.7) * 1.14 : 1.14 - ((u - 0.7) / 0.3) * 0.14;
  const s = Math.max(0.01, overshoot);
  return { offsetX: 0, offsetY: 0, scale: [s, s, s], landingImpact: false };
}

// ─── 2. NewsroomDesk3D (Breaking-News Broadcast Anchor Studio) ───────────────

export const NewsroomDesk3D: React.FC<{ accentColor?: string }> = ({ accentColor = "#ef4444" }) => (
  <group>
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[24, 24]} />
      <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.25} />
    </mesh>
    {/* Studio curved backdrop */}
    <mesh position={[0, 3.8, -5.2]} userData={{ outline: false }}>
      <planeGeometry args={[18, 10]} />
      <meshStandardMaterial color="#172554" roughness={0.85} />
    </mesh>
    {/* Dual glowing broadcast screens */}
    {[-2.4, 2.4].map((x, i) => (
      <mesh key={i} position={[x, 2.5, -4.6]} userData={{ outline: false }}>
        <boxGeometry args={[2.8, 1.6, 0.08]} />
        <meshBasicMaterial color={i === 0 ? "#1d4ed8" : "#0284c7"} />
      </mesh>
    ))}
    {/* Anchor desk */}
    <mesh position={[0, 0.52, 0.55]} castShadow receiveShadow>
      <boxGeometry args={[3.6, 1.04, 1.1]} />
      <meshStandardMaterial color="#1e293b" roughness={0.45} />
    </mesh>
    {/* Glowing BREAKING front LED strip */}
    <mesh position={[0, 0.78, 1.12]} userData={{ outline: false }}>
      <boxGeometry args={[3.4, 0.16, 0.04]} />
      <meshBasicMaterial color={accentColor} />
    </mesh>
  </group>
);

// ─── 3. CourtroomStage3D (High-Drama Legal / Investigation Stage) ────────────

export const CourtroomStage3D: React.FC = () => (
  <group>
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[22, 22]} />
      <meshStandardMaterial color="#3b2618" roughness={0.68} />
    </mesh>
    {/* Mahogany paneled wall */}
    <mesh position={[0, 3.8, -4.8]} userData={{ outline: false }}>
      <planeGeometry args={[18, 10]} />
      <meshStandardMaterial color="#4a2c1a" roughness={0.85} />
    </mesh>
    {/* Raised judge's bench */}
    <mesh position={[0, 0.68, -1.6]} castShadow receiveShadow>
      <boxGeometry args={[4.4, 1.36, 1.25]} />
      <meshStandardMaterial color="#5c361e" roughness={0.62} />
    </mesh>
    {/* Brass seal medallion */}
    <mesh position={[0, 2.8, -4.65]} rotation={[Math.PI / 2, 0, 0]} userData={{ outline: false }}>
      <cylinderGeometry args={[0.55, 0.55, 0.06, 24]} />
      <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
    </mesh>
    {/* Witness stand rail */}
    <mesh position={[2.2, 0.55, 0.35]} castShadow>
      <boxGeometry args={[1.35, 1.1, 1.15]} />
      <meshStandardMaterial color="#6b3e22" roughness={0.65} />
    </mesh>
  </group>
);

// ─── 4. SpaceStationDeck3D (Sci-Fi Orbital Observation Deck) ─────────────────

export const SpaceStationDeck3D: React.FC<{ accentColor?: string }> = ({ accentColor = "#38bdf8" }) => (
  <group>
    {/* Metallic deck floor */}
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[20, 20]} />
      <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.35} />
    </mesh>
    {/* Deep space viewport backdrop */}
    <mesh position={[0, 3.6, -6.4]} userData={{ outline: false }}>
      <planeGeometry args={[22, 12]} />
      <meshBasicMaterial color="#050814" />
    </mesh>
    {/* Viewport structural hull ribs */}
    {[-3.6, 0, 3.6].map((x, i) => (
      <mesh key={i} position={[x, 3.2, -5.2]}>
        <boxGeometry args={[0.32, 6.8, 0.35]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.4} />
      </mesh>
    ))}
    {/* Central holographic console table */}
    <mesh position={[0, 0.48, 0.8]}>
      <cylinderGeometry args={[0.85, 0.65, 0.96, 16]} />
      <meshStandardMaterial color="#334155" roughness={0.48} metalness={0.3} />
    </mesh>
    {/* Glowing holo emitter ring */}
    <mesh position={[0, 0.98, 0.8]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
      <ringGeometry args={[0.45, 0.72, 28]} />
      <meshBasicMaterial color={accentColor} transparent opacity={0.85} depthWrite={false} />
    </mesh>
  </group>
);
