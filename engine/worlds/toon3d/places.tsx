import * as THREE from "three";
import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import {
  Ball,
  Block,
  Chimney,
  CoolingTower,
  Cyl,
  KIT_CLOTH as CLOTH,
  KIT_SKIN as SKIN,
  kitHash as hash,
  Pylon,
  Wire,
  pylonTips,
} from "./props.tsx";

type V3 = [number, number, number];

// ---- kit/places/Sky.tsx ----

// High-noon outdoor sky: a dome around the whole set, deep blue overhead fading to pale yellow at
// the horizon, so high, low, side and overhead shots never show black. Unlit, so toon shading
// never greys it.
export const KitSkyDome: React.FC<{ top?: string; horizon?: string; radius?: number }> = ({ top = "#2f8fe8", horizon = "#fff3c4", radius = 90 }) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(radius, 48, 24);
    const a = new THREE.Color(top);
    const b = new THREE.Color(horizon);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // 0 at (and below) the horizon, 1 straight up; the curve keeps the pale band thin.
      const t = Math.pow(Math.max(0, pos.getY(i) / radius), 0.55);
      const c = b.clone().lerp(a, t);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, [top, horizon, radius]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  );
};

const PlaceLightingContext = React.createContext<boolean>(false);

const SetLights: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lit = React.useContext(PlaceLightingContext);
  return lit ? <>{children}</> : null;
};

// Hard high-noon light: a strong warm key from above casting real shadows, a blue sky fill.
// Skipped automatically inside <View> (where LookLights owns the mood grade) unless <Place lit /> is set.
export const NoonLights: React.FC<{ strength?: number; force?: boolean }> = ({ strength: k = 2.6, force = false }) => {
  const lit = React.useContext(PlaceLightingContext);
  if (!lit && !force) return null;
  return (
    <>
      <ambientLight intensity={0.85} color="#fff8ea" />
      <hemisphereLight args={["#bfe0ff", "#d9c79a", 0.55]} />
      <directionalLight position={[3, 9, 4]} intensity={k} color="#fff1d6" />
      <directionalLight position={[-4, 3, 2]} intensity={0.35} color="#cfe3ff" />
    </>
  );
};

// A warm cartoon sun: a big soft glow, a ring of rays turning very slowly, and a golden disc.
// Reads as a sun, never a moon. Faces +z, so place it in the sky behind the set.
export const Sun: React.FC<{ position?: V3; size?: number; rays?: number }> = ({ position = [4.5, 14, -40], size = 2.4, rays = 12 }) => {
  const frame = useCurrentFrame();
  const spin = frame * 0.0025;
  return (
    <group position={position}>
      <mesh userData={{ outline: false }}>
        <circleGeometry args={[size * 2.6, 48]} />
        <meshBasicMaterial color="#ffe9a8" transparent opacity={0.28} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.02]} userData={{ outline: false }}>
        <circleGeometry args={[size * 1.65, 48]} />
        <meshBasicMaterial color="#ffd978" transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
      <group position={[0, 0, 0.04]} rotation={[0, 0, spin]}>
        {Array.from({ length: rays }, (_, i) => {
          const a = (i / rays) * Math.PI * 2;
          const long = i % 2 ? 1.0 : 1.3;
          const r = size * (1.25 + 0.45 * long);
          return (
            <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a - Math.PI / 2]} userData={{ outline: false }}>
              <circleGeometry args={[size * 0.32 * long, 3]} />
              <meshBasicMaterial color="#ffc23a" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <mesh position={[0, 0, 0.06]} userData={{ outline: false }}>
        <circleGeometry args={[size * 1.08, 48]} />
        <meshBasicMaterial color="#ffb703" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.08]} userData={{ outline: false }}>
        <circleGeometry args={[size, 48]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>
      <mesh position={[-size * 0.3, size * 0.3, 0.1]} userData={{ outline: false }}>
        <circleGeometry args={[size * 0.35, 32]} />
        <meshBasicMaterial color="#ffe98a" toneMapped={false} />
      </mesh>
    </group>
  );
};

// Puffy cloud. `speed` drifts it along +x by that many units per frame (frames are global, so keep
// it tiny: 0.001–0.004). It wraps round within ±`span`/2 of its start x, off-frame on both sides.
export const Cloud: React.FC<{ position: V3; s?: number; speed?: number; span?: number }> = ({ position, s = 1, speed = 0, span = 20 }) => {
  const frame = useCurrentFrame();
  const x = position[0] - span / 2 + ((((frame * speed + span / 2) % span) + span) % span);
  return (
    <group position={[speed ? x : position[0], position[1], position[2]]} scale={s}>
      <Ball r={0.45} color="#ffffff" scale={[1.4, 0.8, 0.6]} ink={0.02} />
      <Ball r={0.35} color="#ffffff" position={[0.45, -0.05, 0]} scale={[1.2, 0.8, 0.6]} ink={0.02} />
      <Ball r={0.3} color="#ffffff" position={[-0.45, -0.08, 0]} scale={[1.2, 0.8, 0.6]} ink={0.02} />
      <Ball r={0.28} color="#ffffff" position={[0.1, 0.28, 0]} scale={[1.2, 0.8, 0.6]} ink={0.02} />
    </group>
  );
};

// Flat unlit water sheet with a few pale ripple lines. `y` is the surface height.
export const Water: React.FC<{ size: [number, number]; position: V3; color?: string; ripples?: number; seed?: number }> = ({ size, position, color = "#2a86c9", ripples = 14, seed = 3 }) => {
  const lines = useMemo(
    () =>
      Array.from({ length: ripples }, (_, i) => {
        const h = Math.sin((i + seed) * 91.7) * 43758.5;
        const r = h - Math.floor(h);
        const h2 = Math.sin((i + seed) * 17.3) * 9631.1;
        const r2 = h2 - Math.floor(h2);
        return [(r - 0.5) * size[0] * 0.8, (r2 - 0.5) * size[1] * 0.9, 0.4 + r * 0.9] as const;
      }),
    [ripples, seed, size],
  );
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={size} />
        <meshToonMaterial color={color} />
      </mesh>
      {lines.map(([x, z, w], i) => (
        <mesh key={i} position={[x, 0.006, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, 0.05]} />
          <meshBasicMaterial color="#9fd6ff" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

// ---- kit/places/Life.tsx ----
// Slow background life for outdoor places: birds, butterflies, motes, falling leaves, chickens,
// a goat and far-off villagers. All of it is driven by the GLOBAL frame and kept slow and small,
// so a held shot still reads as still — the eye stays on the characters. Place it behind them
// (or above them, for birds), never between the camera and a face.

const wrap = (v: number, span: number) => ((v % span) + span) % span;
// Triangle wave 0..1..0 with the given period.
const pingPong = (t: number) => {
  const u = wrap(t, 2);
  return u < 1 ? u : 2 - u;
};

// A small dark "v" bird with flapping wings.
const Bird: React.FC<{ position: V3; phase?: number; s?: number }> = ({ position, phase = 0, s = 1 }) => {
  const frame = useCurrentFrame();
  const flap = 0.25 + Math.sin(frame * 0.35 + phase) * 0.35;
  return (
    <group position={position} scale={s}>
      <group rotation={[0, 0, flap]}>
        <Block size={[0.32, 0.035, 0.05]} color="#2f3445" position={[-0.15, 0, 0]} ink={0} />
      </group>
      <group rotation={[0, 0, -flap]}>
        <Block size={[0.32, 0.035, 0.05]} color="#2f3445" position={[0.15, 0, 0]} ink={0} />
      </group>
    </group>
  );
};

// A loose flock crossing the sky along +x, wrapping round inside `span` (off-frame at both ends).
export const Birds: React.FC<{ position: V3; n?: number; speed?: number; span?: number; phase?: number; s?: number }> = ({ position, n = 3, speed = 0.006, span = 26, phase = 0, s = 1 }) => {
  const frame = useCurrentFrame();
  const x = position[0] - span / 2 + wrap(frame * speed + phase * span, span);
  return (
    <group position={[x, position[1] + Math.sin(frame * 0.02 + phase) * 0.12, position[2]]} scale={s}>
      {Array.from({ length: n }, (_, i) => (
        <Bird key={i} position={[-i * 0.55, (i % 2 ? 0.25 : -0.15) * Math.ceil(i / 2), -i * 0.2]} phase={i * 1.7} s={1 - i * 0.08} />
      ))}
    </group>
  );
};

// Butterflies wandering lazily around a centre point, wings flapping.
export const Butterflies: React.FC<{ center: V3; n?: number; radius?: number; colors?: string[] }> = ({ center, n = 2, radius = 0.9, colors = ["#ffd23f", "#ff8fb1", "#ffffff"] }) => {
  const frame = useCurrentFrame();
  return (
    <group position={center}>
      {Array.from({ length: n }, (_, i) => {
        const t = frame * 0.012 + i * 2.3;
        const x = Math.sin(t) * radius + Math.sin(t * 2.7) * 0.15;
        const z = Math.cos(t * 0.8 + i) * radius * 0.5;
        const y = Math.sin(t * 3.1 + i) * 0.12;
        const flap = Math.abs(Math.sin(frame * 0.45 + i * 3)) * 1.1;
        const c = colors[i % colors.length];
        return (
          <group key={i} position={[x, y, z]} rotation={[0, Math.cos(t) > 0 ? 0.6 : -0.6, 0]}>
            <Block size={[0.015, 0.015, 0.08]} color="#2f3445" ink={0} />
            {[1, -1].map((side) => (
              <group key={side} rotation={[0, 0, side * (0.2 + flap)]}>
                <Ball r={0.045} color={c} position={[side * 0.045, 0, 0.012]} scale={[1, 0.25, 0.8]} ink={0.004} />
                <Ball r={0.032} color={c} position={[side * 0.035, 0, -0.035]} scale={[1, 0.25, 0.8]} ink={0.004} />
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
};

// Sunlit dust motes drifting slowly upward inside a box, faint and tiny.
export const Motes: React.FC<{ center: V3; size?: V3; n?: number; seed?: number }> = ({ center, size = [5, 2.4, 3], n = 22, seed = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <group position={center}>
      {Array.from({ length: n }, (_, i) => {
        const r1 = hash(i * 13 + seed);
        const r2 = hash(i * 7 + seed * 3);
        const r3 = hash(i * 29 + seed * 5);
        const y = wrap(r2 * size[1] + frame * (0.0015 + r3 * 0.0015), size[1]) - size[1] / 2;
        const x = (r1 - 0.5) * size[0] + Math.sin(frame * 0.015 + i) * 0.08;
        const z = (r3 - 0.5) * size[2];
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.012 + r1 * 0.012, 6, 6]} />
            <meshBasicMaterial color="#fff6d0" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// A few leaves spiralling down slowly from a tree canopy (`from` is the canopy point), looping.
export const FallingLeaves: React.FC<{ from: V3; n?: number; color?: string; seed?: number }> = ({ from, n = 3, color = "#5cb85c", seed = 2 }) => {
  const frame = useCurrentFrame();
  const drop = from[1];
  return (
    <group position={[from[0], 0, from[2]]}>
      {Array.from({ length: n }, (_, i) => {
        const fall = wrap(frame * 0.004 + hash(i + seed) * drop, drop + 0.4);
        const y = drop - fall;
        const sway = Math.sin(frame * 0.04 + i * 2) * 0.35;
        if (y < 0.02) return null;
        return (
          <group key={i} position={[(hash(i * 3 + seed) - 0.5) * 1.2 + sway, y, (hash(i * 5 + seed) - 0.5) * 0.8 + fall * 0.25]} rotation={[sway, frame * 0.03 + i, sway * 1.5]}>
            <Ball r={0.06} color={color} scale={[1, 0.2, 0.55]} ink={0.004} />
          </group>
        );
      })}
    </group>
  );
};

// A hen that pecks now and then and shuffles a little on the spot.
export const Chicken: React.FC<{ position: V3; facing?: number; phase?: number; color?: string; s?: number }> = ({ position, facing = 0, phase = 0, color = "#fffaf0", s = 1 }) => {
  const frame = useCurrentFrame();
  const t = wrap(frame + phase * 37, 80);
  // Peck: a quick double dip between frames 0 and 18 of each 80-frame cycle.
  const peck = t < 18 ? Math.abs(Math.sin((t / 18) * Math.PI * 2)) : 0;
  const shuffle = Math.sin((frame + phase * 50) * 0.01) * 0.12;
  return (
    <group position={[position[0] + shuffle, position[1], position[2]]} rotation={[0, facing, 0]} scale={s * 0.7}>
      {[0.05, -0.05].map((z) => (
        <Cyl key={z} r={0.012} h={0.14} color="#f2a03a" position={[0, 0.07, z]} ink={0.004} />
      ))}
      <Ball r={0.17} color={color} position={[0, 0.25, 0]} scale={[1.25, 1, 0.9]} ink={0.012} />
      <Ball r={0.1} color={color} position={[-0.2, 0.33, 0]} scale={[0.8, 1.2, 0.7]} rotation={[0, 0, 0.5]} ink={0.01} />
      <group position={[0.17, 0.33, 0]} rotation={[0, 0, -peck * 1.1]}>
        <Ball r={0.085} color={color} position={[0.06, 0.08, 0]} ink={0.01} />
        <Ball r={0.035} color={CLOTH.red} position={[0.07, 0.17, 0]} scale={[1.3, 0.8, 0.5]} ink={0.004} />
        <Cyl r={0.025} rTop={0.002} h={0.06} color="#f2a03a" position={[0.16, 0.08, 0]} rotation={[0, 0, -Math.PI / 2]} ink={0.004} />
        <Ball r={0.012} color="#1d1a24" position={[0.1, 0.1, 0.06]} ink={0} />
        <Ball r={0.012} color="#1d1a24" position={[0.1, 0.1, -0.06]} ink={0} />
        <Ball r={0.02} color={CLOTH.red} position={[0.11, 0.02, 0]} scale={[0.6, 1.2, 0.5]} ink={0} />
      </group>
    </group>
  );
};

// A small goat grazing: head dips to the grass and back up, slowly; the tail flicks.
export const Goat: React.FC<{ position: V3; facing?: number; color?: string; phase?: number }> = ({ position, facing = 0, color = "#f4efe6", phase = 0 }) => {
  const frame = useCurrentFrame();
  const graze = (Math.sin((frame + phase * 40) * 0.025) + 1) / 2;
  const tail = Math.sin(frame * 0.3) * 0.3;
  return (
    <group position={position} rotation={[0, facing, 0]} scale={0.8}>
      {[[0.22, 0.12], [0.22, -0.12], [-0.22, 0.12], [-0.22, -0.12]].map(([x, z], i) => (
        <Cyl key={i} r={0.035} h={0.36} color="#d9d2c4" position={[x, 0.18, z]} ink={0.008} />
      ))}
      <Ball r={0.27} color={color} position={[0, 0.48, 0]} scale={[1.45, 0.95, 0.9]} ink={0.014} />
      <Ball r={0.07} color={color} position={[-0.4, 0.6, 0]} rotation={[0, 0, 0.9 + tail]} scale={[1.3, 0.6, 0.6]} ink={0.008} />
      <group position={[0.34, 0.62, 0]} rotation={[0, 0, -0.2 - graze * 1.2]}>
        <Cyl r={0.07} h={0.22} color={color} position={[0.05, 0.08, 0]} rotation={[0, 0, -0.6]} ink={0.01} />
        <group position={[0.17, 0.18, 0]}>
          <Ball r={0.11} color={color} scale={[1.4, 0.95, 0.85]} ink={0.01} />
          <Ball r={0.018} color="#1d1a24" position={[0.06, 0.04, 0.08]} ink={0} />
          <Ball r={0.018} color="#1d1a24" position={[0.06, 0.04, -0.08]} ink={0} />
          <Ball r={0.04} color="#d6a47a" position={[0.15, -0.02, 0]} ink={0.004} />
          <Cyl r={0.02} rTop={0.004} h={0.16} color="#8f7b62" position={[-0.05, 0.14, 0.05]} rotation={[0.2, 0, 0.6]} ink={0.004} />
          <Cyl r={0.02} rTop={0.004} h={0.16} color="#8f7b62" position={[-0.05, 0.14, -0.05]} rotation={[-0.2, 0, 0.6]} ink={0.004} />
          <Ball r={0.045} color={color} position={[-0.02, 0.02, 0.11]} scale={[1.4, 0.4, 0.6]} ink={0.004} />
          <Ball r={0.045} color={color} position={[-0.02, 0.02, -0.11]} scale={[1.4, 0.4, 0.6]} ink={0.004} />
          <Cyl r={0.025} rTop={0.005} h={0.09} color="#d9d2c4" position={[0.1, -0.12, 0]} ink={0.004} />
        </group>
      </group>
    </group>
  );
};

// A far-off villager strolling slowly back and forth between two ground points (x, z).
// `load` puts a bundle on their head. Seen small and far, so the figure is simple.
export const Villager: React.FC<{ from: [number, number]; to: [number, number]; speed?: number; phase?: number; cloth?: string; skin?: string; load?: boolean; s?: number }> = ({
  from, to, speed = 0.004, phase = 0, cloth = CLOTH.teal, skin = SKIN.tan, load = false, s = 1,
}) => {
  const frame = useCurrentFrame();
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const raw = frame * speed / len + phase;
  const t = pingPong(raw);
  const back = wrap(raw, 2) >= 1;
  const heading = Math.atan2(dx, dz) + (back ? Math.PI : 0);
  const step = Math.sin(frame * speed * 55 + phase * 9);
  return (
    <group position={[from[0] + dx * t, Math.abs(step) * 0.02, from[1] + dz * t]} rotation={[0, heading, 0]} scale={s}>
      {[1, -1].map((side) => (
        <group key={side} position={[0.08 * side, 0.62, 0]} rotation={[step * 0.45 * side, 0, 0]}>
          <Cyl r={0.05} h={0.62} color="#6b4630" position={[0, -0.31, 0]} ink={0.008} />
        </group>
      ))}
      <Cyl r={0.17} rTop={0.13} h={0.62} color={cloth} position={[0, 0.92, 0]} ink={0.012} />
      {[1, -1].map((side) => (
        <group key={side} position={[0.18 * side, 1.18, 0]} rotation={[-step * 0.4 * side, 0, side * 0.12]}>
          <Cyl r={0.04} h={0.5} color={skin} position={[0, -0.25, 0]} ink={0.008} />
        </group>
      ))}
      <Ball r={0.14} color={skin} position={[0, 1.38, 0]} ink={0.012} />
      <Ball r={0.15} color="#2a1d17" position={[0, 1.43, -0.03]} scale={[1, 0.75, 1]} ink={0.008} />
      {load && <Block size={[0.34, 0.16, 0.26]} color={CLOTH.amber} position={[0, 1.6, 0]} ink={0.01} />}
    </group>
  );
};

// Low near-camera dressing for outdoor sets: grass tufts, stones, small flowers, optionally a hay
// bale and a couple of short fence posts. Sits at z ≈ 3.6–4.8, all under ~0.35 high, so it frames the
// bottom of wide and medium shots (below the caption band) and never covers a face. `grass` and
// `wood` match the set; `bale` / `posts` take an x for where they stand.
export const Foreground: React.FC<{ grass?: string; wood?: string; bale?: number; posts?: number; seed?: number; z?: number }> = ({
  grass = "#6fb552", wood = "#7f522c", bale, posts, seed = 4, z = 3.6,
}) => {
  const frame = useCurrentFrame();
  const sway = Math.sin(frame * 0.03) * 0.05;
  const tufts = Array.from({ length: 9 }, (_, i) => [(hash(i * 3 + seed) - 0.5) * 5.2, z + hash(i * 7 + seed) * 1.2, 0.8 + hash(i + seed) * 0.5]);
  const flowers = ["#ffd23f", "#ff8fb1", "#ffffff", "#c79bff", "#ffd23f", "#ff8fb1"];
  return (
    <group>
      {tufts.map(([x, zz, s], i) => (
        <group key={`t${i}`} position={[x, 0, zz]} scale={s} rotation={[0, hash(i * 11) * 3, 0]}>
          {[-0.07, -0.025, 0.025, 0.07].map((dx, j) => (
            <Block key={j} size={[0.028, 0.26 - Math.abs(dx), 0.028]} color={j % 2 ? grass : "#5aa344"} position={[dx, 0.11, 0]} rotation={[0, 0, (j - 1.5) * 0.3 + sway]} ink={0} />
          ))}
        </group>
      ))}
      {flowers.map((c, i) => {
        const x = (hash(i * 5 + seed * 2) - 0.5) * 4.6;
        const zz = z + 0.1 + hash(i * 13 + seed) * 1.0;
        return (
          <group key={`f${i}`} position={[x, 0, zz]} rotation={[0, 0, sway * 0.6]}>
            <Cyl r={0.008} h={0.16} color="#3f8f3a" position={[0, 0.08, 0]} ink={0} />
            <Ball r={0.045} color={c} position={[0, 0.17, 0]} scale={[1, 0.5, 1]} ink={0.006} />
            <Ball r={0.018} color="#f2a03a" position={[0, 0.19, 0]} ink={0} />
          </group>
        );
      })}
      {[0, 1, 2].map((i) => (
        <Ball key={`s${i}`} r={0.12 + hash(i + seed * 3) * 0.1} color={i % 2 ? "#bdb7ad" : "#a9a39a"} position={[(hash(i * 17 + seed) - 0.5) * 4.4, 0.04, z + 0.3 + hash(i * 19) * 0.8]} scale={[1.4, 0.6, 1]} ink={0.01} />
      ))}
      {bale !== undefined && (
        <group position={[bale, 0, z + 0.5]} rotation={[0, 0.3, 0]}>
          <Block size={[0.6, 0.34, 0.4]} color="#e8c25a" position={[0, 0.17, 0]} ink={0.012} />
          <Block size={[0.04, 0.35, 0.42]} color="#c79a35" position={[-0.15, 0.17, 0]} ink={0} />
          <Block size={[0.04, 0.35, 0.42]} color="#c79a35" position={[0.15, 0.17, 0]} ink={0} />
        </group>
      )}
      {posts !== undefined &&
        [0, 0.7].map((dx, i) => (
          <Block key={`p${i}`} size={[0.09, 0.36, 0.09]} color={wood} position={[posts + dx, 0.18, z + 0.9 - i * 0.25]} rotation={[0, 0, (i - 0.5) * 0.1]} ink={0.012} />
        ))}
    </group>
  );
};

// ---- kit/places/LivingRoom.tsx ----
// Cosy living room. Characters stand around z=0; the back wall sits at z=-3.
// The camera sees roughly x -2.1..2.1 at the wall, so the dressing is packed into that strip
// with spill past the edges for wide shots.
const LR_WALL_Z = -3;
const BOOK_COLORS = [CLOTH.red, CLOTH.blue, CLOTH.green, CLOTH.amber, CLOTH.violet, CLOTH.teal, "#f2e6cf"];

export const LivingRoom: React.FC = () => (
  <group>
    <color attach="background" args={["#f3d9a4"]} />
    <SetLights>
      <ambientLight intensity={0.85} color="#fff4e0" />
      <directionalLight position={[3, 5, 4]} intensity={2.2} color="#fff1d6" />
      <directionalLight position={[-4, 3, 2]} intensity={0.5} color="#cfe3ff" />
    </SetLights>

    {/* Floor: wooden planks running toward the camera */}
    <Block size={[14, 0.1, 12]} color="#c98f5a" position={[0, -0.05, 2]} ink={0} />
    {Array.from({ length: 13 }, (_, i) => (
      <Block key={i} size={[0.03, 0.01, 12]} color="#a8703f" position={[-6.5 + i * 1.08, 0.002, 2]} ink={0} />
    ))}

    {/* Back wall: paint above, panelled dado below, rail and skirting */}
    <Block size={[14, 7, 0.2]} color="#f3d9a4" position={[0, 3.5, LR_WALL_Z - 0.1]} ink={0} />
    <Block size={[14, 1.1, 0.04]} color="#e0b973" position={[0, 0.55, LR_WALL_Z + 0.02]} ink={0} />
    <Block size={[14, 0.08, 0.08]} color="#fff3dc" position={[0, 1.12, LR_WALL_Z + 0.04]} />
    <Block size={[14, 0.16, 0.06]} color="#8a5a34" position={[0, 0.08, LR_WALL_Z + 0.03]} ink={0} />

    {/* Window with curtains */}
    <group position={[1.05, 2.75, LR_WALL_Z + 0.03]} scale={[0.8, 0.8, 1]}>
      <Block size={[1.6, 1.8, 0.04]} color="#9fd8ff" ink={0} />
      <Block size={[1.0, 0.35, 0.02]} color="#ffffff" position={[-0.25, 0.4, 0.03]} ink={0} />
      <Block size={[1.75, 0.1, 0.1]} color="#fff3dc" position={[0, 0.95, 0.03]} />
      <Block size={[1.75, 0.1, 0.1]} color="#fff3dc" position={[0, -0.95, 0.03]} />
      <Block size={[0.1, 1.9, 0.1]} color="#fff3dc" position={[-0.83, 0, 0.03]} />
      <Block size={[0.1, 1.9, 0.1]} color="#fff3dc" position={[0.83, 0, 0.03]} />
      <Block size={[0.06, 1.8, 0.06]} color="#fff3dc" position={[0, 0, 0.03]} />
      <Block size={[1.6, 0.06, 0.06]} color="#fff3dc" position={[0, 0, 0.03]} />
      <Block size={[1.85, 0.12, 0.2]} color="#fff3dc" position={[0, -1.02, 0.1]} />
      <Cyl r={0.03} h={2.4} color="#5b3a22" rotation={[0, 0, Math.PI / 2]} position={[0, 1.15, 0.15]} />
      <Block size={[0.45, 2.15, 0.08]} color={CLOTH.red} position={[-1.02, -0.05, 0.14]} />
      <Block size={[0.45, 2.15, 0.08]} color={CLOTH.red} position={[1.02, -0.05, 0.14]} />
    </group>

    {/* Wall clock and a small shelf fill the wall above head height */}
    <group position={[-0.2, 4.15, LR_WALL_Z + 0.05]}>
      <Cyl r={0.32} h={0.08} color={CLOTH.amber} rotation={[Math.PI / 2, 0, 0]} />
      <Cyl r={0.26} h={0.02} color="#fff9ec" rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.045]} ink={0} />
      <Block size={[0.03, 0.18, 0.01]} color="#1d1a24" position={[0, 0.08, 0.06]} ink={0} />
      <Block size={[0.13, 0.03, 0.01]} color="#1d1a24" position={[0.06, 0, 0.06]} ink={0} />
    </group>
    <group position={[-1.6, 3.55, LR_WALL_Z + 0.15]}>
      <Block size={[1.1, 0.06, 0.3]} color="#8a5a34" />
      <Cyl r={0.09} rTop={0.06} h={0.3} color={CLOTH.teal} position={[-0.3, 0.18, 0]} />
      <Block size={[0.25, 0.3, 0.2]} color={CLOTH.red} position={[0.05, 0.18, 0]} />
      <Ball r={0.12} color={CLOTH.green} position={[0.35, 0.15, 0]} />
    </group>

    {/* Sofa against the wall, left */}
    <group position={[-1.55, 0, LR_WALL_Z + 0.55]}>
      <Block size={[2.2, 0.45, 0.85]} color="#4e5d84" position={[0, 0.32, 0]} />
      <Block size={[2.2, 0.75, 0.25]} color="#4e5d84" position={[0, 0.85, -0.32]} />
      <Block size={[0.24, 0.65, 0.89]} color="#3e4b6e" position={[-1.22, 0.48, 0.01]} />
      <Block size={[0.24, 0.65, 0.89]} color="#3e4b6e" position={[1.22, 0.48, 0.01]} />
      <Block size={[0.95, 0.14, 0.62]} color="#62739e" position={[-0.5, 0.61, 0.08]} />
      <Block size={[0.95, 0.14, 0.62]} color="#62739e" position={[0.5, 0.61, 0.08]} />
      <Block size={[0.42, 0.38, 0.14]} color={CLOTH.amber} position={[0.6, 0.85, -0.12]} rotation={[-0.2, 0, 0.15]} />
    </group>

    {/* Two framed pictures above the sofa */}
    <group position={[-1.85, 2.35, LR_WALL_Z + 0.03]}>
      <Block size={[0.8, 0.6, 0.05]} color="#5b3a22" />
      <Block size={[0.66, 0.46, 0.02]} color="#bfe8c8" position={[0, 0, 0.03]} ink={0} />
      <Ball r={0.1} color={CLOTH.amber} position={[0.15, 0.08, 0.05]} scale={[1, 1, 0.2]} ink={0} />
      <Block size={[0.66, 0.14, 0.02]} color={CLOTH.green} position={[0, -0.16, 0.04]} ink={0} />
    </group>
    <group position={[-1.0, 2.65, LR_WALL_Z + 0.03]}>
      <Block size={[0.5, 0.7, 0.05]} color="#5b3a22" />
      <Block size={[0.38, 0.58, 0.02]} color="#ffd9e0" position={[0, 0, 0.03]} ink={0} />
      <Ball r={0.11} color={CLOTH.red} position={[0, 0.06, 0.05]} scale={[1, 1, 0.2]} ink={0} />
    </group>

    {/* Floor lamp, far left */}
    <group position={[-2.95, 0, LR_WALL_Z + 0.6]}>
      <Cyl r={0.22} h={0.05} color="#3a3340" position={[0, 0.025, 0]} />
      <Cyl r={0.03} h={1.9} color="#3a3340" position={[0, 0.98, 0]} />
      <Cyl r={0.2} rTop={0.13} h={0.4} color="#ffe6a8" position={[0, 2.05, 0]} />
    </group>

    {/* Bookshelf, right */}
    <group position={[2.55, 0, LR_WALL_Z + 0.25]}>
      <Block size={[1.3, 2.6, 0.45]} color="#8a5a34" position={[0, 1.3, 0]} />
      <Block size={[1.16, 2.46, 0.05]} color="#5e3a1f" position={[0, 1.3, 0.2]} ink={0} />
      {[0.5, 1.15, 1.8].map((y, s) => (
        <group key={s}>
          <Block size={[1.16, 0.05, 0.4]} color="#a8703f" position={[0, y - 0.3, 0.02]} ink={0} />
          {Array.from({ length: 7 }, (_, b) => {
            const h = 0.32 + hash(s * 10 + b) * 0.2;
            const w = 0.1 + hash(s * 10 + b + 50) * 0.05;
            return (
              <Block
                key={b}
                size={[w, h, 0.3]}
                color={BOOK_COLORS[Math.floor(hash(s * 7 + b * 3) * BOOK_COLORS.length)]}
                position={[-0.48 + b * 0.155, y - 0.275 + h / 2, 0.05]}
                rotation={b === 6 ? [0, 0, 0.25] : undefined}
                ink={0.012}
              />
            );
          })}
        </group>
      ))}
      <Ball r={0.13} color={CLOTH.teal} position={[0.3, 2.73, 0]} />
    </group>

    {/* Potted plant between window and shelf */}
    <group position={[1.6, 0, LR_WALL_Z + 0.55]}>
      <Cyl r={0.2} rTop={0.26} h={0.45} color="#d26a3c" position={[0, 0.225, 0]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Ball key={i} r={0.17} color={i % 2 ? "#3fa86a" : CLOTH.green} position={[Math.sin(i * 1.3) * 0.15, 0.6 + i * 0.13, Math.cos(i * 1.3) * 0.1]} scale={[1, 1.6, 0.6]} />
      ))}
    </group>

    {/* Side table with a mug */}
    <group position={[0.2, 0, LR_WALL_Z + 0.5]}>
      <Cyl r={0.26} h={0.04} color="#a8703f" position={[0, 0.62, 0]} />
      <Cyl r={0.04} h={0.6} color="#5b3a22" position={[0, 0.3, 0]} />
      <Cyl r={0.07} h={0.13} color="#ffffff" position={[0.05, 0.705, 0]} />
    </group>

    {/* Foreground, below the caption band: coffee table edge with a book and a bowl */}
    <group position={[0.4, 0, 3.6]}>
      <Block size={[2.4, 0.08, 1.0]} color="#a8703f" position={[0, 0.42, 0]} />
      <Block size={[0.08, 0.38, 0.08]} color="#5b3a22" position={[-1.05, 0.19, -0.4]} />
      <Block size={[0.08, 0.38, 0.08]} color="#5b3a22" position={[1.05, 0.19, -0.4]} />
      <Block size={[0.5, 0.07, 0.36]} color={CLOTH.blue} position={[-0.5, 0.5, 0]} rotation={[0, 0.3, 0]} />
      <Cyl r={0.22} rTop={0.28} h={0.12} color={CLOTH.teal} position={[0.45, 0.52, -0.05]} />
      <Ball r={0.08} color={CLOTH.red} position={[0.4, 0.6, -0.05]} />
      <Ball r={0.08} color={CLOTH.amber} position={[0.53, 0.6, 0]} />
    </group>

    {/* Rug under the characters (suppress edge ink so flat floor stays clean) */}
    <mesh position={[0, 0.008, 0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.5, 1, 1]} userData={{ outline: false }}>
      <circleGeometry args={[1.9, 48]} />
      <meshToonMaterial color="#c98e46" />
    </mesh>
    <mesh position={[0, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.5, 1, 1]} userData={{ outline: false }}>
      <ringGeometry args={[1.55, 1.68, 48]} />
      <meshToonMaterial color="#f5e3bf" />
    </mesh>
  </group>
);

// ---- kit/places/Street.tsx ----
// Sunny town street. Characters stand on the pavement around z=0; shop fronts sit at z=-3.
// Same framing rule as the living room: dress the x -2.1..2.1 strip, spill past it for wide shots.
const STR_WALL_Z = -3;

// One shop front: wall, windows on the upper floors, a shop window and door at street level.
const Shop: React.FC<{ x: number; w: number; h: number; color: string; trim: string; awning: string; seed: number }> = ({ x, w, h, color, trim, awning, seed }) => (
  <group position={[x, 0, STR_WALL_Z]}>
    <Block size={[w, h, 0.4]} color={color} position={[0, h / 2, -0.2]} />
    <Block size={[w + 0.15, 0.18, 0.55]} color={trim} position={[0, h + 0.09, -0.2]} />
    {/* Upper windows, some lit */}
    {Array.from({ length: Math.floor((h - 2.2) / 1.0) }, (_, row) =>
      [-1, 1].map((side) => (
        <group key={`${row}${side}`} position={[side * w * 0.24, 2.85 + row * 1.0, 0.02]}>
          <Block size={[0.5, 0.62, 0.05]} color={trim} />
          <Block size={[0.4, 0.52, 0.02]} color={hash(seed + row * 3 + side) > 0.55 ? "#ffe9a8" : "#9fd8ff"} position={[0, 0, 0.03]} ink={0} />
          <Block size={[0.56, 0.06, 0.14]} color={trim} position={[0, -0.33, 0.05]} />
        </group>
      )),
    )}
    {/* Shop window and door */}
    <Block size={[w * 0.5, 1.1, 0.05]} color="#bfe8ff" position={[-w * 0.15, 1.05, 0.03]} />
    <Block size={[w * 0.5 + 0.1, 0.08, 0.12]} color={trim} position={[-w * 0.15, 0.46, 0.05]} />
    <Block size={[0.6, 1.5, 0.05]} color={trim} position={[w * 0.3, 0.75, 0.03]} />
    <Ball r={0.035} color={CLOTH.amber} position={[w * 0.3 - 0.18, 0.75, 0.08]} ink={0} />
    {/* Striped awning */}
    {Array.from({ length: 6 }, (_, i) => (
      <Block
        key={i}
        size={[w / 6, 0.05, 0.7]}
        color={i % 2 ? "#fff6e6" : awning}
        position={[-w / 2 + w / 12 + (i * w) / 6, 1.95, 0.3]}
        rotation={[0.35, 0, 0]}
        ink={0.012}
      />
    ))}
  </group>
);

export const Street: React.FC = () => (
  <group>
    <color attach="background" args={["#9fd8ff"]} />
    <SetLights>
      <ambientLight intensity={0.9} color="#fff8ea" />
      <directionalLight position={[4, 6, 5]} intensity={2.3} color="#fff1d6" />
      <directionalLight position={[-4, 3, 2]} intensity={0.45} color="#cfe3ff" />
    </SetLights>

    {/* Sky plane: the canvas background does not show through reliably, so paint it */}
    <mesh position={[0, 3, -8]}>
      <planeGeometry args={[40, 30]} />
      <meshBasicMaterial color="#9fd8ff" />
    </mesh>

    {/* Clouds above the rooftops */}
    {[
      [-1.6, 5.6, -6],
      [1.9, 6.1, -6],
      [0.3, 6.6, -7],
    ].map(([x, y, z], i) => (
      <group key={i} position={[x, y, z]}>
        <Ball r={0.45} color="#ffffff" scale={[1.4, 0.8, 0.6]} ink={0.02} />
        <Ball r={0.35} color="#ffffff" position={[0.45, -0.05, 0]} scale={[1.2, 0.8, 0.6]} ink={0.02} />
        <Ball r={0.3} color="#ffffff" position={[-0.45, -0.08, 0]} scale={[1.2, 0.8, 0.6]} ink={0.02} />
      </group>
    ))}

    {/* Shop fronts, back to back */}
    <Shop x={-3.3} w={2.4} h={4.6} color="#f2b8a0" trim="#fff3dc" awning={CLOTH.green} seed={1} />
    <Shop x={-1.0} w={2.2} h={5.3} color="#a8c8f0" trim="#f7f2e8" awning={CLOTH.red} seed={7} />
    <Shop x={1.25} w={2.3} h={4.4} color="#f5d27a" trim="#fff8ea" awning={CLOTH.violet} seed={13} />
    <Shop x={3.55} w={2.3} h={5.0} color="#b9e0c4" trim="#fff3dc" awning={CLOTH.blue} seed={21} />

    {/* Hanging sign on the middle shop */}
    <group position={[0.1, 2.55, STR_WALL_Z + 0.25]}>
      <Block size={[0.04, 0.04, 0.5]} color="#3a3340" position={[0, 0.22, -0.05]} />
      <Cyl r={0.26} h={0.06} color={CLOTH.amber} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.05, 0.15]} />
    </group>

    {/* Pavement with paving lines, then kerb and road */}
    <Block size={[16, 0.12, 5]} color="#e3dccd" position={[0, -0.06, -0.5]} ink={0} />
    {Array.from({ length: 15 }, (_, i) => (
      <Block key={`px${i}`} size={[0.025, 0.01, 5]} color="#c9c0ad" position={[-7 + i, 0.002, -0.5]} ink={0} />
    ))}
    {Array.from({ length: 5 }, (_, i) => (
      <Block key={`pz${i}`} size={[16, 0.01, 0.025]} color="#c9c0ad" position={[0, 0.002, -2.5 + i]} ink={0} />
    ))}
    <Block size={[16, 0.14, 0.25]} color="#b8b0a0" position={[0, -0.05, 2.1]} ink={0} />
    <Block size={[16, 0.1, 8]} color="#5b5f6b" position={[0, -0.13, 6.2]} ink={0} />
    {Array.from({ length: 8 }, (_, i) => (
      <Block key={`lane${i}`} size={[0.9, 0.01, 0.12]} color="#fff3dc" position={[-7 + i * 2, -0.075, 4.8]} ink={0} />
    ))}

    {/* Street lamp, left */}
    <group position={[-2.2, 0, -1.6]}>
      <Cyl r={0.12} h={0.25} color="#2f3445" position={[0, 0.125, 0]} />
      <Cyl r={0.045} h={3.2} color="#2f3445" position={[0, 1.7, 0]} />
      <Cyl r={0.2} rTop={0.08} h={0.3} color="#2f3445" position={[0, 3.4, 0]} />
      <Ball r={0.14} color="#ffe9a8" position={[0, 3.2, 0]} />
    </group>

    {/* Tree in a planter, right */}
    <group position={[2.35, 0, -1.4]}>
      <Block size={[0.7, 0.4, 0.7]} color="#8a5a34" position={[0, 0.2, 0]} />
      <Cyl r={0.08} rTop={0.06} h={1.6} color="#6b4630" position={[0, 1.2, 0]} />
      <Ball r={0.55} color={CLOTH.green} position={[0, 2.2, 0]} />
      <Ball r={0.42} color="#3fa86a" position={[-0.4, 1.95, 0.1]} />
      <Ball r={0.42} color="#3fa86a" position={[0.42, 2.0, -0.05]} />
      <Ball r={0.35} color={CLOTH.green} position={[0.1, 2.6, 0.15]} />
    </group>

    {/* Bench against the shop window */}
    <group position={[-0.9, 0, STR_WALL_Z + 0.55]}>
      <Block size={[1.4, 0.07, 0.4]} color="#a8703f" position={[0, 0.45, 0]} />
      <Block size={[1.4, 0.3, 0.06]} color="#a8703f" position={[0, 0.7, -0.18]} />
      <Block size={[0.06, 0.45, 0.35]} color="#2f3445" position={[-0.6, 0.22, 0]} />
      <Block size={[0.06, 0.45, 0.35]} color="#2f3445" position={[0.6, 0.22, 0]} />
    </group>

    {/* Postbox and fire hydrant on the pavement */}
    <group position={[0.75, 0, STR_WALL_Z + 0.5]}>
      <Cyl r={0.22} h={1.0} color={CLOTH.red} position={[0, 0.5, 0]} />
      <Ball r={0.22} color={CLOTH.red} position={[0, 1.0, 0]} scale={[1, 0.5, 1]} />
      <Block size={[0.24, 0.04, 0.05]} color="#1d1a24" position={[0, 0.8, 0.21]} ink={0} />
    </group>
    <group position={[-2.6, 0, 1.3]}>
      <Cyl r={0.13} h={0.5} color={CLOTH.amber} position={[0, 0.25, 0]} />
      <Ball r={0.13} color={CLOTH.amber} position={[0, 0.5, 0]} />
      <Cyl r={0.05} h={0.36} color={CLOTH.amber} rotation={[0, 0, Math.PI / 2]} position={[0, 0.33, 0]} />
    </group>

    {/* Foreground, below the caption band: kept low so it never hides a character */}
    <group position={[0.4, 0, 3.4]}>
      {[-1.3, 1.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Cyl r={0.1} h={0.55} color="#2f3445" position={[0, 0.275, 0]} />
          <Ball r={0.1} color="#2f3445" position={[0, 0.55, 0]} />
          <Cyl r={0.105} h={0.07} color={CLOTH.amber} position={[0, 0.4, 0]} ink={0.01} />
        </group>
      ))}
      <group position={[0.4, 0, 0.2]}>
        <Block size={[0.5, 0.05, 0.5]} color={CLOTH.red} position={[0, 0.025, 0]} />
        <Cyl r={0.06} rTop={0.02} h={0.55} color={CLOTH.red} position={[0, 0.3, 0]} />
        <Cyl r={0.12} rTop={0.09} h={0.08} color="#ffffff" position={[0, 0.26, 0]} ink={0} />
      </group>
      <Cyl r={0.35} h={0.02} color="#3a3d46" position={[-0.5, -0.07, 0.6]} />
    </group>
  </group>
);

// ---- kit/places/Lab.tsx ----
// Bright science lab. Characters stand around z=0; the back wall sits at z=-3.
// Tiled lower wall, a whiteboard and a chart grid above head height, a bench of glassware across the back.
const LAB_WALL_Z = -3;
const LIQUIDS = [CLOTH.green, CLOTH.violet, CLOTH.amber, CLOTH.blue, CLOTH.red, CLOTH.teal];

// A flask: a glass bulb and neck, with the liquid as a slightly wider squashed ball so it shows through the bottom half.
const Flask: React.FC<{ position: [number, number, number]; r?: number; liquid: string }> = ({ position, r = 0.16, liquid }) => (
  <group position={position}>
    <Ball r={r} color="#e8f6ff" position={[0, r, 0]} />
    <Ball r={r * 1.03} color={liquid} position={[0, r * 0.62, 0]} scale={[1, 0.62, 1]} ink={0.02} />
    <Cyl r={r * 0.32} h={r * 1.4} color="#e8f6ff" position={[0, r * 2.4, 0]} />
  </group>
);

const Beaker: React.FC<{ position: [number, number, number]; h?: number; liquid: string }> = ({ position, h = 0.32, liquid }) => (
  <group position={position}>
    <Cyl r={0.11} h={h} color="#e8f6ff" position={[0, h / 2, 0]} />
    <Cyl r={0.113} h={h * 0.55} color={liquid} position={[0, h * 0.275, 0]} ink={0.02} />
  </group>
);

export const Lab: React.FC = () => (
  <group>
    <color attach="background" args={["#9fdcc8"]} />
    <SetLights>
      <ambientLight intensity={0.9} color="#f4fbff" />
      <directionalLight position={[3, 6, 4]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[-4, 3, 2]} intensity={0.5} color="#d6fff0" />
    </SetLights>

    {/* Floor: big pale tiles */}
    <Block size={[14, 0.1, 12]} color="#cfd8de" position={[0, -0.05, 2]} ink={0} />
    {Array.from({ length: 15 }, (_, i) => (
      <Block key={`x${i}`} size={[0.025, 0.01, 12]} color="#aeb9c2" position={[-7 + i, 0.002, 2]} ink={0} />
    ))}
    {Array.from({ length: 12 }, (_, i) => (
      <Block key={`z${i}`} size={[14, 0.01, 0.025]} color="#aeb9c2" position={[0, 0.002, -3 + i]} ink={0} />
    ))}

    {/* Back wall: mint paint above, white tiles below, a steel rail between */}
    <Block size={[14, 7, 0.2]} color="#9fdcc8" position={[0, 3.5, LAB_WALL_Z - 0.1]} ink={0} />
    <Block size={[14, 1.5, 0.04]} color="#f7fbfc" position={[0, 0.75, LAB_WALL_Z + 0.02]} ink={0} />
    {Array.from({ length: 29 }, (_, i) => (
      <Block key={`t${i}`} size={[0.02, 1.5, 0.01]} color="#cfe0e6" position={[-7 + i * 0.5, 0.75, LAB_WALL_Z + 0.05]} ink={0} />
    ))}
    {[0.5, 1.0].map((y) => (
      <Block key={y} size={[14, 0.02, 0.01]} color="#cfe0e6" position={[0, y, LAB_WALL_Z + 0.05]} ink={0} />
    ))}
    <Block size={[14, 0.08, 0.08]} color="#9aa7b2" position={[0, 1.52, LAB_WALL_Z + 0.04]} />

    {/* Whiteboard with scribbled working, left of centre */}
    <group position={[-0.75, 3.0, LAB_WALL_Z + 0.04]}>
      <Block size={[2.0, 1.25, 0.05]} color="#9aa7b2" />
      <Block size={[1.88, 1.13, 0.02]} color="#ffffff" position={[0, 0, 0.03]} ink={0} />
      {[0.35, 0.12, -0.11].map((y, i) => (
        <Block key={i} size={[0.7 + hash(i + 3) * 0.6, 0.035, 0.01]} color={i === 1 ? CLOTH.red : "#2f3445"} position={[-0.75 + (0.35 + hash(i + 3) * 0.3), y, 0.045]} ink={0} />
      ))}
      {/* A rising line chart in the corner */}
      {[0, 1, 2, 3].map((i) => (
        <Block key={`c${i}`} size={[0.24, 0.035, 0.01]} color={CLOTH.blue} position={[0.35 + i * 0.17, -0.32 + i * 0.08, 0.045]} rotation={[0, 0, 0.45]} ink={0} />
      ))}
      <Ball r={0.11} color={CLOTH.green} position={[-0.55, -0.32, 0.045]} scale={[1, 1, 0.15]} ink={0.015} />
      <Block size={[1.9, 0.06, 0.12]} color="#9aa7b2" position={[0, -0.62, 0.06]} />
      <Block size={[0.14, 0.04, 0.04]} color={CLOTH.red} position={[0.5, -0.57, 0.08]} />
    </group>

    {/* Chart grid (elements style) to the right: coloured squares */}
    <group position={[1.25, 3.25, LAB_WALL_Z + 0.04]}>
      <Block size={[1.15, 0.95, 0.04]} color="#ffffff" />
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => (
          <Block
            key={`${r}-${c}`}
            size={[0.17, 0.17, 0.02]}
            color={LIQUIDS[Math.floor(hash(r * 5 + c + 20) * LIQUIDS.length)]}
            position={[-0.42 + c * 0.21, 0.32 - r * 0.21, 0.03]}
            ink={0.008}
          />
        )),
      )}
    </group>

    {/* Wall clock, high left */}
    <group position={[-2.1, 4.3, LAB_WALL_Z + 0.05]}>
      <Cyl r={0.3} h={0.08} color="#2f3445" rotation={[Math.PI / 2, 0, 0]} />
      <Cyl r={0.25} h={0.02} color="#ffffff" rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.045]} ink={0} />
      <Block size={[0.03, 0.17, 0.01]} color="#1d1a24" position={[0, 0.07, 0.06]} ink={0} />
      <Block size={[0.12, 0.03, 0.01]} color={CLOTH.red} position={[0.05, 0, 0.06]} ink={0} />
    </group>

    {/* Shelf of jars above the bench, right */}
    <group position={[1.3, 2.25, LAB_WALL_Z + 0.15]}>
      <Block size={[1.4, 0.06, 0.3]} color="#9aa7b2" />
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[-0.55 + i * 0.27, 0.03, 0]}>
          <Cyl r={0.09} h={0.26 + hash(i + 40) * 0.1} color={LIQUIDS[(i + 2) % LIQUIDS.length]} position={[0, 0.15, 0]} />
          <Cyl r={0.095} h={0.05} color="#2f3445" position={[0, 0.3 + hash(i + 40) * 0.1, 0]} />
        </group>
      ))}
    </group>

    {/* Lab bench across the back with glassware */}
    <group position={[0, 0, LAB_WALL_Z + 0.45]}>
      <Block size={[4.6, 0.1, 0.8]} color="#2f3445" position={[0, 0.95, 0]} />
      <Block size={[4.5, 0.85, 0.7]} color="#f7fbfc" position={[0, 0.45, -0.02]} />
      {[-1.7, -0.6, 0.6, 1.7].map((x) => (
        <group key={x}>
          <Block size={[1.0, 0.7, 0.02]} color="#e3edf2" position={[x, 0.47, 0.34]} ink={0.01} />
          <Block size={[0.22, 0.04, 0.04]} color="#9aa7b2" position={[x, 0.72, 0.37]} />
        </group>
      ))}
      <Flask position={[-1.9, 1.0, 0.05]} liquid={CLOTH.green} r={0.2} />
      <Beaker position={[-1.45, 1.0, 0.1]} liquid={CLOTH.violet} />
      <Beaker position={[-1.2, 1.0, -0.12]} liquid={CLOTH.amber} h={0.24} />
      {/* Test-tube rack */}
      <group position={[-0.4, 1.0, 0.05]}>
        <Block size={[0.6, 0.06, 0.18]} color="#c98f5a" position={[0, 0.2, 0]} />
        <Block size={[0.6, 0.04, 0.18]} color="#c98f5a" position={[0, 0.02, 0]} />
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[-0.21 + i * 0.14, 0.22, 0]}>
            <Cyl r={0.035} h={0.36} color="#e8f6ff" />
            <Cyl r={0.037} h={0.16} color={LIQUIDS[i]} position={[0, -0.09, 0]} ink={0.012} />
          </group>
        ))}
      </group>
      {/* Microscope */}
      <group position={[0.55, 1.0, 0]}>
        <Block size={[0.4, 0.06, 0.3]} color="#2f3445" position={[0, 0.03, 0]} />
        <Block size={[0.08, 0.5, 0.08]} color="#2f3445" position={[-0.1, 0.3, -0.08]} rotation={[0, 0, -0.2]} />
        <Block size={[0.26, 0.04, 0.22]} color="#9aa7b2" position={[0.04, 0.2, 0]} />
        <Cyl r={0.06} h={0.42} color="#ffffff" position={[0.04, 0.48, 0]} rotation={[0, 0, 0.35]} />
        <Cyl r={0.04} h={0.1} color="#2f3445" position={[-0.04, 0.72, 0]} rotation={[0, 0, 0.35]} />
      </group>
      <Flask position={[1.25, 1.0, 0.1]} liquid={CLOTH.blue} />
      <Beaker position={[1.6, 1.0, -0.1]} liquid={CLOTH.red} h={0.38} />
      <Flask position={[1.95, 1.0, 0.05]} liquid={CLOTH.amber} r={0.13} />
    </group>

    {/* Tall plant in the far-left corner and a fume hood edge on the right, for wide shots */}
    <group position={[-2.9, 0, LAB_WALL_Z + 0.7]}>
      <Cyl r={0.2} rTop={0.25} h={0.45} color="#ffffff" position={[0, 0.225, 0]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Ball key={i} r={0.17} color={i % 2 ? "#3fa86a" : CLOTH.green} position={[Math.sin(i * 1.3) * 0.15, 0.6 + i * 0.14, Math.cos(i * 1.3) * 0.1]} scale={[1, 1.6, 0.6]} />
      ))}
    </group>
    <group position={[3.2, 0, LAB_WALL_Z + 0.5]}>
      <Block size={[1.2, 2.8, 0.9]} color="#e3edf2" position={[0, 1.4, 0]} />
      <Block size={[1.0, 1.0, 0.04]} color="#bfe6ff" position={[0, 1.65, 0.46]} ink={0.01} />
      <Block size={[1.1, 0.06, 0.1]} color={CLOTH.amber} position={[0, 2.2, 0.5]} />
    </group>

    {/* Foreground, below the caption band: the edge of a low trolley with a notebook and a big round flask */}
    <group position={[0.4, 0, 3.6]}>
      <Block size={[2.4, 0.08, 1.0]} color="#9aa7b2" position={[0, 0.38, 0]} />
      <Block size={[0.06, 0.36, 0.06]} color="#2f3445" position={[-1.1, 0.18, -0.42]} />
      <Block size={[0.06, 0.36, 0.06]} color="#2f3445" position={[1.1, 0.18, -0.42]} />
      <Block size={[0.5, 0.05, 0.36]} color={CLOTH.amber} position={[-0.6, 0.445, 0]} rotation={[0, -0.25, 0]} />
      <Block size={[0.4, 0.01, 0.02]} color="#2f3445" position={[-0.6, 0.475, 0.05]} rotation={[0, -0.25, 0]} ink={0} />
      <Flask position={[0.5, 0.42, -0.1]} liquid={CLOTH.violet} r={0.11} />
      <Beaker position={[0.85, 0.42, 0.05]} liquid={CLOTH.green} h={0.18} />
    </group>
  </group>
);

// ---- kit/places/Space.tsx ----
// Moon surface at night. Characters stand around z=0 on grey dust; there is no wall,
// so a starry sky sits far back at z=-8 with Earth and a ringed planet in the visible strip.
// The rocket and flag stand near the back, inside x -2..2 where portrait framing can see them.
const SKY_Z = -8;
const STAR_COLORS = ["#ffffff", "#fff3c4", "#cfe3ff"];

export const Space: React.FC = () => (
  <group>
    <color attach="background" args={["#1b1640"]} />
    <SetLights>
      <ambientLight intensity={0.8} color="#dcd6ff" />
      <directionalLight position={[3, 6, 4]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, 3, 2]} intensity={0.6} color="#9fb8ff" />
    </SetLights>

    {/* Sky plane: the canvas background does not show through reliably, so paint it */}
    <mesh position={[0, 3, SKY_Z - 0.5]}>
      <planeGeometry args={[40, 30]} />
      <meshBasicMaterial color="#1b1640" />
    </mesh>

    {/* Stars: small dots spread over the sky plane */}
    {Array.from({ length: 70 }, (_, i) => (
      <Ball
        key={i}
        r={0.025 + hash(i + 300) * 0.035}
        color={STAR_COLORS[i % STAR_COLORS.length]}
        position={[-4.5 + hash(i + 100) * 9, 1.2 + hash(i + 200) * 7.5, SKY_Z]}
        ink={0}
      />
    ))}

    {/* Earth, high left: blue ball with green land and a white cloud band */}
    <group position={[-1.3, 5.0, SKY_Z + 0.5]}>
      <Ball r={0.62} color={CLOTH.blue} ink={0.03} />
      <Ball r={0.26} color={CLOTH.green} position={[-0.2, 0.18, 0.45]} scale={[1.3, 0.8, 0.5]} ink={0} />
      <Ball r={0.2} color={CLOTH.green} position={[0.25, -0.2, 0.5]} scale={[1, 1.2, 0.4]} ink={0} />
      <Ball r={0.2} color="#ffffff" position={[0.1, 0.35, 0.48]} scale={[1.8, 0.35, 0.5]} ink={0} />
    </group>

    {/* Ringed planet, right */}
    <group position={[1.55, 3.9, SKY_Z + 0.5]} rotation={[0, 0, 0.35]}>
      <Ball r={0.42} color={CLOTH.amber} ink={0.03} />
      <Ball r={0.42} color="#e08f2a" position={[0, -0.12, 0.04]} scale={[1.01, 0.25, 1.01]} ink={0} />
      <mesh rotation={[-Math.PI / 2 + 0.25, 0, 0]} userData={{ outline: false }}>
        <ringGeometry args={[0.55, 0.78, 48]} />
        <meshToonMaterial color={CLOTH.violet} side={2} />
      </mesh>
    </group>

    {/* Ground: grey dust, a darker band of hills on the horizon */}
    <Block size={[20, 0.1, 16]} color="#b9b4c9" position={[0, -0.05, 1]} ink={0} />
    {Array.from({ length: 9 }, (_, i) => (
      <Ball
        key={i}
        r={1}
        color={i % 2 ? "#8f89a6" : "#a39dba"}
        position={[-6 + i * 1.5, 0, -6.2 - hash(i + 60) * 0.6]}
        scale={[1.4 + hash(i + 70) * 0.6, 0.55 + hash(i + 80) * 0.5, 0.8]}
        ink={0.02}
      />
    ))}

    {/* Craters: a light rim with a darker bowl */}
    {[
      [-1.6, -1.2, 0.55],
      [1.3, -2.2, 0.4],
      [2.2, 1.4, 0.5],
      [-2.4, 1.8, 0.35],
      [0.2, -3.6, 0.6],
    ].map(([x, z, r], i) => (
      <group key={i} position={[x, 0, z]}>
        <Cyl r={r * 1.25} rTop={r} h={0.06} color="#cbc6da" position={[0, 0.03, 0]} ink={0.012} seg={32} />
        <mesh position={[0, 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <circleGeometry args={[r * 0.9, 32]} />
          <meshToonMaterial color="#8f89a6" />
        </mesh>
      </group>
    ))}

    {/* Rocket on its fins, back centre, in the gap between the two characters */}
    <group position={[0.1, 0, -3.6]}>
      <Cyl r={0.36} h={2.2} color="#f7f4ff" position={[0, 1.35, 0]} />
      <Cyl r={0.36} rTop={0.02} h={0.7} color={CLOTH.red} position={[0, 2.8, 0]} />
      <Cyl r={0.37} h={0.14} color={CLOTH.red} position={[0, 0.55, 0]} />
      {/* Porthole */}
      <Cyl r={0.15} h={0.06} color="#2f3445" rotation={[Math.PI / 2, 0, 0]} position={[0, 1.95, 0.35]} />
      <Cyl r={0.11} h={0.02} color="#9fd8ff" rotation={[Math.PI / 2, 0, 0]} position={[0, 1.95, 0.39]} ink={0} />
      {/* Three fins */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        return (
          <Block
            key={i}
            size={[0.06, 0.7, 0.5]}
            color={CLOTH.red}
            position={[Math.sin(a) * 0.42, 0.42, Math.cos(a) * 0.42]}
            rotation={[0, a, 0]}
          />
        );
      })}
      <Cyl r={0.22} rTop={0.3} h={0.2} color="#2f3445" position={[0, 0.15, 0]} />
    </group>

    {/* Flag planted at the back left */}
    <group position={[-1.5, 0, -2.6]}>
      <Cyl r={0.025} h={1.7} color="#d8d4e6" position={[0, 0.85, 0]} />
      <Block size={[0.7, 0.45, 0.03]} color={CLOTH.violet} position={[0.37, 1.45, 0]} />
      <Ball r={0.1} color={CLOTH.amber} position={[0.37, 1.45, 0.02]} scale={[1, 1, 0.25]} ink={0} />
      <Ball r={0.06} color="#d8d4e6" position={[0, 1.72, 0]} />
    </group>

    {/* Little rover, back right */}
    <group position={[1.6, 0, -2.4]}>
      <Block size={[0.7, 0.25, 0.45]} color={CLOTH.amber} position={[0, 0.35, 0]} />
      <Block size={[0.5, 0.04, 0.4]} color="#3d6bd8" position={[0, 0.6, 0]} rotation={[0, 0, 0.15]} />
      {[-0.25, 0.25].map((x) =>
        [-0.25, 0.25].map((z) => <Cyl key={`${x}${z}`} r={0.12} h={0.08} color="#2f3445" rotation={[Math.PI / 2, 0, 0]} position={[x, 0.12, z]} />),
      )}
      <Cyl r={0.02} h={0.4} color="#d8d4e6" position={[0.25, 0.68, 0]} />
      <Ball r={0.06} color={CLOTH.red} position={[0.25, 0.9, 0]} />
    </group>

    {/* Wide-shot edges: a tall rock spire left, a radio dish right */}
    <group position={[-3.0, 0, -2.2]}>
      <Cyl r={0.5} rTop={0.15} h={2.2} color="#8f89a6" position={[0, 1.1, 0]} seg={7} />
      <Cyl r={0.3} rTop={0.08} h={1.2} color="#a39dba" position={[0.5, 0.6, 0.2]} seg={6} />
    </group>
    <group position={[3.1, 0, -1.8]}>
      <Cyl r={0.05} h={1.4} color="#d8d4e6" position={[0, 0.7, 0]} />
      <Cyl r={0.6} rTop={0.05} h={0.3} color="#f7f4ff" position={[0, 1.6, 0]} rotation={[0.6, 0, 0]} />
    </group>

    {/* Foreground, below the caption band: low moon rocks */}
    <group position={[0.4, 0, 3.6]}>
      <Ball r={0.32} color="#8f89a6" position={[-0.9, 0.02, 0]} scale={[1.3, 0.7, 1]} />
      <Ball r={0.2} color="#a39dba" position={[-0.45, 0, 0.15]} scale={[1.2, 0.8, 1]} />
      <Ball r={0.26} color="#a39dba" position={[1.0, 0.02, -0.1]} scale={[1.4, 0.7, 1]} />
      <Ball r={0.1} color="#cbc6da" position={[0.45, 0.02, 0.3]} />
    </group>
  </group>
);

// ---- kit/places/DeepSea.tsx ----
// Sea floor. Characters stand around z=0 on sand; deep water is a painted plane at z=-8.
// Life comes from bubbles rising and fish drifting, both pure functions of the frame.
const WATER_Z = -8;
const CORAL = [CLOTH.red, "#ff8fa3", CLOTH.amber, CLOTH.violet];

const Seaweed: React.FC<{ position: [number, number, number]; h: number; seed: number }> = ({ position, h, seed }) => {
  const frame = useCurrentFrame();
  const n = Math.round(h / 0.22);
  return (
    <group position={position}>
      {Array.from({ length: n }, (_, i) => (
        <Ball
          key={i}
          r={0.12}
          color={i % 2 ? "#2f9e6a" : CLOTH.green}
          position={[Math.sin(frame / 22 + i * 0.6 + seed) * 0.05 * i, 0.12 + i * 0.2, 0]}
          scale={[0.8, 1.4, 0.5]}
          ink={0.015}
        />
      ))}
    </group>
  );
};

const Fish: React.FC<{ y: number; z: number; speed: number; color: string; seed: number; r?: number }> = ({ y, z, speed, color, seed, r = 0.16 }) => {
  const frame = useCurrentFrame();
  const span = 9;
  // Wraps around so a fish that swims off one side comes back on the other.
  const x = ((hash(seed) * span + frame * speed) % span) - span / 2;
  return (
    <group position={[x, y + Math.sin(frame / 15 + seed) * 0.06, z]} rotation={[0, speed > 0 ? 0 : Math.PI, 0]}>
      <Ball r={r} color={color} scale={[1.5, 1, 0.6]} ink={0.015} />
      <Cyl r={r * 0.7} rTop={0.01} h={r * 0.9} color={color} rotation={[0, 0, Math.PI / 2]} position={[-r * 1.7, 0, 0]} ink={0.015} />
      <Ball r={r * 0.18} color="#1d1a24" position={[r * 0.8, r * 0.25, r * 0.4]} ink={0} />
    </group>
  );
};

const Bubbles: React.FC<{ x: number; z: number; seed: number }> = ({ x, z, seed }) => {
  const frame = useCurrentFrame();
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const y = ((frame * 0.03 + i * 1.4 + hash(seed) * 5) % 5.6) + 0.2;
        return <Ball key={i} r={0.05 + hash(seed + i) * 0.05} color="#d9fbff" position={[x + Math.sin(frame / 10 + i) * 0.06, y, z]} ink={0.01} />;
      })}
    </group>
  );
};

export const DeepSea: React.FC = () => (
  <group>
    <color attach="background" args={["#0f4c6e"]} />
    <SetLights>
      <ambientLight intensity={0.85} color="#cfefff" />
      <directionalLight position={[2, 7, 3]} intensity={2.0} color="#e6fbff" />
      <directionalLight position={[-4, 3, 2]} intensity={0.5} color="#7fd6ff" />
    </SetLights>

    {/* Water: deep blue at the top, lighter teal near the floor */}
    <mesh position={[0, 3, WATER_Z - 0.5]}>
      <planeGeometry args={[40, 30]} />
      <meshBasicMaterial color="#0f4c6e" />
    </mesh>
    <mesh position={[0, 0.6, WATER_Z - 0.4]}>
      <planeGeometry args={[40, 3]} />
      <meshBasicMaterial color="#1f7a8c" />
    </mesh>
    {/* Light shafts from the surface */}
    {[-1.6, 0.4, 2.0].map((x, i) => (
      <mesh key={i} position={[x, 4.2, WATER_Z - 0.3]} rotation={[0, 0, 0.25]} userData={{ outline: false }}>
        <planeGeometry args={[0.5 + i * 0.15, 9]} />
        <meshBasicMaterial color="#5fb6c9" transparent opacity={0.35} />
      </mesh>
    ))}

    {/* Sand floor with ripples, and dunes on the far edge */}
    <Block size={[20, 0.1, 16]} color="#e8d29a" position={[0, -0.05, 1]} ink={0} />
    {Array.from({ length: 10 }, (_, i) => (
      <Block key={i} size={[3 + hash(i + 5) * 3, 0.01, 0.03]} color="#d4bb7c" position={[-5 + hash(i + 9) * 10, 0.002, -4 + i * 0.9]} rotation={[0, 0.1, 0]} ink={0} />
    ))}
    {Array.from({ length: 8 }, (_, i) => (
      <Ball key={i} r={1} color={i % 2 ? "#d4bb7c" : "#c9ad6a"} position={[-6 + i * 1.7, 0, -6.4]} scale={[1.6, 0.5 + hash(i + 30) * 0.4, 0.8]} ink={0.02} />
    ))}

    {/* Sunken submarine at the back, centred between the characters */}
    <group position={[0.15, 0.9, -4.2]} rotation={[0, 0, 0.12]}>
      <Ball r={0.9} color={CLOTH.amber} scale={[1.9, 0.75, 0.8]} />
      <Block size={[0.6, 0.55, 0.45]} color={CLOTH.amber} position={[0.2, 0.75, 0]} />
      <Cyl r={0.04} h={0.5} color="#2f3445" position={[0.35, 1.25, 0]} />
      {[-0.7, 0, 0.7].map((x) => (
        <group key={x} position={[x, 0.05, 0.62]}>
          <Cyl r={0.17} h={0.06} color="#2f3445" rotation={[Math.PI / 2, 0, 0]} />
          <Cyl r={0.12} h={0.02} color="#9fe7ff" rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.04]} ink={0} />
        </group>
      ))}
      <Block size={[0.08, 0.6, 0.5]} color="#c9862a" position={[-1.75, 0.05, 0]} />
    </group>
    <Bubbles x={0.55} z={-4} seed={11} />

    {/* Coral and rocks along the back */}
    {[
      [-1.7, -2.6],
      [1.6, -2.8],
      [-0.9, -3.4],
    ].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <Ball r={0.35} color="#7d8aa0" position={[0, 0.15, 0]} scale={[1.4, 0.8, 1]} />
        {[0, 1, 2].map((b) => (
          <Cyl key={b} r={0.07} rTop={0.09} h={0.5 + hash(i * 3 + b) * 0.4} color={CORAL[(i + b) % CORAL.length]} position={[-0.2 + b * 0.2, 0.5, 0]} rotation={[0, 0, -0.4 + b * 0.4]} />
        ))}
        <Ball r={0.13} color={CORAL[(i + 1) % CORAL.length]} position={[0.15, 0.4, 0.2]} />
      </group>
    ))}

    {/* Treasure chest, back right */}
    <group position={[1.05, 0, -2.1]} rotation={[0, -0.3, 0]}>
      <Block size={[0.6, 0.35, 0.4]} color="#8a5a34" position={[0, 0.18, 0]} />
      <Block size={[0.6, 0.06, 0.4]} color={CLOTH.amber} position={[0, 0.25, 0]} />
      <Block size={[0.6, 0.2, 0.4]} color="#8a5a34" position={[0, 0.5, -0.12]} rotation={[-0.6, 0, 0]} />
      <Ball r={0.07} color="#ffd75e" position={[-0.1, 0.4, 0.05]} />
      <Ball r={0.07} color="#ffd75e" position={[0.1, 0.38, 0.1]} />
    </group>

    {/* Seaweed groves */}
    <Seaweed position={[-2.2, 0, -2.2]} h={2.2} seed={1} />
    <Seaweed position={[-1.95, 0, -2.0]} h={1.6} seed={2} />
    <Seaweed position={[2.15, 0, -2.3]} h={2.0} seed={3} />
    <Seaweed position={[-0.3, 0, -3.0]} h={1.2} seed={4} />
    <Bubbles x={-2.0} z={-2.2} seed={21} />

    {/* Fish drifting across, kept above head height or behind the characters */}
    <Fish y={3.9} z={-3.5} speed={0.02} color={CLOTH.amber} seed={1} />
    <Fish y={4.5} z={-4} speed={-0.015} color={CLOTH.teal} seed={2} r={0.13} />
    <Fish y={3.4} z={-5} speed={0.012} color={CLOTH.red} seed={3} r={0.2} />
    <Fish y={4.9} z={-5.5} speed={-0.01} color={CLOTH.violet} seed={4} r={0.12} />

    {/* Jellyfish, high right */}
    <group position={[1.5, 4.6, -4]}>
      <Ball r={0.3} color="#ffb3d1" scale={[1, 0.7, 1]} ink={0.02} />
      {[-0.15, 0, 0.15].map((x) => (
        <Cyl key={x} r={0.02} h={0.5} color="#ffb3d1" position={[x, -0.35, 0]} ink={0.01} />
      ))}
    </group>

    {/* Foreground, below the caption band: low coral, a starfish and shells */}
    <group position={[0.4, 0, 3.6]}>
      <Ball r={0.2} color="#7d8aa0" position={[-1.0, 0.02, 0]} scale={[1.4, 0.5, 1]} />
      <Cyl r={0.04} rTop={0.055} h={0.22} color={CLOTH.red} position={[-1.08, 0.18, 0]} rotation={[0, 0, 0.3]} />
      <Cyl r={0.04} rTop={0.055} h={0.19} color="#ff8fa3" position={[-0.92, 0.17, 0.05]} rotation={[0, 0, -0.3]} />
      <group position={[0.2, 0.03, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Block key={i} size={[0.06, 0.2, 0.04]} color={CLOTH.amber} rotation={[0, 0, (i / 5) * Math.PI * 2]} position={[Math.sin((i / 5) * Math.PI * 2) * -0.09, Math.cos((i / 5) * Math.PI * 2) * 0.09, 0]} ink={0.012} />
        ))}
      </group>
      <Ball r={0.1} color="#f7efe0" position={[0.95, 0.03, 0]} scale={[1.2, 0.6, 1]} />
      <Ball r={0.07} color="#ffd9e0" position={[1.2, 0.02, 0.2]} scale={[1.2, 0.6, 1]} />
    </group>
  </group>
);

// ---- kit/places/Diner.tsx ----
// Retro diner. Characters stand around z=0 on a checkerboard floor; the back wall sits at z=-3.
// A counter with stools runs across the back, a menu board and a pie case sit above it,
// and pendant lamps hang in the visible strip.
const DNR_WALL_Z = -3;
const CHROME = "#d6dde4";

const Stool: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, DNR_WALL_Z + 1.25]}>
    <Cyl r={0.2} h={0.04} color={CHROME} position={[0, 0.02, 0]} />
    <Cyl r={0.04} h={0.6} color={CHROME} position={[0, 0.32, 0]} />
    <Cyl r={0.2} h={0.12} color={CLOTH.red} position={[0, 0.66, 0]} />
  </group>
);

const Lamp: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 4.0, DNR_WALL_Z + 1.2]}>
    <Cyl r={0.015} h={1.6} color="#2f3445" position={[0, 0.8, 0]} ink={0} />
    <Cyl r={0.28} rTop={0.06} h={0.25} color={CLOTH.teal} />
    <Ball r={0.09} color="#fff3c4" position={[0, -0.13, 0]} ink={0.01} />
  </group>
);

export const Diner: React.FC = () => (
  <group>
    <color attach="background" args={["#fff3dd"]} />
    <SetLights>
      <ambientLight intensity={0.85} color="#fff6ea" />
      <directionalLight position={[3, 5, 4]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, 3, 2]} intensity={0.5} color="#ffe2c4" />
    </SetLights>

    {/* Floor: black and white checkerboard */}
    <Block size={[14, 0.1, 12]} color="#f7f2e8" position={[0, -0.05, 2]} ink={0} />
    {Array.from({ length: 14 }, (_, c) =>
      Array.from({ length: 12 }, (_, r) =>
        (c + r) % 2 ? (
          <Block key={`${c}-${r}`} size={[0.6, 0.01, 0.6]} color="#2f3445" position={[-4.2 + c * 0.6 + 0.3, 0.002, DNR_WALL_Z + r * 0.6 + 0.3]} ink={0} />
        ) : null,
      ),
    )}

    {/* Back wall: cream above, teal below, a chrome stripe and a red stripe between */}
    <Block size={[14, 7, 0.2]} color="#fff3dd" position={[0, 3.5, DNR_WALL_Z - 0.1]} ink={0} />
    <Block size={[14, 1.6, 0.04]} color={CLOTH.teal} position={[0, 0.8, DNR_WALL_Z + 0.02]} ink={0} />
    <Block size={[14, 0.1, 0.06]} color={CHROME} position={[0, 1.62, DNR_WALL_Z + 0.04]} />
    <Block size={[14, 0.1, 0.06]} color={CLOTH.red} position={[0, 1.75, DNR_WALL_Z + 0.04]} />

    {/* Menu board, high centre: dark board with coloured rows and price dots */}
    <group position={[-0.5, 3.55, DNR_WALL_Z + 0.04]}>
      <Block size={[1.9, 1.05, 0.05]} color="#2f3445" />
      <Block size={[1.4, 0.16, 0.02]} color={CLOTH.amber} position={[0, 0.36, 0.03]} ink={0} />
      {[0.12, -0.08, -0.28].map((y, i) => (
        <group key={y}>
          <Block size={[0.9 - i * 0.12, 0.05, 0.01]} color="#f7f2e8" position={[-0.35 - i * 0.06, y, 0.035]} ink={0} />
          <Ball r={0.06} color={[CLOTH.red, CLOTH.green, CLOTH.violet][i]} position={[0.65, y, 0.035]} scale={[1, 1, 0.2]} ink={0} />
        </group>
      ))}
    </group>

    {/* Round wall clock and a neon star, right */}
    <group position={[1.35, 3.75, DNR_WALL_Z + 0.05]}>
      <Cyl r={0.32} h={0.08} color={CLOTH.red} rotation={[Math.PI / 2, 0, 0]} />
      <Cyl r={0.26} h={0.02} color="#ffffff" rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.045]} ink={0} />
      <Block size={[0.03, 0.18, 0.01]} color="#1d1a24" position={[0, 0.07, 0.06]} ink={0} />
      <Block size={[0.13, 0.03, 0.01]} color="#1d1a24" position={[0.05, 0, 0.06]} ink={0} />
    </group>
    <group position={[1.4, 2.7, DNR_WALL_Z + 0.05]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Block key={i} size={[0.07, 0.3, 0.03]} color="#ff8fa3" rotation={[0, 0, (i / 5) * Math.PI * 2]} position={[Math.sin((i / 5) * Math.PI * 2) * -0.13, Math.cos((i / 5) * Math.PI * 2) * 0.13, 0]} ink={0.01} />
      ))}
    </group>

    {/* Shelf behind the counter: mugs and a pie case */}
    <group position={[-0.4, 2.3, DNR_WALL_Z + 0.15]}>
      <Block size={[2.4, 0.06, 0.3]} color={CHROME} />
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} r={0.08} h={0.16} color={[CLOTH.red, "#ffffff", CLOTH.amber, "#ffffff"][i]} position={[-1.0 + i * 0.22, 0.11, 0]} />
      ))}
      <group position={[0.65, 0.03, 0]}>
        <Block size={[0.9, 0.5, 0.3]} color="#dff3ff" position={[0, 0.25, 0]} ink={0.015} />
        <Cyl r={0.17} h={0.08} color="#d99a52" position={[-0.2, 0.08, 0]} />
        <Cyl r={0.17} h={0.08} color="#ff8fa3" position={[0.2, 0.08, 0]} />
        <Cyl r={0.17} h={0.08} color="#d99a52" position={[0, 0.3, 0]} />
      </group>
    </group>

    {/* Counter across the back, with things on top */}
    <group position={[0, 0, DNR_WALL_Z + 0.7]}>
      <Block size={[4.8, 0.1, 0.75]} color="#f7f2e8" position={[0, 1.05, 0]} />
      <Block size={[4.8, 0.06, 0.78]} color={CHROME} position={[0, 0.98, 0]} />
      <Block size={[4.7, 0.95, 0.65]} color={CLOTH.red} position={[0, 0.48, -0.02]} />
      <Block size={[4.7, 0.08, 0.02]} color={CHROME} position={[0, 0.6, 0.32]} ink={0} />
      {/* Coffee machine */}
      <group position={[-1.75, 1.1, -0.1]}>
        <Block size={[0.45, 0.55, 0.35]} color={CHROME} position={[0, 0.28, 0]} />
        <Cyl r={0.1} h={0.18} color="#5b3a23" position={[0, 0.1, 0.12]} />
      </group>
      {/* Milkshake with a straw and cherry */}
      <group position={[-0.9, 1.1, 0.1]}>
        <Cyl r={0.08} rTop={0.13} h={0.35} color="#ffd9e0" position={[0, 0.18, 0]} />
        <Ball r={0.13} color="#ffffff" position={[0, 0.37, 0]} scale={[1, 0.6, 1]} />
        <Ball r={0.045} color={CLOTH.red} position={[0, 0.47, 0]} />
        <Cyl r={0.015} h={0.35} color={CLOTH.red} position={[0.05, 0.5, 0]} rotation={[0, 0, -0.25]} ink={0.008} />
      </group>
      {/* Cake stand under a dome */}
      <group position={[0.75, 1.1, 0]}>
        <Cyl r={0.04} h={0.12} color={CHROME} position={[0, 0.06, 0]} />
        <Cyl r={0.22} h={0.03} color={CHROME} position={[0, 0.13, 0]} />
        <Cyl r={0.15} h={0.16} color="#ffd9e0" position={[0, 0.23, 0]} />
        <Ball r={0.04} color={CLOTH.red} position={[0, 0.33, 0]} />
      </group>
      {/* Ketchup, mustard and a napkin box */}
      <Cyl r={0.05} h={0.22} color={CLOTH.red} position={[1.5, 1.21, 0.05]} />
      <Cyl r={0.05} h={0.22} color={CLOTH.amber} position={[1.62, 1.21, 0.05]} />
      <Block size={[0.2, 0.14, 0.12]} color={CHROME} position={[1.85, 1.17, 0.05]} />
    </group>
    {[-1.9, -1.1, 0.1, 0.9, 1.75].map((x) => (
      <Stool key={x} x={x} />
    ))}

    <Lamp x={-1.3} />
    <Lamp x={1.0} />

    {/* Wide-shot edges: a red booth left, a jukebox right */}
    <group position={[-3.1, 0, DNR_WALL_Z + 1.2]}>
      <Block size={[1.0, 0.45, 1.4]} color={CLOTH.red} position={[0, 0.25, 0]} />
      <Block size={[0.25, 1.2, 1.4]} color={CLOTH.red} position={[-0.45, 0.6, 0]} />
      <Block size={[0.8, 0.06, 0.9]} color="#f7f2e8" position={[0.6, 0.78, 0]} />
    </group>
    <group position={[3.15, 0, DNR_WALL_Z + 0.7]}>
      <Block size={[0.9, 1.4, 0.6]} color={CLOTH.violet} position={[0, 0.7, 0]} />
      <Ball r={0.45} color={CLOTH.violet} position={[0, 1.4, 0]} scale={[1, 0.8, 0.66]} />
      <Block size={[0.6, 0.45, 0.03]} color={CLOTH.amber} position={[0, 1.0, 0.31]} ink={0.012} />
      {[-0.2, 0, 0.2].map((x) => (
        <Block key={x} size={[0.08, 0.5, 0.03]} color="#ff8fa3" position={[x, 0.45, 0.31]} ink={0.01} />
      ))}
    </group>

    {/* Foreground, below the caption band: the edge of a table with a burger, fries and a soda */}
    <group position={[0.4, 0, 3.6]} scale={0.6}>
      <Block size={[2.2, 0.06, 0.9]} color="#f7f2e8" position={[0, 0.32, 0]} />
      <Block size={[2.22, 0.05, 0.92]} color={CHROME} position={[0, 0.28, 0]} ink={0} />
      <Cyl r={0.05} h={0.28} color={CHROME} position={[0, 0.14, -0.2]} />
      <group position={[-0.55, 0.35, 0]}>
        <Cyl r={0.2} h={0.02} color="#ffffff" position={[0, 0.01, 0]} />
        <Ball r={0.13} color="#d99a52" position={[0, 0.07, 0]} scale={[1, 0.4, 1]} ink={0.012} />
        <Cyl r={0.135} h={0.035} color="#6b3d24" position={[0, 0.06, 0]} ink={0.01} />
        <Cyl r={0.14} h={0.012} color={CLOTH.green} position={[0, 0.085, 0]} ink={0} />
        <Ball r={0.13} color="#d99a52" position={[0, 0.1, 0]} scale={[1, 0.55, 1]} ink={0.012} />
      </group>
      <group position={[0.15, 0.35, 0.05]}>
        <Block size={[0.18, 0.14, 0.12]} color={CLOTH.red} position={[0, 0.07, 0]} />
        {[-0.05, 0, 0.05].map((x, i) => (
          <Block key={x} size={[0.025, 0.1, 0.025]} color="#ffd75e" position={[x, 0.17 + i * 0.01, 0]} rotation={[0, 0, (i - 1) * 0.15]} ink={0.006} />
        ))}
      </group>
      <group position={[0.7, 0.35, -0.05]}>
        <Cyl r={0.08} rTop={0.09} h={0.24} color="#9fd8ff" position={[0, 0.12, 0]} />
        <Cyl r={0.012} h={0.2} color={CLOTH.red} position={[0.02, 0.3, 0]} ink={0.006} />
      </group>
    </group>
  </group>
);

// ---- kit/places/Office.tsx ----
// Open-plan office. Characters stand around z=0 on carpet; the back wall sits at z=-3.
// A whiteboard with a bar chart fills the centre strip, with a city window above it,
// and desks with monitors sit behind each character.
const OFC_WALL_Z = -3;
const DESK = "#e9dcc6";
const METAL = "#c9ced8";

const Desk: React.FC<{ x: number; screen: string }> = ({ x, screen }) => (
  <group position={[x, 0, OFC_WALL_Z + 0.9]}>
    <Block size={[1.3, 0.06, 0.6]} color={DESK} position={[0, 0.75, 0]} />
    <Block size={[0.06, 0.72, 0.55]} color={METAL} position={[-0.6, 0.36, 0]} />
    <Block size={[0.06, 0.72, 0.55]} color={METAL} position={[0.6, 0.36, 0]} />
    {/* Monitor */}
    <Block size={[0.06, 0.25, 0.06]} color="#2f3445" position={[0, 0.9, -0.1]} />
    <Block size={[0.7, 0.42, 0.04]} color="#2f3445" position={[0, 1.2, -0.1]} />
    <Block size={[0.62, 0.34, 0.01]} color={screen} position={[0, 1.2, -0.075]} ink={0} />
    <Block size={[0.5, 0.02, 0.16]} color="#f7f7f7" position={[0, 0.79, 0.12]} />
    <Cyl r={0.05} h={0.1} color={CLOTH.red} position={[0.45, 0.83, 0.1]} />
  </group>
);

export const Office: React.FC = () => (
  <group>
    <color attach="background" args={["#e8eef6"]} />
    <SetLights>
      <ambientLight intensity={0.85} color="#f4f7ff" />
      <directionalLight position={[3, 6, 4]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[-4, 3, 2]} intensity={0.5} color="#dfe8ff" />
    </SetLights>

    {/* Carpet */}
    <Block size={[14, 0.1, 12]} color="#9aa6bd" position={[0, -0.05, 2]} ink={0} />

    {/* Back wall with a skirting board */}
    <Block size={[14, 7, 0.2]} color="#e3ebf7" position={[0, 3.5, OFC_WALL_Z - 0.1]} ink={0} />
    <Block size={[14, 0.15, 0.05]} color="#ffffff" position={[0, 0.08, OFC_WALL_Z + 0.02]} ink={0} />

    {/* Window with a city skyline, high centre */}
    <group position={[0, 4.1, OFC_WALL_Z + 0.03]}>
      <Block size={[2.6, 1.1, 0.06]} color="#ffffff" />
      <Block size={[2.45, 0.95, 0.02]} color="#bfe3ff" position={[0, 0, 0.03]} ink={0} />
      {/* Sun, then buildings packed edge to edge with rows of lit windows */}
      <Cyl r={0.14} h={0.01} color="#ffd75e" rotation={[Math.PI / 2, 0, 0]} position={[0.75, 0.22, 0.04]} ink={0} />
      {[
        [-1.05, 0.34, 0.45, "#7489ad"],
        [-0.74, 0.3, 0.7, "#8fa3c4"],
        [-0.44, 0.32, 0.38, "#6a7fa3"],
        [-0.13, 0.32, 0.62, "#7f94b8"],
        [0.18, 0.3, 0.3, "#6a7fa3"],
        [0.47, 0.3, 0.5, "#8fa3c4"],
        [0.8, 0.38, 0.34, "#7489ad"],
        [1.08, 0.2, 0.55, "#6a7fa3"],
      ].map(([x, w, h, c]) => (
        <group key={x as number} position={[x as number, -0.47 + (h as number) / 2, 0.045]}>
          <Block size={[w as number, h as number, 0.01]} color={c as string} ink={0} />
          {Array.from({ length: Math.floor((h as number) / 0.12) }, (_, r) => (
            <Block key={r} size={[(w as number) * 0.6, 0.03, 0.005]} color="#fff3c4" position={[0, (h as number) / 2 - 0.08 - r * 0.12, 0.008]} ink={0} />
          ))}
        </group>
      ))}
      <Block size={[0.04, 0.95, 0.03]} color="#ffffff" position={[0, 0, 0.05]} ink={0} />
    </group>

    {/* Whiteboard with a rising bar chart and an arrow, the hero of the centre strip */}
    <group position={[0, 2.35, OFC_WALL_Z + 0.05]}>
      <Block size={[1.7, 1.05, 0.05]} color="#ffffff" />
      <Block size={[1.76, 0.05, 0.08]} color={METAL} position={[0, -0.55, 0.03]} />
      {[CLOTH.violet, CLOTH.amber, CLOTH.teal, CLOTH.green].map((c, i) => (
        <Block key={c} size={[0.22, 0.2 + i * 0.17, 0.02]} color={c} position={[-0.5 + i * 0.32, -0.38 + (0.2 + i * 0.17) / 2, 0.035]} ink={0.01} />
      ))}
      <Block size={[1.2, 0.03, 0.01]} color="#2f3445" position={[-0.02, -0.39, 0.03]} ink={0} />
      <Block size={[0.9, 0.035, 0.01]} color={CLOTH.red} position={[0, 0.12, 0.05]} rotation={[0, 0, 0.5]} ink={0} />
      <Block size={[0.16, 0.035, 0.01]} color={CLOTH.red} position={[0.38, 0.33, 0.05]} rotation={[0, 0, 1.6]} ink={0} />
      <Block size={[0.16, 0.035, 0.01]} color={CLOTH.red} position={[0.33, 0.37, 0.05]} rotation={[0, 0, 0.1]} ink={0} />
      {/* Markers on the tray */}
      {[CLOTH.red, CLOTH.blue, CLOTH.green].map((c, i) => (
        <Cyl key={c} r={0.02} h={0.16} color={c} rotation={[0, 0, Math.PI / 2]} position={[0.45 + i * 0.18, -0.5, 0.06]} ink={0.006} />
      ))}
    </group>

    {/* Wall clock, high right */}
    <group position={[1.6, 3.2, OFC_WALL_Z + 0.05]}>
      <Cyl r={0.26} h={0.06} color="#2f3445" rotation={[Math.PI / 2, 0, 0]} />
      <Cyl r={0.21} h={0.02} color="#ffffff" rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.035]} ink={0} />
      <Block size={[0.025, 0.14, 0.01]} color="#1d1a24" position={[0, 0.06, 0.05]} ink={0} />
      <Block size={[0.1, 0.025, 0.01]} color="#1d1a24" position={[0.04, 0, 0.05]} ink={0} />
    </group>

    {/* Sticky notes, high left */}
    <group position={[-1.55, 3.0, OFC_WALL_Z + 0.03]}>
      <Block size={[0.7, 0.55, 0.03]} color="#d9b98c" />
      {[
        [-0.17, 0.12, CLOTH.amber],
        [0.12, 0.14, "#ff8fa3"],
        [-0.12, -0.12, CLOTH.green],
        [0.17, -0.1, "#9fd8ff"],
      ].map(([x, y, c]) => (
        <Block key={c as string} size={[0.18, 0.18, 0.01]} color={c as string} position={[x as number, y as number, 0.025]} rotation={[0, 0, (x as number) * 0.6]} ink={0.008} />
      ))}
    </group>

    {/* Desks behind each character */}
    <Desk x={-1.45} screen="#b9a6ff" />
    <Desk x={1.5} screen="#9fe3c8" />
    {/* Office chair at the right desk */}
    <group position={[1.5, 0, OFC_WALL_Z + 1.5]}>
      <Cyl r={0.25} h={0.04} color="#2f3445" position={[0, 0.05, 0]} />
      <Cyl r={0.03} h={0.4} color={METAL} position={[0, 0.25, 0]} />
      <Block size={[0.5, 0.08, 0.45]} color={CLOTH.blue} position={[0, 0.48, 0]} />
      <Block size={[0.5, 0.5, 0.07]} color={CLOTH.blue} position={[0, 0.78, 0.22]} />
    </group>

    {/* Potted plant in the centre gap, tucked in front of the wall */}
    <group position={[0.15, 0, OFC_WALL_Z + 0.45]}>
      <Cyl r={0.17} rTop={0.21} h={0.4} color={CLOTH.amber} position={[0, 0.2, 0]} />
      <Ball r={0.22} color={CLOTH.green} position={[0, 0.6, 0]} />
      <Ball r={0.17} color="#2f9e6a" position={[-0.15, 0.72, 0.05]} />
      <Ball r={0.15} color={CLOTH.green} position={[0.14, 0.78, -0.02]} />
    </group>

    {/* Wide-shot edges: a water cooler left, a filing cabinet with a printer right */}
    <group position={[-2.9, 0, OFC_WALL_Z + 0.6]}>
      <Block size={[0.45, 0.9, 0.45]} color="#f7f7f7" position={[0, 0.45, 0]} />
      <Cyl r={0.2} h={0.5} color="#9fd8ff" position={[0, 1.15, 0]} />
      <Block size={[0.06, 0.06, 0.06]} color={CLOTH.blue} position={[0, 0.7, 0.24]} ink={0.008} />
    </group>
    <group position={[3.0, 0, OFC_WALL_Z + 0.6]}>
      <Block size={[0.6, 1.3, 0.55]} color={METAL} position={[0, 0.65, 0]} />
      {[0.3, 0.7, 1.1].map((y) => (
        <Block key={y} size={[0.25, 0.04, 0.02]} color="#2f3445" position={[0, y, 0.28]} ink={0} />
      ))}
      <Block size={[0.55, 0.25, 0.45]} color="#f7f7f7" position={[0, 1.43, 0]} />
      <Block size={[0.35, 0.02, 0.2]} color="#ffffff" position={[0, 1.57, 0.05]} ink={0.008} />
    </group>

    {/* Foreground, below the caption band: the edge of a desk with a mug, a notepad and a pen */}
    <group position={[0.4, 0, 3.6]} scale={0.6}>
      <Block size={[2.2, 0.06, 0.9]} color={DESK} position={[0, 0.32, 0]} />
      <Block size={[0.06, 0.3, 0.8]} color={METAL} position={[-1.0, 0.15, 0]} />
      <group position={[-0.5, 0.35, 0]}>
        <Cyl r={0.1} h={0.18} color={CLOTH.violet} position={[0, 0.09, 0]} />
        <Cyl r={0.08} h={0.01} color="#5b3a23" position={[0, 0.18, 0]} ink={0} />
      </group>
      <Block size={[0.4, 0.02, 0.5]} color={CLOTH.amber} position={[0.2, 0.36, 0]} rotation={[0, 0.15, 0]} />
      <Cyl r={0.015} h={0.35} color={CLOTH.blue} rotation={[Math.PI / 2, 0, 1.2]} position={[0.7, 0.37, 0.05]} ink={0.006} />
    </group>
  </group>
);

// ---- kit/places/Museum.tsx ----
// Gallery hall. Characters stand around z=0 on a polished floor; the back wall sits at z=-3.
// A golden trophy on a pedestal under a glass case is the hero in the centre gap,
// framed paintings hang high, and marble columns stand at the wide-shot edges.
const MUS_WALL_Z = -3;
const GOLD = "#e8b84a";
const MARBLE = "#f3efe8";
const FRAME = "#c99a3e";

const Painting: React.FC<{ x: number; y: number; w: number; h: number; sky: string; hill: string; sun: string }> = ({ x, y, w, h, sky, hill, sun }) => (
  <group position={[x, y, MUS_WALL_Z + 0.04]}>
    <Block size={[w + 0.14, h + 0.14, 0.06]} color={FRAME} />
    <Block size={[w, h, 0.02]} color={sky} position={[0, 0, 0.035]} ink={0} />
    <Block size={[w, h * 0.3, 0.01]} color={hill} position={[0, -h * 0.35, 0.045]} ink={0} />
    <Ball r={w * 0.2} color={hill} position={[-w * 0.15, -h * 0.2, 0.045]} scale={[1.2, 0.7, 0.05]} ink={0} />
    <Cyl r={w * 0.09} h={0.01} color={sun} rotation={[Math.PI / 2, 0, 0]} position={[w * 0.25, h * 0.22, 0.05]} ink={0} />
  </group>
);

const Stanchion: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group position={[x, 0, z]}>
    <Cyl r={0.14} h={0.04} color={GOLD} position={[0, 0.02, 0]} />
    <Cyl r={0.03} h={0.75} color={GOLD} position={[0, 0.4, 0]} />
    <Ball r={0.06} color={GOLD} position={[0, 0.8, 0]} />
  </group>
);

const Column: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, MUS_WALL_Z + 0.5]}>
    <Block size={[0.75, 0.25, 0.75]} color={MARBLE} position={[0, 0.12, 0]} />
    <Cyl r={0.28} h={4.6} color={MARBLE} position={[0, 2.55, 0]} seg={12} />
    <Block size={[0.75, 0.25, 0.75]} color={MARBLE} position={[0, 4.95, 0]} />
  </group>
);

export const Museum: React.FC = () => (
  <group>
    <color attach="background" args={["#7a2e3a"]} />
    <SetLights>
      <ambientLight intensity={0.85} color="#fff4ea" />
      <directionalLight position={[3, 7, 4]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[-4, 3, 2]} intensity={0.5} color="#ffe6cc" />
    </SetLights>

    {/* Polished wooden floor with board lines */}
    <Block size={[14, 0.1, 12]} color="#d7a874" position={[0, -0.05, 2]} ink={0} />
    {Array.from({ length: 16 }, (_, i) => (
      <Block key={i} size={[0.02, 0.01, 12]} color="#c3925f" position={[-4.5 + i * 0.6, 0.002, 2]} ink={0} />
    ))}

    {/* Back wall: deep red above a cream dado, with a gold rail between */}
    <Block size={[14, 7, 0.2]} color="#9b3b4a" position={[0, 3.5, MUS_WALL_Z - 0.1]} ink={0} />
    <Block size={[14, 1.2, 0.04]} color="#f1e4cf" position={[0, 0.6, MUS_WALL_Z + 0.02]} ink={0} />
    <Block size={[14, 0.08, 0.06]} color={GOLD} position={[0, 1.22, MUS_WALL_Z + 0.04]} />

    {/* Paintings, high in the visible strip */}
    <Painting x={-1.35} y={3.95} w={0.95} h={0.6} sky="#9fd8ff" hill={CLOTH.green} sun="#ffd75e" />
    <Painting x={0.15} y={4.05} w={0.65} h={0.8} sky="#ffd2b0" hill={CLOTH.violet} sun={CLOTH.red} />
    <Painting x={1.55} y={3.95} w={0.85} h={0.6} sky="#cfe9ff" hill={CLOTH.teal} sun="#ffffff" />
    {/* Small brass picture lamps over each */}
    {[
      [-1.35, 4.35],
      [0.15, 4.55],
      [1.55, 4.35],
    ].map(([x, y]) => (
      <Block key={x} size={[0.4, 0.06, 0.12]} color={GOLD} position={[x, y, MUS_WALL_Z + 0.12]} ink={0.01} />
    ))}

    {/* Hero: a golden trophy on a pedestal under a glass case, in the centre gap */}
    <group position={[0.05, 0, MUS_WALL_Z + 1.3]}>
      <Block size={[0.6, 1.1, 0.6]} color={MARBLE} position={[0, 0.55, 0]} />
      <Block size={[0.7, 0.08, 0.7]} color={MARBLE} position={[0, 1.13, 0]} />
      <group position={[0, 1.17, 0]} scale={1.5}>
        <Cyl r={0.12} h={0.06} color={GOLD} position={[0, 0.03, 0]} />
        <Cyl r={0.03} h={0.18} color={GOLD} position={[0, 0.15, 0]} />
        <Cyl r={0.16} rTop={0.06} h={0.25} color={GOLD} position={[0, 0.36, 0]} rotation={[Math.PI, 0, 0]} />
        <Ball r={0.06} color="#ff8fa3" position={[0, 0.38, 0.14]} ink={0.01} />
      </group>
      {[-0.29, 0.29].flatMap((x) => [-0.29, 0.29].map((z) => (
        <Block key={`${x}${z}`} size={[0.03, 0.75, 0.03]} color={GOLD} position={[x, 1.55, z]} ink={0.006} />
      )))}
      <Block size={[0.64, 0.05, 0.64]} color={GOLD} position={[0, 1.94, 0]} />
      {/* Name plaque */}
      <Block size={[0.32, 0.12, 0.02]} color={GOLD} position={[0, 0.85, 0.31]} ink={0.008} />
    </group>

    {/* Velvet rope in front of the wall art */}
    <Stanchion x={-0.55} z={MUS_WALL_Z + 2.0} />
    <Stanchion x={0.65} z={MUS_WALL_Z + 2.0} />
    <Cyl r={0.03} h={1.2} color={CLOTH.red} rotation={[0, 0, Math.PI / 2]} position={[0.05, 0.7, MUS_WALL_Z + 2.0]} ink={0.01} />

    {/* A bust on a plinth behind the adult, a vase on a plinth behind the kid */}
    <group position={[-1.75, 0, MUS_WALL_Z + 0.6]}>
      <Block size={[0.5, 1.3, 0.5]} color={MARBLE} position={[0, 0.65, 0]} />
      <Block size={[0.45, 0.2, 0.3]} color="#d9d4cc" position={[0, 1.4, 0]} />
      <Ball r={0.2} color="#d9d4cc" position={[0, 1.68, 0]} scale={[0.9, 1.1, 1]} />
    </group>
    <group position={[1.8, 0, MUS_WALL_Z + 0.6]}>
      <Block size={[0.5, 1.1, 0.5]} color={MARBLE} position={[0, 0.55, 0]} />
      <Ball r={0.22} color={CLOTH.teal} position={[0, 1.33, 0]} scale={[1, 1.2, 1]} />
      <Cyl r={0.09} rTop={0.13} h={0.22} color={CLOTH.teal} position={[0, 1.65, 0]} />
      <Block size={[0.3, 0.04, 0.02]} color={GOLD} position={[0, 1.33, 0.22]} ink={0} />
    </group>

    {/* Wide-shot edges: marble columns, with a bench by the left one */}
    <Column x={-3.1} />
    <Column x={3.1} />
    <group position={[-2.6, 0, MUS_WALL_Z + 1.8]}>
      <Block size={[1.0, 0.08, 0.4]} color="#8a5a34" position={[0, 0.45, 0]} />
      <Block size={[0.08, 0.42, 0.35]} color="#2f3445" position={[-0.4, 0.21, 0]} />
      <Block size={[0.08, 0.42, 0.35]} color="#2f3445" position={[0.4, 0.21, 0]} />
    </group>

    {/* Foreground, below the caption band: a low rope barrier and a floor sign */}
    <group position={[0.4, 0, 3.6]} scale={0.6}>
      <Stanchion x={-1.0} z={0} />
      <Stanchion x={0.8} z={0} />
      <Cyl r={0.03} h={1.8} color={CLOTH.red} rotation={[0, 0, Math.PI / 2]} position={[-0.1, 0.62, 0]} ink={0.01} />
      <group position={[1.4, 0, 0.1]} rotation={[0, -0.3, 0]}>
        <Block size={[0.5, 0.35, 0.04]} color="#2f3445" position={[0, 0.45, 0]} rotation={[-0.3, 0, 0]} />
        <Block size={[0.3, 0.04, 0.01]} color={GOLD} position={[0, 0.5, 0.03]} rotation={[-0.3, 0, 0]} ink={0} />
        <Block size={[0.04, 0.3, 0.04]} color="#2f3445" position={[0, 0.15, 0]} />
      </group>
    </group>
  </group>
);

// ---- kit/places/Farm.tsx ----
// Small village farm on a sunny day. Characters stand on the tilled field around z=0.
// Left and centre (x -2.6..1.0) is the field: dirt rows with a few thin sprouts — a poor farm,
// so crop props can fill it later. A low side fence at x 1.15 parts it from the dirt road on the
// right (x 1.4..2.8), where a passer-by walks. A hut, haystack and trees sit behind the back fence.
// Same framing rule as the other sets: dress the x -2.1..2.1 strip, spill past it for wide shots.
const SOIL = "#9a6a43";
const SOIL_DARK = "#7c5233";
const GRASS = "#8fcf6a";
const GRASS_DARK = "#6fb552";
const ROAD = "#e2c58f";
const WOOD = "#a8703f";
const WOOD_DARK = "#7f522c";

// Round-topped tree; `fruit` adds a few coloured dots.
const FarmTree: React.FC<{ position: [number, number, number]; s?: number; fruit?: string }> = ({ position, s = 1, fruit }) => (
  <group position={position} scale={s}>
    <Cyl r={0.13} rTop={0.09} h={1.5} color="#6b4630" position={[0, 0.75, 0]} />
    <Ball r={0.75} color={CLOTH.green} position={[0, 1.95, 0]} />
    <Ball r={0.55} color="#3fa86a" position={[-0.55, 1.65, 0.1]} />
    <Ball r={0.55} color="#3fa86a" position={[0.58, 1.7, -0.05]} />
    <Ball r={0.45} color={CLOTH.green} position={[0.1, 2.5, 0.15]} />
    {fruit &&
      [[-0.35, 2.0, 0.62], [0.3, 1.75, 0.66], [0.55, 2.2, 0.4], [-0.1, 2.45, 0.5], [-0.65, 1.6, 0.5]].map(([x, y, z], i) => (
        <Ball key={i} r={0.08} color={fruit} position={[x, y, z]} ink={0.01} />
      ))}
  </group>
);

// Fence run along x (back fence) or z (side fence): posts plus two rails.
const Fence: React.FC<{ from: number; to: number; at: number; along: "x" | "z"; h?: number }> = ({ from, to, at, along, h = 0.75 }) => {
  const n = Math.max(2, Math.round(Math.abs(to - from) / 0.7) + 1);
  const len = Math.abs(to - from);
  const mid = (from + to) / 2;
  const p = (v: number, y: number): [number, number, number] => (along === "x" ? [v, y, at] : [at, y, v]);
  const railSize = (t: number): [number, number, number] => (along === "x" ? [len, t, 0.05] : [0.05, t, len]);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const v = from + ((to - from) * i) / (n - 1);
        return <Block key={i} size={[0.09, h + 0.1, 0.09]} color={WOOD_DARK} position={p(v, (h + 0.1) / 2)} rotation={[0, 0, (hash(i * 7 + at) - 0.5) * 0.08]} ink={0.012} />;
      })}
      <Block size={railSize(0.07)} color={WOOD} position={p(mid, h * 0.78)} ink={0.012} />
      <Block size={railSize(0.07)} color={WOOD} position={p(mid, h * 0.38)} ink={0.012} />
    </group>
  );
};

// Village hut: mud walls, a door, a small window and a thatched roof.
const Hut: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <Block size={[2.2, 1.7, 1.8]} color="#e6c79a" position={[0, 0.85, 0]} />
    <Block size={[2.25, 0.18, 1.85]} color="#c9a273" position={[0, 0.09, 0]} />
    <Cyl r={1.75} rTop={0.06} h={1.3} seg={4} color="#d9a441" position={[0, 2.35, 0]} rotation={[0, Math.PI / 4, 0]} />
    <Cyl r={1.78} rTop={1.72} h={0.08} seg={4} color="#b98a2f" position={[0, 1.72, 0]} rotation={[0, Math.PI / 4, 0]} ink={0.01} />
    {/* Door and window on the front face */}
    <Block size={[0.55, 1.05, 0.05]} color={WOOD_DARK} position={[0.45, 0.6, 0.91]} />
    <Block size={[0.45, 0.4, 0.05]} color="#3a2a1e" position={[-0.5, 1.05, 0.91]} ink={0.01} />
    <Block size={[0.04, 0.4, 0.07]} color={WOOD} position={[-0.5, 1.05, 0.93]} ink={0} />
    <Block size={[0.45, 0.04, 0.07]} color={WOOD} position={[-0.5, 1.05, 0.93]} ink={0} />
  </group>
);

const Haystack: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <Ball r={0.7} color="#e8c25a" position={[0, 0.35, 0]} scale={[1, 0.85, 1]} />
    <Ball r={0.4} color="#f0cf6e" position={[0.05, 0.85, 0]} scale={[1, 0.8, 1]} />
    <Block size={[1.3, 0.05, 0.05]} color="#c79a35" position={[0, 0.45, 0.66]} rotation={[0, 0, 0.15]} ink={0} />
  </group>
);

// A thin sprout: two little leaves on a short stem — the field before anything grows.
const Sprout: React.FC<{ position: [number, number, number]; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    <Cyl r={0.012} h={0.12} color="#2f9a63" position={[0, 0.06, 0]} ink={0.005} />
    <Ball r={0.05} scale={[1, 0.35, 0.5]} color="#4cbf7a" position={[0.05, 0.12, 0]} rotation={[0, 0, 0.4]} ink={0.006} />
    <Ball r={0.05} scale={[1, 0.35, 0.5]} color="#4cbf7a" position={[-0.05, 0.12, 0]} rotation={[0, 0, -0.4]} ink={0.006} />
  </group>
);

const FIELD_X0 = -2.7;
const FIELD_X1 = 0.95;
const ROWS = [-1.9, -1.45, -1.0, -0.55, -0.1, 0.35, 0.8, 1.25];

export const Farm: React.FC = () => (
  <group>
    <color attach="background" args={["#a6dcff"]} />
    <SetLights>
      <ambientLight intensity={0.9} color="#fff8ea" />
      <directionalLight position={[4, 6, 5]} intensity={2.3} color="#fff1d6" />
      <directionalLight position={[-4, 3, 2]} intensity={0.45} color="#cfe3ff" />
    </SetLights>

    {/* Sky dome, sun and slow-drifting clouds */}
    <KitSkyDome top="#3a8ee6" />
    <Sun position={[2.8, 6.2, -9]} size={0.5} />
    <Cloud position={[-1.8, 5.5, -6.8]} s={0.95} speed={0.0025} span={18} />
    <Cloud position={[0.6, 6.4, -7.2]} s={1.1} speed={0.002} span={18} />
    <Cloud position={[4.2, 5.0, -7]} s={0.85} speed={0.003} span={18} />
    <Birds position={[0, 4.6, -6]} n={3} />
    <Birds position={[2, 5.3, -7.5]} n={2} speed={0.005} phase={300} s={0.8} />

    {/* Rolling hills on the horizon */}
    <Ball r={4} color="#9bd477" position={[-5, -1.6, -7]} scale={[1.6, 0.8, 0.5]} ink={0} />
    <Ball r={4} color="#86c765" position={[3.5, -1.9, -7.2]} scale={[1.8, 0.75, 0.5]} ink={0} />
    <Ball r={3} color="#a7da84" position={[-0.5, -1.6, -6.6]} scale={[1.6, 0.75, 0.5]} ink={0} />

    {/* Grass everywhere */}
    <Block size={[70, 0.1, 50]} color={GRASS} position={[0, -0.06, 0]} ink={0} />
    {Array.from({ length: 26 }, (_, i) => {
      const x = (hash(i * 3 + 1) - 0.5) * 14;
      const z = -5 + hash(i * 5 + 2) * 9.5;
      if (x > FIELD_X0 - 0.2 && x < 2.9 && z > -2.3 && z < 1.6) return null;
      return <Ball key={i} r={0.12} color={GRASS_DARK} position={[x, 0, z]} scale={[1.3, 0.5, 1]} ink={0} />;
    })}

    {/* The field: dirt bed and ridged rows running across */}
    <Block size={[FIELD_X1 - FIELD_X0, 0.06, 3.7]} color={SOIL} position={[(FIELD_X0 + FIELD_X1) / 2, -0.02, -0.3]} ink={0} />
    {ROWS.map((z) => (
      <Block key={z} size={[FIELD_X1 - FIELD_X0 - 0.1, 0.07, 0.2]} color={SOIL_DARK} position={[(FIELD_X0 + FIELD_X1) / 2, 0.03, z]} ink={0.008} />
    ))}
    {/* A few thin sprouts on the back rows only — the farm is poor */}
    {[-2.3, -1.6, -0.7, 0.4].map((x, i) => (
      <Sprout key={`a${i}`} position={[x, 0.06, -1.9]} s={0.9 + hash(i) * 0.3} />
    ))}
    {[-2.0, -1.1, 0.1].map((x, i) => (
      <Sprout key={`b${i}`} position={[x, 0.06, -1.45]} s={0.8 + hash(i + 9) * 0.3} />
    ))}

    {/* Dirt road on the right, running towards the camera */}
    <Block size={[1.4, 0.04, 22]} color={ROAD} position={[2.1, -0.005, 2.5]} ink={0} />
    {Array.from({ length: 10 }, (_, i) => (
      <Ball key={`st${i}`} r={0.05} color="#c9a978" position={[1.6 + hash(i * 11) * 1.0, 0.01, -5 + i * 1.1]} scale={[1.2, 0.4, 1]} ink={0} />
    ))}

    {/* Fences: back of the field, and a low side fence between field and road */}
    <Fence along="x" at={-2.3} from={-3.4} to={1.15} />
    <Fence along="z" at={1.15} from={-2.3} to={1.2} h={0.6} />

    {/* Behind the field: hut, haystack, trees */}
    <Hut position={[-2.7, 0, -4.0]} />
    <Haystack position={[-0.6, 0, -3.3]} />
    <FarmTree position={[0.9, 0, -4.2]} s={0.95} fruit={CLOTH.red} />
    <FarmTree position={[3.9, 0, -3.0]} s={1.1} />
    <FarmTree position={[-5.2, 0, -3.4]} s={1.0} />
    <FarmTree position={[5.6, 0, -5.0]} s={0.9} fruit={CLOTH.amber} />

    {/* Wooden cart parked by the road, right */}
    <group position={[3.5, 0, -1.0]} rotation={[0, -0.4, 0]}>
      <Block size={[1.0, 0.3, 0.7]} color={WOOD} position={[0, 0.55, 0]} />
      {[-0.4, 0.4].map((z) => (
        <Cyl key={z} r={0.3} h={0.06} color={WOOD_DARK} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.3, z]} />
      ))}
      <Block size={[0.8, 0.05, 0.05]} color={WOOD_DARK} position={[-0.8, 0.45, 0.15]} rotation={[0, 0, 0.2]} />
      <Block size={[0.8, 0.05, 0.05]} color={WOOD_DARK} position={[-0.8, 0.45, -0.15]} rotation={[0, 0, 0.2]} />
    </group>

    {/* Background life, all slow: hens by the hut, a goat behind the fence, villagers on the road */}
    <Chicken position={[-1.6, 0, -3.0]} facing={0.6} />
    <Chicken position={[-2.3, 0, -2.75]} facing={-0.8} phase={37} color="#c8743a" />
    <Chicken position={[-3.6, 0, -2.9]} facing={1.6} phase={61} />
    <Goat position={[0.35, 0, -2.95]} facing={-1.3} />
    <Villager from={[2.0, -7]} to={[2.3, -3.4]} speed={0.003} cloth={CLOTH.red} skin={SKIN.brown} load />
    <Villager from={[-6.5, -5.2]} to={[-3.8, -5.6]} speed={0.0035} phase={0.5} cloth={CLOTH.blue} skin={SKIN.tan} />
    <Butterflies center={[-1.2, 0.9, -1.2]} n={2} />
    <Motes center={[0, 1.5, 0]} />
    <FallingLeaves from={[0.9, 2.2, -4.2]} color="#5fae4a" />

    {/* Foreground, below the caption band: kept low so it never hides a character */}
    <Foreground grass={GRASS_DARK} wood={WOOD_DARK} bale={-1.9} posts={2.6} />
  </group>
);

// ---- kit/places/Reservoir.tsx ----
// City reservoir at high noon. Characters stand on the concrete walkway around z=0 (z -0.4..2.4).
// Behind them a sloped concrete bank drops to the water, which spreads from z -1.6 back to z -16
// at y -0.7, with a far bank of dry hills and a city skyline. A low rail runs along the edge.
// Water props (BallSwarm) go on the surface: y -0.7, x -6..6, z -2..-12.
// For the water itself use angle("overhead", [0, -0.7, -4]) or angle("high", [0, -0.2, -3]).
export const WATER_Y = -0.7;
const CONCRETE = "#d8d2c4";
const CONCRETE_DARK = "#bdb5a3";

export const Reservoir: React.FC = () => (
  <group>
    <KitSkyDome />
    <NoonLights />
    <Sun />
    <Cloud position={[-5, 9, -30]} s={3} />
    <Cloud position={[7, 11, -34]} s={3.4} />

    {/* Walkway the characters stand on */}
    <Block size={[30, 0.2, 3.2]} color={CONCRETE} position={[0, -0.1, 0.9]} ink={0} />
    {Array.from({ length: 15 }, (_, i) => (
      <Block key={i} size={[0.03, 0.01, 3.2]} color={CONCRETE_DARK} position={[-14 + i * 2, 0.003, 0.9]} ink={0} />
    ))}
    {/* Front edge, so low shots see a kerb rather than nothing */}
    <Block size={[30, 1.2, 0.3]} color={CONCRETE_DARK} position={[0, -0.6, 2.55]} ink={0} />
    <Block size={[30, 0.1, 20]} color="#c9b98f" position={[0, -1.2, 12]} ink={0} />

    {/* Sloped bank down to the water */}
    <Block size={[30, 0.16, 1.9]} color={CONCRETE_DARK} position={[0, -0.36, -1.05]} rotation={[-0.42, 0, 0]} ink={0} />

    {/* Rail along the edge: posts and two tubes */}
    {Array.from({ length: 11 }, (_, i) => (
      <Cyl key={i} r={0.03} h={0.8} color="#4a6b8a" position={[-10 + i * 2, 0.4, -0.3]} ink={0.012} />
    ))}
    <Cyl r={0.025} h={30} color="#4a6b8a" position={[0, 0.78, -0.3]} rotation={[0, 0, Math.PI / 2]} ink={0.012} />
    <Cyl r={0.02} h={30} color="#4a6b8a" position={[0, 0.45, -0.3]} rotation={[0, 0, Math.PI / 2]} ink={0.012} />

    {/* The water */}
    <Water size={[60, 16]} position={[0, WATER_Y, -9.6]} />

    {/* Far bank: dry hills and a little skyline */}
    <Block size={[60, 1.4, 2]} color="#d6c08a" position={[0, -0.2, -17.5]} ink={0} />
    {[
      [-12, -24, 7, "#c7ad74"],
      [-3, -26, 9, "#b89c66"],
      [8, -25, 8, "#c7ad74"],
      [17, -27, 10, "#b89c66"],
    ].map(([x, z, r, c], i) => (
      <Ball key={i} r={r as number} color={c as string} position={[x as number, -(r as number) * 0.62, z as number]} scale={[1.6, 0.7, 0.6]} ink={0} />
    ))}
    {[
      [-6, 2.4, "#9fb3c8"],
      [-4.6, 3.6, "#b4c4d6"],
      [-3.4, 2.0, "#8fa4ba"],
      [3.8, 3.0, "#b4c4d6"],
      [5.1, 4.4, "#9fb3c8"],
      [6.4, 2.6, "#8fa4ba"],
    ].map(([x, h, c], i) => (
      <Block key={`b${i}`} size={[1.1, h as number, 0.8]} color={c as string} position={[x as number, 0.5 + (h as number) / 2, -19]} ink={0.02} />
    ))}

    {/* Intake tower out in the water */}
    <group position={[3.2, WATER_Y, -7]}>
      <Cyl r={0.45} h={2.2} color={CONCRETE} position={[0, 1.1, 0]} />
      <Cyl r={0.55} rTop={0.2} h={0.5} color="#a85a3c" position={[0, 2.45, 0]} />
    </group>
  </group>
);

// ---- kit/places/Beach.tsx ----
// Sunny beach. Characters stand on the sand around z=0. The sea starts at z -2.5 and runs to the
// horizon; small waves break along the shore. A striped umbrella and towel sit on the right,
// a lifeguard tower far left, palm on the left edge. Same strip rule: dress x -2.1..2.1.
const SAND = "#f1d79b";
const SAND_DARK = "#e2c27f";

const Palm: React.FC<{ position: [number, number, number]; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    {[0, 1, 2, 3, 4].map((i) => (
      <Cyl key={i} r={0.13 - i * 0.012} h={0.62} color={i % 2 ? "#9c6b47" : "#b07d52"} position={[i * 0.06, 0.3 + i * 0.6, 0]} rotation={[0, 0, -0.08]} />
    ))}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2;
      return (
        <group key={`l${i}`} position={[0.3, 3.1, 0]} rotation={[0, a, 0]}>
          <Block size={[1.3, 0.05, 0.32]} color={i % 2 ? CLOTH.green : "#3fa86a"} position={[0.6, -0.2, 0]} rotation={[0, 0, -0.38]} ink={0.015} />
        </group>
      );
    })}
  </group>
);

export const Beach: React.FC = () => (
  <group>
    <KitSkyDome top="#3a9cf0" horizon="#fff6d6" />
    <NoonLights />
    <Sun position={[-6, 16, -42]} />
    <Cloud position={[4, 8, -28]} s={2.6} />
    <Cloud position={[-8, 10, -32]} s={3} />

    {/* Sand */}
    <Block size={[40, 0.2, 14]} color={SAND} position={[0, -0.1, 4.5]} ink={0} />
    {Array.from({ length: 22 }, (_, i) => {
      const x = Math.sin(i * 12.9898) * 7;
      const z = 0.5 + Math.abs(Math.sin(i * 78.233)) * 5;
      return <Block key={i} size={[0.25, 0.01, 0.06]} color={SAND_DARK} position={[x, 0.003, z]} ink={0} />;
    })}
    {/* Wet sand and foam line */}
    <Block size={[40, 0.2, 1.2]} color="#d9bd80" position={[0, -0.14, -1.9]} ink={0} />
    <Block size={[40, 0.03, 0.18]} color="#ffffff" position={[0, -0.03, -2.45]} ink={0} />

    {/* Sea */}
    <Water size={[90, 40]} position={[0, -0.06, -22.5]} color="#2a9ad6" ripples={20} />

    {/* Umbrella and towel, right */}
    <group position={[2.2, 0, -0.9]}>
      <Cyl r={0.03} h={2.3} color="#f4f1ea" position={[0, 1.15, 0]} rotation={[0, 0, 0.12]} ink={0.012} />
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} position={[-0.14, 2.3, 0]} rotation={[0, (i / 8) * Math.PI * 2, 0.12]}>
          <mesh position={[0.45, -0.18, 0]} rotation={[0, 0, -0.38]}>
            <boxGeometry args={[0.95, 0.02, 0.38]} />
            <meshToonMaterial color={i % 2 ? "#ffffff" : CLOTH.red} />
          </mesh>
        </group>
      ))}
      <Block size={[0.7, 0.02, 1.5]} color={CLOTH.blue} position={[-0.6, 0.01, 0.7]} ink={0.01} />
      <Block size={[0.7, 0.021, 0.2]} color="#ffffff" position={[-0.6, 0.012, 0.3]} ink={0} />
    </group>

    {/* Lifeguard tower, far left */}
    <group position={[-4.2, 0, -1.5]}>
      {[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z], i) => (
        <Cyl key={i} r={0.04} h={1.6} color="#f4f1ea" position={[x, 0.8, z]} ink={0.012} />
      ))}
      <Block size={[1.1, 0.8, 1.1]} color={CLOTH.red} position={[0, 2.0, 0]} />
      <Block size={[1.3, 0.1, 1.3]} color="#f4f1ea" position={[0, 2.45, 0]} />
    </group>

    <Palm position={[-2.6, 0, -1.0]} s={0.95} />
    <Ball r={0.18} color={CLOTH.amber} position={[0.9, 0.18, 1.6]} ink={0.015} />
  </group>
);

// ---- kit/places/Desert.tsx ----
// Dry, sun-baked roadside: cracked dirt, a white picket fence behind the characters, a dead lawn,
// cacti and mesas on the horizon, a two-lane road in front (z 2.4..5). Drought, heat, "no water".
// Characters stand around z=0. The fence runs along z -1.6, 0.9 tall — keep signs above it.
const DES_DIRT = "#e0b878";
const DIRT_DARK = "#c99a5a";

const Cactus: React.FC<{ position: [number, number, number]; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    <Cyl r={0.2} h={1.6} color="#4f9a55" position={[0, 0.8, 0]} />
    <Ball r={0.2} color="#4f9a55" position={[0, 1.6, 0]} />
    <Cyl r={0.12} h={0.55} color="#4f9a55" position={[0.36, 1.05, 0]} />
    <Block size={[0.32, 0.18, 0.18]} color="#4f9a55" position={[0.22, 0.8, 0]} ink={0.02} />
    <Cyl r={0.11} h={0.45} color="#4f9a55" position={[-0.32, 0.9, 0]} />
    <Block size={[0.26, 0.16, 0.16]} color="#4f9a55" position={[-0.2, 0.7, 0]} ink={0.02} />
  </group>
);

export const Desert: React.FC = () => (
  <group>
    <KitSkyDome top="#3d95e6" horizon="#ffe9b0" />
    <NoonLights strength={3} />
    <Sun position={[2, 18, -40]} size={3} />
    <Cloud position={[-7, 10, -34]} s={2.4} />

    {/* Ground with cracks */}
    <Block size={[50, 0.2, 40]} color={DES_DIRT} position={[0, -0.1, -8]} ink={0} />
    {Array.from({ length: 26 }, (_, i) => {
      const x = Math.sin(i * 12.9898) * 6;
      const z = -1 + Math.sin(i * 78.233) * 2.2;
      return <Block key={i} size={[0.5, 0.008, 0.03]} color={DIRT_DARK} position={[x, 0.004, z]} rotation={[0, i * 0.7, 0]} ink={0} />;
    })}
    {/* Dead yellow lawn behind the fence */}
    <Block size={[20, 0.02, 3]} color="#d9c36a" position={[0, 0.01, -3.2]} ink={0} />

    {/* White picket fence */}
    {Array.from({ length: 23 }, (_, i) => (
      <group key={i} position={[-5.5 + i * 0.5, 0, -1.6]}>
        <Block size={[0.12, 0.8, 0.05]} color="#fbf7ee" position={[0, 0.4, 0]} ink={0.012} />
        <Block size={[0.085, 0.085, 0.05]} color="#fbf7ee" position={[0, 0.8, 0]} rotation={[0, 0, Math.PI / 4]} ink={0.012} />
      </group>
    ))}
    <Block size={[11.5, 0.08, 0.04]} color="#fbf7ee" position={[0, 0.25, -1.63]} ink={0.012} />
    <Block size={[11.5, 0.08, 0.04]} color="#fbf7ee" position={[0, 0.6, -1.63]} ink={0.012} />

    {/* A small house behind */}
    <group position={[-1.2, 0, -5]}>
      <Block size={[3.2, 1.8, 2]} color="#f2d6b0" position={[0, 0.9, 0]} />
      <Block size={[3.5, 0.15, 2.3]} color={CLOTH.red} position={[0, 1.95, 0]} />
      <Block size={[0.6, 1.1, 0.05]} color="#8a5a34" position={[0.6, 0.55, 1.01]} />
      <Block size={[0.7, 0.55, 0.05]} color="#bfe8ff" position={[-0.7, 1.05, 1.01]} />
    </group>

    {/* Road in front */}
    <Block size={[50, 0.04, 2.6]} color="#5b5f6b" position={[0, 0.0, 3.7]} ink={0} />
    {Array.from({ length: 12 }, (_, i) => (
      <Block key={`l${i}`} size={[0.9, 0.01, 0.1]} color="#ffd23f" position={[-11 + i * 2, 0.025, 3.7]} ink={0} />
    ))}

    <Cactus position={[2.6, 0, -2.6]} />
    <Cactus position={[-3.4, 0, -3.4]} s={1.2} />
    <Cactus position={[5.5, 0, -7]} s={1.4} />

    {/* Mesas on the horizon */}
    {[
      [-14, -32, 8, 3.2],
      [-2, -36, 6, 2.4],
      [12, -33, 10, 4],
    ].map(([x, z, w, h], i) => (
      <group key={i} position={[x, 0, z]}>
        <Block size={[w, h, 3]} color="#c9774a" position={[0, h / 2, 0]} ink={0.04} />
        <Block size={[w + 0.6, 0.4, 3.2]} color="#b35f37" position={[0, h, 0]} ink={0.04} />
      </group>
    ))}
  </group>
);

// ---- kit/places/Village.tsx ----
// A small, cheerful village square: packed-dirt ground, a ring of colourful thatched cottages behind,
// a stone well on the left, leafy trees, bunting between the houses, a lane leading off to the right.
// Characters stand around z=0, x within ±1.4. The well sits at x -2.1, z -0.6 — keep faces clear of it.
const VIL_DIRT = "#e3c08a";
const PATH = "#cfa56a";
const THATCH = "#d9a74a";
const THATCH_DARK = "#b9822f";

const Cottage: React.FC<{ position: [number, number, number]; wall: string; door?: string; ry?: number; s?: number }> = ({ position, wall, door = "#7a4b2a", ry = 0, s = 1 }) => (
  <group position={position} rotation={[0, ry, 0]} scale={s}>
    <Cyl r={1.1} h={1.5} color={wall} position={[0, 0.75, 0]} seg={20} />
    <Cyl r={1.45} rTop={0.06} h={1.3} color={THATCH} position={[0, 2.12, 0]} seg={20} />
    <Cyl r={1.47} rTop={1.3} h={0.14} color={THATCH_DARK} position={[0, 1.52, 0]} seg={20} ink={0.012} />
    <Block size={[0.5, 0.95, 0.06]} color={door} position={[0, 0.48, 1.08]} />
    <Block size={[0.36, 0.32, 0.06]} color="#bfe8ff" position={[-0.6, 0.95, 0.92]} rotation={[0, -0.55, 0]} />
    <Block size={[0.36, 0.32, 0.06]} color="#bfe8ff" position={[0.6, 0.95, 0.92]} rotation={[0, 0.55, 0]} />
  </group>
);

const VillageTree: React.FC<{ position: [number, number, number]; s?: number; leaf?: string }> = ({ position, s = 1, leaf = "#4cbf7a" }) => (
  <group position={position} scale={s}>
    <Cyl r={0.14} rTop={0.1} h={1.4} color="#8a5a34" position={[0, 0.7, 0]} />
    <Ball r={0.75} color={leaf} position={[0, 1.8, 0]} />
    <Ball r={0.55} color={leaf} position={[0.5, 1.5, 0.15]} />
    <Ball r={0.5} color={leaf} position={[-0.48, 1.55, 0.1]} />
  </group>
);

const Well: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <Cyl r={0.55} h={0.6} color="#a9a3a0" position={[0, 0.3, 0]} seg={16} />
    <Cyl r={0.45} h={0.02} color="#3d6f9e" position={[0, 0.6, 0]} seg={16} ink={0} />
    {/* stones */}
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return <Block key={i} size={[0.22, 0.12, 0.08]} color="#8d8682" position={[Math.cos(a) * 0.56, 0.18 + (i % 2) * 0.22, Math.sin(a) * 0.56]} rotation={[0, -a + Math.PI / 2, 0]} ink={0.008} />;
    })}
    <Block size={[0.08, 1.1, 0.08]} color="#7a4b2a" position={[-0.5, 1.1, 0]} />
    <Block size={[0.08, 1.1, 0.08]} color="#7a4b2a" position={[0.5, 1.1, 0]} />
    <Block size={[1.4, 0.1, 0.9]} color={CLOTH.red} position={[0, 1.72, 0]} rotation={[0, 0, 0]} />
    <Cyl r={0.05} h={1.0} color="#7a4b2a" position={[0, 1.45, 0]} rotation={[0, 0, Math.PI / 2]} />
    <Cyl r={0.12} rTop={0.1} h={0.18} color="#8a5a34" position={[0.05, 1.05, 0]} />
  </group>
);

const VIL_FLAGS = [CLOTH.red, "#f2c14e", CLOTH.green, CLOTH.blue, CLOTH.violet, CLOTH.amber];

const VillageBunting: React.FC<{ from: [number, number, number]; to: [number, number, number]; n?: number }> = ({ from, to, n = 9 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const sag = Math.sin(t * Math.PI) * 0.35;
      const p: [number, number, number] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag, from[2] + (to[2] - from[2]) * t];
      return <Cyl key={i} r={0.13} rTop={0.01} h={0.26} seg={3} color={VIL_FLAGS[i % VIL_FLAGS.length]} position={[p[0], p[1] - 0.13, p[2]]} rotation={[Math.PI, 0, 0]} ink={0.006} />;
    })}
  </group>
);

export const Village: React.FC = () => (
  <group>
    <KitSkyDome top="#3a8ee6" horizon="#fff1c9" />
    <NoonLights strength={3} />
    <Sun position={[-6, 16, -40]} size={2.6} />
    <Cloud position={[6, 11, -34]} s={2.2} speed={0.003} span={40} />
    <Cloud position={[-9, 13, -38]} s={1.6} speed={0.0022} span={40} />
    <Cloud position={[-1, 15, -42]} s={1.9} speed={0.0026} span={40} />

    {/* Ground: grass far, dirt square near */}
    <Block size={[60, 0.2, 50]} color="#8fd06a" position={[0, -0.11, -10]} ink={0} />
    <Cyl r={4.6} h={0.02} color={VIL_DIRT} position={[0, 0.0, -0.6]} seg={40} ink={0} />
    {/* Lane leading off to the right */}
    <Block size={[1.6, 0.02, 14]} color={PATH} position={[3.6, 0.002, -3]} rotation={[0, -0.55, 0]} ink={0} />
    {/* pebbles */}
    {Array.from({ length: 22 }, (_, i) => (
      <Ball key={i} r={0.05} color="#bda07a" position={[(hash(i) - 0.5) * 7, 0.02, -0.6 + (hash(i * 5) - 0.5) * 5]} scale={[1, 0.5, 1]} ink={0.004} />
    ))}

    {/* Cottages around the back of the square */}
    <Cottage position={[-3.1, 0, -4.2]} wall="#f6d9a8" door={CLOTH.blue} ry={0.35} />
    <Cottage position={[0.1, 0, -5.4]} wall="#f4c7c3" door="#2f9a63" s={1.1} />
    <Cottage position={[3.3, 0, -4.4]} wall="#cfe8f7" door={CLOTH.red} ry={-0.35} />
    <Cottage position={[-6.4, 0, -6.5]} wall="#e9e0f8" ry={0.5} s={0.95} />
    <Cottage position={[6.6, 0, -7.2]} wall="#fbe7a8" ry={-0.5} />

    <VillageBunting from={[-3.1, 2.4, -3.3]} to={[0.1, 2.6, -4.4]} />
    <VillageBunting from={[0.1, 2.6, -4.4]} to={[3.3, 2.4, -3.5]} />

    <Well position={[-2.1, 0, -0.6]} />

    <VillageTree position={[2.5, 0, -1.9]} s={0.9} />
    <VillageTree position={[-4.8, 0, -2.2]} s={1.1} leaf="#3fae6a" />
    <VillageTree position={[5.2, 0, -3]} s={1.2} />
    <VillageTree position={[-1.6, 0, -8.5]} s={1.4} leaf="#3fae6a" />

    {/* Flower pots by the doors */}
    {[[-2.4, -3.1], [0.9, -4.1], [2.5, -3.3]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <Cyl r={0.16} rTop={0.2} h={0.25} color="#c9774a" position={[0, 0.12, 0]} />
        <Ball r={0.16} color={[CLOTH.red, CLOTH.violet, CLOTH.amber][i]} position={[0, 0.34, 0]} />
      </group>
    ))}

    {/* Hills on the horizon */}
    {[[-16, -34, 9], [0, -38, 12], [15, -33, 8]].map(([x, z, r], i) => (
      <Ball key={i} r={r} color={i % 2 ? "#6fbf5a" : "#7cc864"} position={[x, -r * 0.55, z]} ink={0.04} />
    ))}

    {/* Background life, all slow */}
    <Chicken position={[1.6, 0, -3.2]} facing={-0.5} />
    <Chicken position={[1.15, 0, -3.5]} facing={0.9} phase={41} color="#c8743a" />
    <Chicken position={[-4.0, 0, -3.3]} facing={0.3} phase={23} />
    <Villager from={[-1.8, -3.7]} to={[1.9, -3.9]} speed={0.003} cloth={CLOTH.amber} skin={SKIN.brown} load />
    <Villager from={[4.4, -6.5]} to={[3.0, -3.8]} speed={0.0035} phase={0.6} cloth={CLOTH.teal} skin={SKIN.tan} />
    <Birds position={[0, 7, -12]} n={3} s={1.4} />
    <Butterflies center={[0.9, 0.8, -3.4]} n={2} radius={0.8} />
    <Motes center={[0, 1.5, 0]} />
    <FallingLeaves from={[2.5, 2.0, -1.9]} color="#4fae5a" />

    {/* Foreground, below the caption band */}
    <Foreground grass="#6fb552" bale={-1.8} seed={9} />
  </group>
);

// ---- kit/places/Market.tsx ----
// A busy open-air bazaar: striped-awning stalls behind the characters, crates of fruit and veg on the
// counters, bolts of cloth hanging, bunting criss-crossing overhead. Characters stand around z=0,
// x within ±1.4; the stall counters are at z -2.2 (0.9 tall), so props can sit on them.
const GROUND = "#e6c896";

const Stall: React.FC<{ position: [number, number, number]; a: string; b: string; goods: "fruit" | "veg" | "cloth"; ry?: number }> = ({ position, a, b, goods, ry = 0 }) => (
  <group position={position} rotation={[0, ry, 0]}>
    {/* posts */}
    {[-1.1, 1.1].map((x) => (
      <Block key={x} size={[0.1, 2.3, 0.1]} color="#7a4b2a" position={[x, 1.15, 0.55]} />
    ))}
    {[-1.1, 1.1].map((x) => (
      <Block key={`b${x}`} size={[0.1, 2.5, 0.1]} color="#7a4b2a" position={[x, 1.25, -0.55]} />
    ))}
    {/* striped awning */}
    {Array.from({ length: 6 }, (_, i) => (
      <Block key={i} size={[0.4, 0.06, 1.5]} color={i % 2 ? a : b} position={[-1.0 + i * 0.4, 2.42, 0]} rotation={[0.22, 0, 0]} ink={0.008} />
    ))}
    {/* scalloped edge */}
    {Array.from({ length: 6 }, (_, i) => (
      <Ball key={`s${i}`} r={0.13} color={i % 2 ? a : b} position={[-1.0 + i * 0.4, 2.22, 0.76]} scale={[1, 0.8, 0.4]} ink={0.006} />
    ))}
    {/* counter */}
    <Block size={[2.3, 0.9, 0.9]} color="#a8703f" position={[0, 0.45, 0]} />
    <Block size={[2.4, 0.08, 1.0]} color="#8a5a34" position={[0, 0.92, 0]} />
    {goods !== "cloth" &&
      [-0.7, 0, 0.7].map((x, j) => (
        <group key={j} position={[x, 0.96, 0.05]}>
          <Block size={[0.6, 0.2, 0.55]} color="#d9a868" position={[0, 0.1, 0]} ink={0.01} />
          {Array.from({ length: 7 }, (_, k) => {
            const fruit = goods === "fruit" ? [CLOTH.red, "#f28c28", "#f2c14e"][j] : ["#4cbf7a", CLOTH.red, "#f28c28"][j];
            return <Ball key={k} r={0.09} color={fruit} position={[-0.2 + (k % 4) * 0.13 + (k > 3 ? 0.06 : 0), 0.26 + (k > 3 ? 0.08 : 0), (hash(k + j * 9) - 0.5) * 0.3]} ink={0.008} />;
          })}
        </group>
      ))}
    {goods === "cloth" &&
      [CLOTH.violet, CLOTH.teal, CLOTH.red, "#f2c14e", CLOTH.green].map((c, j) => (
        <Block key={j} size={[0.36, 1.25, 0.03]} color={c} position={[-0.85 + j * 0.42, 1.55, -0.5]} ink={0.008} />
      ))}
    {goods === "cloth" &&
      [CLOTH.blue, CLOTH.amber, CLOTH.violet].map((c, j) => (
        <Block key={`f${j}`} size={[0.55, 0.14, 0.45]} color={c} position={[-0.6 + j * 0.6, 1.03, 0.05]} ink={0.008} />
      ))}
  </group>
);

const MKT_FLAGS = [CLOTH.red, "#f2c14e", CLOTH.green, CLOTH.blue, CLOTH.violet, CLOTH.amber];
const MarketBunting: React.FC<{ from: [number, number, number]; to: [number, number, number]; n?: number }> = ({ from, to, n = 11 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const sag = Math.sin(t * Math.PI) * 0.4;
      return (
        <Cyl key={i} r={0.13} rTop={0.01} h={0.26} seg={3} color={MKT_FLAGS[i % MKT_FLAGS.length]} ink={0.006} rotation={[Math.PI, 0, 0]}
          position={[from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag - 0.13, from[2] + (to[2] - from[2]) * t]} />
      );
    })}
  </group>
);

export const Market: React.FC = () => (
  <group>
    <KitSkyDome top="#3f9be8" horizon="#ffe3b8" />
    <NoonLights strength={3} />
    <Sun position={[5, 17, -40]} size={2.6} />
    <Cloud position={[-6, 11, -34]} s={2} />

    <Block size={[60, 0.2, 50]} color={GROUND} position={[0, -0.1, -10]} ink={0} />
    {/* flagstone path through the middle */}
    {Array.from({ length: 18 }, (_, i) => (
      <Block key={i} size={[0.7, 0.02, 0.5]} color="#d2b07c" position={[((i % 3) - 1) * 0.8 + (hash(i) - 0.5) * 0.15, 0.005, 1.5 - Math.floor(i / 3) * 0.65]} rotation={[0, (hash(i * 3) - 0.5) * 0.3, 0]} ink={0.004} />
    ))}

    <Stall position={[-2.6, 0, -2.4]} a={CLOTH.red} b="#fbf7ee" goods="fruit" ry={0.3} />
    <Stall position={[0, 0, -2.9]} a={CLOTH.blue} b="#fbf7ee" goods="cloth" />
    <Stall position={[2.6, 0, -2.4]} a={CLOTH.green} b="#f2c14e" goods="veg" ry={-0.3} />
    <Stall position={[-5.4, 0, -4.2]} a={CLOTH.violet} b="#fbf7ee" goods="veg" ry={0.5} />
    <Stall position={[5.4, 0, -4.2]} a={CLOTH.amber} b="#fbf7ee" goods="fruit" ry={-0.5} />

    <MarketBunting from={[-3.7, 2.9, -1.6]} to={[3.7, 2.9, -1.6]} />
    <MarketBunting from={[-3.2, 3.3, -3.6]} to={[3.2, 3.3, -3.6]} n={9} />

    {/* Crates and sacks on the ground */}
    {[[-3.6, -0.6], [3.5, -0.4], [-1.7, -1.3]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <Block size={[0.6, 0.4, 0.5]} color="#c99a5a" position={[0, 0.2, 0]} />
        {Array.from({ length: 5 }, (_, k) => (
          <Ball key={k} r={0.09} color={[CLOTH.red, "#4cbf7a", "#f28c28"][i]} position={[-0.18 + k * 0.09, 0.45, (hash(k + i) - 0.5) * 0.2]} ink={0.006} />
        ))}
      </group>
    ))}
    <Ball r={0.3} color="#e8d5ad" position={[2.2, 0.3, -1.1]} scale={[1, 1.2, 1]} />
    <Ball r={0.26} color="#dcc597" position={[2.6, 0.26, -0.9]} scale={[1, 1.2, 1]} />

    {/* Buildings behind */}
    {[[-7, -9, "#f4c7c3"], [-2.4, -10, "#f6d9a8"], [2.6, -10, "#cfe8f7"], [7.2, -9, "#e9e0f8"]].map(([x, z, c], i) => (
      <group key={i} position={[x as number, 0, z as number]}>
        <Block size={[4, 3.4, 2]} color={c as string} position={[0, 1.7, 0]} />
        <Block size={[4.3, 0.25, 2.3]} color={CLOTH.red} position={[0, 3.45, 0]} />
        <Block size={[0.7, 0.6, 0.05]} color="#bfe8ff" position={[-0.9, 2.3, 1.01]} />
        <Block size={[0.7, 0.6, 0.05]} color="#bfe8ff" position={[0.9, 2.3, 1.01]} />
      </group>
    ))}
  </group>
);

// ---- kit/places/PowerPlant.tsx ----
// A thermal power plant at noon. Characters stand on the concrete yard around z=0 (z -1..3).
// Laid out in depth for 9:16. Behind them: the turbine hall (x -3.1..1.1, z -6), a striped chimney
// rising behind it (x 0.9, z -9), cooling towers steaming at left-back (x -2.8, z -12) and right-back
// (x 3.2, z -15), and a pylon line marching from x 2.9 z -3.5 away into the distance, wires pulsing.
// For the whole plant use angle("wide", [0.6, 3.2, -9], 2.5).
const YARD = "#cfc8b9";
const HALL = "#5d7fa3";
const HALL_DARK = "#4a6687";
const ROOF = "#3e4a5c";

const PYLONS: [number, number, number][] = [
  [2.9, 0, -3.5],
  [5.5, 0, -10],
  [8.3, 0, -17],
];

const FACE = -0.38;

export const PowerPlant: React.FC = () => {
  const tips = PYLONS.map((p) => pylonTips(p, 1, FACE));
  return (
    <group>
      <KitSkyDome />
      <NoonLights />
      <Sun />
      <Cloud position={[-6, 10, -32]} s={3} />
      <Cloud position={[8, 12, -36]} s={3.6} />

      {/* Yard */}
      <Block size={[40, 0.2, 40]} color={YARD} position={[0, -0.1, -8]} ink={0} />
      {[-1.2, 2.2].map((z) => (
        <Block key={z} size={[40, 0.012, 0.08]} color="#f2c14e" position={[0, 0.005, z]} ink={0} />
      ))}
      <Block size={[60, 0.2, 30]} color="#a9c27a" position={[0, -0.12, -36]} ink={0} />

      {/* Turbine hall */}
      <group position={[-1.0, 0, -6]}>
        <Block size={[4.2, 3.0, 2.6]} color={HALL} position={[0, 1.5, 0]} ink={0.02} />
        <Block size={[4.4, 0.25, 2.8]} color={ROOF} position={[0, 3.12, 0]} ink={0.015} />
        <Block size={[2.0, 1.2, 2.0]} color={HALL_DARK} position={[-0.9, 3.85, -0.2]} ink={0.015} />
        {[-1.5, -0.5, 0.5, 1.5].map((x) => (
          <Block key={x} size={[0.6, 0.9, 0.02]} color="#bfe3ff" position={[x, 2.0, 1.31]} ink={0.008} />
        ))}
        <Block size={[1.0, 1.3, 0.02]} color="#2f3445" position={[1.2, 0.65, 1.31]} ink={0.008} />
        <Block size={[3.0, 0.3, 0.03]} color="#f6d84a" position={[-0.4, 2.75, 1.32]} ink={0.006} />
        {/* Big pipes along the side */}
        <Cyl r={0.18} h={4.4} color="#c9d2da" position={[0, 0.5, 1.5]} rotation={[0, 0, Math.PI / 2]} ink={0.012} />
        <Cyl r={0.12} h={4.4} color="#d8823a" position={[0, 0.95, 1.45]} rotation={[0, 0, Math.PI / 2]} ink={0.012} />
      </group>

      <Chimney position={[0.9, 0, -9]} height={7.5} />
      <CoolingTower position={[-2.8, 0, -12]} scale={1.7} />
      <CoolingTower position={[3.2, 0, -15]} scale={1.8} />

      {/* Pylon line leaving the plant */}
      {PYLONS.map((p, i) => (
        <Pylon key={i} position={p} rotation={[0, FACE, 0]} />
      ))}
      {tips.slice(0, -1).flatMap((t, i) => t.map((a, k) => <Wire key={`${i}${k}`} from={a} to={tips[i + 1][k]} sag={0.4} speed={0.02} />))}

      {/* Fence along the far side */}
      {Array.from({ length: 20 }, (_, i) => (
        <Cyl key={i} r={0.03} h={1.2} color="#7f8a96" position={[-18 + i * 2, 0.6, -18]} ink={0} />
      ))}
    </group>
  );
};

// ---- kit/Place ----
export const PLACES = {
  livingRoom: LivingRoom,
  street: Street,
  lab: Lab,
  space: Space,
  deepSea: DeepSea,
  diner: Diner,
  office: Office,
  museum: Museum,
  farm: Farm,
  reservoir: Reservoir,
  beach: Beach,
  desert: Desert,
  village: Village,
  market: Market,
  powerPlant: PowerPlant,
} satisfies Record<string, React.FC>;

export type PlaceName = keyof typeof PLACES;

export const Place: React.FC<{ name: PlaceName; lit?: boolean }> = ({ name, lit = false }) => {
  const Set = PLACES[name];
  return (
    <PlaceLightingContext.Provider value={lit}>
      <Set />
    </PlaceLightingContext.Provider>
  );
};
