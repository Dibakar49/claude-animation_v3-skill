// Track 4 Ultra — Toon3D Studio Sets, Dialogue Choreographer & 3D Emote Bubbles.
// StudioStage3D, PodcastDesk3D, CyberRooftop3D, EmoteBubble3D, choreographDialogue().
// 100% deterministic (zero Math.random/Date.now); floors/glows set outline: false.
import React from "react";
import type { Cam, V3 } from "../../core/types.ts";
import type { FaceState, Pose } from "./Character3D.tsx";
import { actingAt, blendPoses, stageTwoShot, type ActingPreset, type TwoShotFocus } from "./director.ts";

// ─── 1. Dialogue Choreographer (Multi-Speaker Auto-Acting + Shot-Reverse-Shot) ─

export interface DialogueTurn {
  speaker: "A" | "B";
  startS: number;
  endS: number;
  preset?: ActingPreset;
  focus?: TwoShotFocus;
}

export interface ChoreographedDialogueState {
  activeSpeaker: "A" | "B" | null;
  poseA: Pose;
  faceA: FaceState;
  poseB: Pose;
  faceB: FaceState;
  cam: Cam;
  yawA: number;
  yawB: number;
}

/**
 * Pure deterministic two-character dialogue director:
 * drives active speaker acting, automatic listener nodding, smooth pose blending,
 * and cinema shot-reverse-shot camera framing.
 */
export function choreographDialogue(
  turns: readonly DialogueTurn[],
  t: number,
  leftPos: V3 = [-1.15, 0, 0],
  rightPos: V3 = [1.15, 0, 0],
  blendS = 0.25,
): ChoreographedDialogueState {
  const active = turns.find((tr) => t >= tr.startS && t < tr.endS) ?? null;
  const idleA = actingAt("listeningNod", t, 0.7);
  const idleB = actingAt("listeningNod", t + 1.1, 0.7);

  if (!active) {
    const shot = stageTwoShot(leftPos, rightPos, "both");
    return {
      activeSpeaker: null,
      poseA: idleA.pose,
      faceA: idleA.face,
      poseB: idleB.pose,
      faceB: idleB.face,
      cam: shot.cam,
      yawA: shot.leftYaw,
      yawB: shot.rightYaw,
    };
  }

  const blendIn = Math.max(0, Math.min(1, (t - active.startS) / Math.max(0.05, blendS)));
  const act = actingAt(active.preset ?? "hostExplain", t, 1);
  const focus: TwoShotFocus = active.focus ?? (active.speaker === "A" ? "overRight" : "overLeft");
  const shot = stageTwoShot(leftPos, rightPos, focus);

  if (active.speaker === "A") {
    return {
      activeSpeaker: "A",
      poseA: blendPoses(idleA.pose, act.pose, blendIn),
      faceA: act.face,
      poseB: idleB.pose,
      faceB: idleB.face,
      cam: shot.cam,
      yawA: shot.leftYaw,
      yawB: shot.rightYaw,
    };
  }
  return {
    activeSpeaker: "B",
    poseA: idleA.pose,
    faceA: idleA.face,
    poseB: blendPoses(idleB.pose, act.pose, blendIn),
    faceB: act.face,
    cam: shot.cam,
    yawA: shot.leftYaw,
    yawB: shot.rightYaw,
  };
}

// ─── 2. EmoteBubble3D ────────────────────────────────────────────────────────

export type EmoteKind = "idea" | "angry" | "question" | "love" | "shock" | "money";

const EMOTE_COLORS: Record<EmoteKind, string> = {
  idea: "#facc15",
  angry: "#ef4444",
  question: "#38bdf8",
  love: "#f43f5e",
  shock: "#fb923c",
  money: "#22c55e",
};

/** Floating 3D comic reaction badge above a character's head with bobbing glow. */
export const EmoteBubble3D: React.FC<{
  position: V3;
  kind: EmoteKind;
  t: number;
  scale?: number;
}> = ({ position, kind, t, scale = 1 }) => {
  const col = EMOTE_COLORS[kind] ?? "#facc15";
  const bob = Math.sin(t * 4.5) * 0.06;
  const spin = Math.sin(t * 2.2) * 0.22;

  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, spin, 0]} scale={scale}>
      {/* Soft glow halo */}
      <mesh userData={{ outline: false }}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshBasicMaterial color={col} transparent opacity={0.24} depthWrite={false} />
      </mesh>
      {/* Core icon geometry */}
      {kind === "idea" && (
        <mesh>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.6} roughness={0.3} />
        </mesh>
      )}
      {kind === "angry" && (
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} roughness={0.4} />
        </mesh>
      )}
      {kind === "question" && (
        <mesh>
          <torusGeometry args={[0.11, 0.036, 10, 20]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} roughness={0.35} />
        </mesh>
      )}
      {kind === "love" && (
        <mesh scale={[1.15, 1, 0.7]}>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.55} roughness={0.35} />
        </mesh>
      )}
      {kind === "shock" && (
        <mesh>
          <coneGeometry args={[0.12, 0.28, 6]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.6} roughness={0.35} />
        </mesh>
      )}
      {kind === "money" && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.04, 18]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} metalness={0.3} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
};

// ─── 3. StudioStage3D (YouTube / Creator Cyclorama Studio) ───────────────────

export const StudioStage3D: React.FC<{ accentColor?: string; floorColor?: string }> = ({
  accentColor = "#38bdf8",
  floorColor = "#131722",
}) => (
  <group>
    {/* Dark reflective studio floor */}
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[24, 24]} />
      <meshStandardMaterial color={floorColor} roughness={0.38} metalness={0.18} />
    </mesh>
    {/* Cyclorama backdrop wall */}
    <mesh position={[0, 4, -5.5]} userData={{ outline: false }}>
      <planeGeometry args={[20, 12]} />
      <meshStandardMaterial color="#181e2c" roughness={0.9} />
    </mesh>
    {/* Neon studio halo ring behind host */}
    <mesh position={[0, 2.1, -3.2]} userData={{ outline: false }}>
      <torusGeometry args={[1.65, 0.055, 12, 48]} />
      <meshBasicMaterial color={accentColor} />
    </mesh>
    {/* Acoustic vertical slat panels */}
    {[-3.2, -2.4, 2.4, 3.2].map((x, i) => (
      <mesh key={i} position={[x, 2.2, -4.8]} userData={{ outline: false }}>
        <boxGeometry args={[0.42, 4.4, 0.14]} />
        <meshStandardMaterial color="#252e42" roughness={0.85} />
      </mesh>
    ))}
  </group>
);

// ─── 4. PodcastDesk3D (Two-Host Podcast / Interview Studio) ──────────────────

export const PodcastDesk3D: React.FC<{ accentColor?: string }> = ({ accentColor = "#f59e0b" }) => (
  <group>
    {/* Studio floor */}
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[22, 22]} />
      <meshStandardMaterial color="#18141c" roughness={0.7} />
    </mesh>
    {/* Warm wood backdrop */}
    <mesh position={[0, 3.6, -4.4]} userData={{ outline: false }}>
      <planeGeometry args={[18, 10]} />
      <meshStandardMaterial color="#271f2c" roughness={0.92} />
    </mesh>
    {/* Podcast table */}
    <mesh position={[0, 0.78, 0.35]} castShadow receiveShadow>
      <boxGeometry args={[3.2, 0.12, 1.05]} />
      <meshStandardMaterial color="#6b4423" roughness={0.62} />
    </mesh>
    {/* Table legs */}
    {[-1.35, 1.35].map((x, i) => (
      <mesh key={i} position={[x, 0.38, 0.35]}>
        <boxGeometry args={[0.1, 0.76, 0.85]} />
        <meshStandardMaterial color="#1f2430" roughness={0.6} />
      </mesh>
    ))}
    {/* Dual studio microphones */}
    {[-0.78, 0.78].map((x, i) => (
      <group key={i} position={[x, 0.84, 0.25]}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.022, 0.028, 0.32, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.36, 0]} rotation={[0.25, 0, 0]}>
          <capsuleGeometry args={[0.055, 0.1, 6, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
      </group>
    ))}
    {/* Glowing ON-AIR wall sign */}
    <mesh position={[0, 2.7, -3.9]} userData={{ outline: false }}>
      <boxGeometry args={[1.6, 0.42, 0.08]} />
      <meshBasicMaterial color={accentColor} />
    </mesh>
  </group>
);

// ─── 5. CyberRooftop3D (Neon Night Skyline Rooftop) ──────────────────────────

export const CyberRooftop3D: React.FC<{ neonA?: string; neonB?: string }> = ({
  neonA = "#38bdf8",
  neonB = "#f43f5e",
}) => (
  <group>
    {/* Concrete rooftop deck */}
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[14, 12]} />
      <meshStandardMaterial color="#1a1f2e" roughness={0.65} />
    </mesh>
    {/* Rooftop parapet ledge */}
    <mesh position={[0, 0.42, -3.4]}>
      <boxGeometry args={[12, 0.85, 0.35]} />
      <meshStandardMaterial color="#273046" roughness={0.8} />
    </mesh>
    {/* Glowing neon ledge trim */}
    <mesh position={[0, 0.87, -3.22]} userData={{ outline: false }}>
      <boxGeometry args={[11.6, 0.06, 0.06]} />
      <meshBasicMaterial color={neonA} />
    </mesh>
    {/* Distant skyline silhouette towers */}
    {[
      [-5.2, 3.2, -11, 1.8, 7.5, neonA],
      [-2.6, 4.4, -12.5, 2.1, 10.2, neonB],
      [0.4, 3.8, -13, 2.4, 8.8, neonA],
      [3.4, 4.8, -12, 2.0, 11.0, neonB],
      [6.0, 3.0, -11.5, 1.8, 7.0, neonA],
    ].map(([x, y, z, w, h, col], i) => (
      <group key={i} position={[x as number, y as number, z as number]}>
        <mesh userData={{ outline: false }}>
          <boxGeometry args={[w as number, h as number, 1.8]} />
          <meshStandardMaterial color="#0e1320" roughness={0.9} />
        </mesh>
        <mesh position={[0, (h as number) * 0.38, 0.92]} userData={{ outline: false }}>
          <boxGeometry args={[(w as number) * 0.72, 0.14, 0.04]} />
          <meshBasicMaterial color={col as string} />
        </mesh>
      </group>
    ))}
  </group>
);
