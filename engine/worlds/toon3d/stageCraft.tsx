// Track 4 Ultra — High-Detail Toon3D Studio Sets, Dialogue Choreographer & 3D Emote Bubbles.
// StudioStage3D, PodcastDesk3D, CyberRooftop3D, EmoteBubble3D, choreographDialogue().
// 100% deterministic (zero Math.random/Date.now); floors, walls, screens & glows set outline: false.
import React, { useMemo } from "react";
import * as THREE from "three";
import { h1 } from "../../core/random.ts";
import type { Cam, V3 } from "../../core/types.ts";
import type { FaceState, Pose } from "./Character3D.tsx";
import { actingAt, blendPoses, stageTwoShot, type ActingPreset, type TwoShotFocus } from "./director.ts";

// ─── Helper CanvasTextures (deterministic, SSR-safe) ─────────────────────────

function makeCv(w: number, h: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  return ctx ? { c, ctx } : null;
}

function makeOnAirTex(accent: string): THREE.CanvasTexture | null {
  const cv = makeCv(512, 160);
  if (!cv) return null;
  const { c, ctx } = cv;
  ctx.fillStyle = "#181116";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.fillStyle = accent;
  ctx.font = "900 84px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ON AIR", 256, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkylineWindowTex(neonA: string, neonB: string, seed = 7): THREE.CanvasTexture | null {
  const cv = makeCv(128, 256);
  if (!cv) return null;
  const { c, ctx } = cv;
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, 128, 256);
  for (let r = 0; r < 16; r++) {
    for (let col = 0; col < 8; col++) {
      const lit = h1(r * 31 + col * 17 + seed);
      if (lit > 0.56) {
        ctx.fillStyle = lit > 0.9 ? neonA : lit > 0.8 ? neonB : lit > 0.68 ? "#fde68a" : "#93c5fd";
        ctx.fillRect(col * 15 + 5, r * 15 + 4, 8, 9);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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
    return { activeSpeaker: null, poseA: idleA.pose, faceA: idleA.face, poseB: idleB.pose, faceB: idleB.face, cam: shot.cam, yawA: shot.leftYaw, yawB: shot.rightYaw };
  }

  const blendIn = Math.max(0, Math.min(1, (t - active.startS) / Math.max(0.05, blendS)));
  const act = actingAt(active.preset ?? "hostExplain", t, 1);
  const focus: TwoShotFocus = active.focus ?? (active.speaker === "A" ? "overRight" : "overLeft");
  const shot = stageTwoShot(leftPos, rightPos, focus);

  if (active.speaker === "A") {
    return { activeSpeaker: "A", poseA: blendPoses(idleA.pose, act.pose, blendIn), faceA: act.face, poseB: idleB.pose, faceB: idleB.face, cam: shot.cam, yawA: shot.leftYaw, yawB: shot.rightYaw };
  }
  return { activeSpeaker: "B", poseA: idleA.pose, faceA: idleA.face, poseB: blendPoses(idleB.pose, act.pose, blendIn), faceB: act.face, cam: shot.cam, yawA: shot.leftYaw, yawB: shot.rightYaw };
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
      <mesh userData={{ outline: false }}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshBasicMaterial color={col} transparent opacity={0.24} depthWrite={false} />
      </mesh>
      {kind === "idea" && <mesh><sphereGeometry args={[0.13, 14, 14]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.6} roughness={0.3} /></mesh>}
      {kind === "angry" && <mesh rotation={[0, 0, Math.PI / 4]}><octahedronGeometry args={[0.15, 0]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} roughness={0.4} /></mesh>}
      {kind === "question" && <mesh><torusGeometry args={[0.11, 0.036, 10, 20]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} roughness={0.35} /></mesh>}
      {kind === "love" && <mesh scale={[1.15, 1, 0.7]}><dodecahedronGeometry args={[0.13, 0]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.55} roughness={0.35} /></mesh>}
      {kind === "shock" && <mesh><coneGeometry args={[0.12, 0.28, 6]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.6} roughness={0.35} /></mesh>}
      {kind === "money" && <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.04, 18]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} metalness={0.3} roughness={0.3} /></mesh>}
    </group>
  );
};

// ─── 3. StudioStage3D (Rich Creator Cyclorama + Acoustic Wood Slats + Softboxes) ─

export const StudioStage3D: React.FC<{ accentColor?: string; floorColor?: string }> = ({
  accentColor = "#38bdf8",
  floorColor = "#131926",
}) => (
  <group>
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <planeGeometry args={[24, 24]} />
      <meshStandardMaterial color={floorColor} roughness={0.38} metalness={0.22} />
    </mesh>
    {/* Circular studio rug + subtle accent rim */}
    <mesh position={[0, 0.008, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
      <circleGeometry args={[2.6, 48]} />
      <meshStandardMaterial color="#232c40" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.011, 0.2]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
      <ringGeometry args={[2.5, 2.58, 48]} />
      <meshBasicMaterial color={accentColor} transparent opacity={0.65} />
    </mesh>

    {/* Backdrop wall + warm oak vertical acoustic slats */}
    <mesh position={[0, 4.0, -4.8]} userData={{ outline: false }}>
      <planeGeometry args={[22, 12]} />
      <meshStandardMaterial color="#161c2a" roughness={0.92} />
    </mesh>
    {Array.from({ length: 18 }, (_, i) => {
      const x = -5.4 + i * 0.64;
      if (Math.abs(x) < 1.9) return null;
      return (
        <mesh key={`sl-${i}`} position={[x, 2.6, -4.62]} userData={{ outline: false }}>
          <boxGeometry args={[0.24, 5.4, 0.14]} />
          <meshStandardMaterial color="#7a5132" roughness={0.72} />
        </mesh>
      );
    })}

    {/* Dual vertical glowing LED light tubes */}
    {[-2.15, 2.15].map((x) => (
      <mesh key={x} position={[x, 2.35, -4.2]} userData={{ outline: false }}>
        <cylinderGeometry args={[0.045, 0.045, 4.2, 12]} />
        <meshBasicMaterial color={accentColor} />
      </mesh>
    ))}
    {/* Neon studio halo ring + soft outer glow */}
    <mesh position={[0, 2.1, -3.5]} userData={{ outline: false }}>
      <torusGeometry args={[1.65, 0.06, 12, 56]} />
      <meshBasicMaterial color={accentColor} />
    </mesh>
    <mesh position={[0, 2.1, -3.55]} userData={{ outline: false }}>
      <torusGeometry args={[1.76, 0.14, 8, 56]} />
      <meshBasicMaterial color={accentColor} transparent opacity={0.22} />
    </mesh>

    {/* Grounded studio credenza with steel legs + books + potted plant */}
    <group position={[-2.9, 0.62, -3.5]}>
      {[-0.72, 0.72].map((lx) => (
        <mesh key={lx} position={[lx, -0.45, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.38, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh castShadow>
        <boxGeometry args={[1.8, 0.56, 0.55]} />
        <meshStandardMaterial color="#2a3346" roughness={0.55} />
      </mesh>
      <mesh position={[-0.45, 0.42, 0]}>
        <cylinderGeometry args={[0.16, 0.12, 0.28, 12]} />
        <meshStandardMaterial color="#d6c5b3" roughness={0.8} />
      </mesh>
      <mesh position={[-0.45, 0.72, 0]}>
        <icosahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial color="#2f855a" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0.35, 0.38, 0]}>
        <boxGeometry args={[0.45, 0.2, 0.32]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.65} />
      </mesh>
    </group>

    {/* Dual softbox key light stands */}
    {[-3.6, 3.6].map((x, i) => (
      <group key={`lt-${i}`} position={[x, 0, -1.8]}>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.03, 0.035, 2.7, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>
        <mesh position={[i === 0 ? 0.18 : -0.18, 2.65, 0.25]} rotation={[0.15, i === 0 ? 0.75 : -0.75, 0]} userData={{ outline: false }}>
          <boxGeometry args={[0.92, 0.68, 0.08]} />
          <meshBasicMaterial color={i === 0 ? "#fef3c7" : "#dbeafe"} />
        </mesh>
      </group>
    ))}
  </group>
);

// ─── 4. PodcastDesk3D (Warm Wood Two-Host Studio w/ Boom Mics & ON AIR Sign) ──

export const PodcastDesk3D: React.FC<{ accentColor?: string }> = ({ accentColor = "#f59e0b" }) => {
  const onAirTex = useMemo(() => makeOnAirTex(accentColor), [accentColor]);

  return (
    <group>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
        <planeGeometry args={[22, 22]} />
        <meshStandardMaterial color="#231814" roughness={0.65} />
      </mesh>
      {/* Backdrop wall + acoustic foam grid */}
      <mesh position={[0, 3.8, -4.4]} userData={{ outline: false }}>
        <planeGeometry args={[18, 10]} />
        <meshStandardMaterial color="#2a1f28" roughness={0.9} />
      </mesh>
      {[-3.4, -2.3, 2.3, 3.4].map((x) =>
        [1.7, 2.75].map((y) => (
          <mesh key={`${x}-${y}`} position={[x, y, -4.25]} userData={{ outline: false }}>
            <boxGeometry args={[0.88, 0.88, 0.12]} />
            <meshStandardMaterial color="#3c2c38" roughness={0.95} />
          </mesh>
        )),
      )}
      {/* Warm wood vertical slats behind center */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[-1.5 + i * 0.3, 2.1, -4.26]} userData={{ outline: false }}>
          <boxGeometry args={[0.14, 4.4, 0.1]} />
          <meshStandardMaterial color="#875634" roughness={0.72} />
        </mesh>
      ))}
      {/* Glowing ON AIR lightbox sign */}
      <group position={[0, 3.05, -4.05]}>
        <mesh userData={{ outline: false }}>
          <boxGeometry args={[1.9, 0.62, 0.14]} />
          <meshStandardMaterial color="#181216" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.08]} userData={{ outline: false }}>
          <planeGeometry args={[1.76, 0.5]} />
          {onAirTex ? <meshBasicMaterial map={onAirTex} /> : <meshBasicMaterial color={accentColor} />}
        </mesh>
      </group>

      {/* Solid oak podcast table + steel legs */}
      <mesh position={[0, 0.78, 0.35]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.12, 1.15]} />
        <meshStandardMaterial color="#754926" roughness={0.56} />
      </mesh>
      {[-1.45, 1.45].map((x, i) => (
        <mesh key={i} position={[x, 0.38, 0.35]}>
          <boxGeometry args={[0.12, 0.76, 0.92]} />
          <meshStandardMaterial color="#1f2430" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {/* Dual articulated boom-arm mics + pop filters + headphones + mugs */}
      {[-0.82, 0.82].map((x, i) => (
        <group key={i} position={[x, 0.84, 0.28]}>
          <mesh position={[0, 0.22, -0.15]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.024, 0.48, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.42, 0.05]} rotation={[0.35, 0, 0]}>
            <capsuleGeometry args={[0.055, 0.11, 6, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          {/* Coffee mug */}
          <mesh position={[i === 0 ? -0.35 : 0.35, 0.06, 0.15]}>
            <cylinderGeometry args={[0.055, 0.05, 0.12, 14]} />
            <meshStandardMaterial color={i === 0 ? "#fef3c7" : "#38bdf8"} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Warm brass center desk lamp */}
      <mesh position={[0, 0.88, -0.05]}>
        <cylinderGeometry args={[0.09, 0.11, 0.08, 12]} />
        <meshStandardMaterial color="#d4af37" metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.98, -0.05]}>
        <cylinderGeometry args={[0.018, 0.022, 0.18, 10]} />
        <meshStandardMaterial color="#d4af37" metalness={0.7} />
      </mesh>
      <mesh position={[0, 1.09, -0.05]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial color="#fde68a" />
      </mesh>
    </group>
  );
};

// ─── 5. CyberRooftop3D (Neon Night Skyline w/ Lit Windows & Antenna Mast) ─────

export const CyberRooftop3D: React.FC<{ neonA?: string; neonB?: string }> = ({
  neonA = "#38bdf8",
  neonB = "#f43f5e",
}) => {
  const { winTex1, winTex2 } = useMemo(
    () => ({
      winTex1: makeSkylineWindowTex(neonA, neonB, 11),
      winTex2: makeSkylineWindowTex(neonB, "#facc15", 29),
    }),
    [neonA, neonB],
  );

  return (
    <group>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial color="#1a2132" roughness={0.58} metalness={0.18} />
      </mesh>
      {/* Parapet wall + coping stone + glowing neon ledge trim */}
      <mesh position={[0, 0.42, -3.4]}>
        <boxGeometry args={[14, 0.85, 0.36]} />
        <meshStandardMaterial color="#273046" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.88, -3.4]}>
        <boxGeometry args={[14.2, 0.1, 0.46]} />
        <meshStandardMaterial color="#3b4764" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.94, -3.18]} userData={{ outline: false }}>
        <boxGeometry args={[13.6, 0.055, 0.05]} />
        <meshBasicMaterial color={neonA} />
      </mesh>

      {/* Rooftop HVAC unit & antenna mast */}
      <group position={[-3.2, 0, -2.0]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[1.45, 0.96, 1.0]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh position={[0.25, 0.5, 0.52]} rotation={[Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <cylinderGeometry args={[0.32, 0.32, 0.06, 16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
      </group>
      <group position={[3.6, 0, -2.4]}>
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[0.04, 0.08, 3.6, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.6} />
        </mesh>
        <mesh position={[0, 3.65, 0]} userData={{ outline: false }}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshBasicMaterial color={neonB} />
        </mesh>
      </group>

      {/* Night sky backdrop dome + moon glow */}
      <mesh position={[0, 5.5, -18]} userData={{ outline: false }}>
        <planeGeometry args={[34, 18]} />
        <meshBasicMaterial color="#080d1e" />
      </mesh>
      <mesh position={[4.5, 6.2, -16.8]} userData={{ outline: false }}>
        <circleGeometry args={[1.1, 24]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>

      {/* Rich skyline skyscrapers with lit glowing procedural window facades */}
      {[
        [-6.2, 3.4, -11.5, 2.0, 8.2, neonA, winTex1],
        [-3.4, 4.8, -12.6, 2.3, 11.2, neonB, winTex2],
        [-0.4, 4.1, -13.2, 2.6, 9.6, neonA, winTex1],
        [2.8, 5.2, -12.2, 2.2, 11.8, neonB, winTex2],
        [5.8, 3.6, -11.6, 2.1, 8.5, neonA, winTex1],
      ].map(([x, y, z, w, h, col, tex], i) => (
        <group key={i} position={[x as number, y as number, z as number]}>
          <mesh userData={{ outline: false }}>
            <boxGeometry args={[w as number, h as number, 1.8]} />
            {tex ? (
              <meshStandardMaterial map={tex as THREE.CanvasTexture} emissive="#ffffff" emissiveMap={tex as THREE.CanvasTexture} emissiveIntensity={0.85} roughness={0.65} />
            ) : (
              <meshStandardMaterial color="#0e1320" roughness={0.9} />
            )}
          </mesh>
          <mesh position={[0, (h as number) * 0.44, 0.94]} userData={{ outline: false }}>
            <boxGeometry args={[(w as number) * 0.78, 0.14, 0.05]} />
            <meshBasicMaterial color={col as string} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
