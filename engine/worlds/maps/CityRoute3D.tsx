// Isometric 3D city route map using Three.js + Remotion ThreeCanvas.
// Features procedural glowing window facade textures, rooftop caps, streetlights, riverbanks, bridges, dual-layer route ribbon, and smooth orbital camera.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { mulberry } from "../../core/random.ts";

export type CityRouteTheme = "white" | "night" | "editorial";

export interface CityRoute3DProps {
  theme?: CityRouteTheme;
  accent?: string;
  destination?: string;
  distanceKm?: number;
  minutes?: number;
  unit?: string;
  seed?: number;
  durationSec?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

const THEMES: Record<
  CityRouteTheme,
  {
    bg: number;
    cssBg: string;
    ground: number;
    road: number;
    river: number;
    bank: number;
    bridge: number;
    park: number;
    sky: number;
    gnd: number;
    sun: number;
    buildingPalette: number[];
    cardBg: string;
    cardFg: string;
    subFg: string;
    litWindows: boolean;
  }
> = {
  white: {
    bg: 0xe6edf2,
    cssBg: "#e6edf2",
    ground: 0xf4f6f7,
    road: 0xdce2e8,
    river: 0x56a8ea,
    bank: 0xd5dce2,
    bridge: 0xc2ccd6,
    park: 0x8fd07a,
    sky: 0xffffff,
    gnd: 0xbac6d2,
    sun: 0xfff8ea,
    buildingPalette: [0xf7f8fa, 0xe8eff5, 0xf2ede6, 0xdce6f0],
    cardBg: "rgba(255,255,255,0.95)",
    cardFg: "#14181f",
    subFg: "#5d6673",
    litWindows: false,
  },
  night: {
    bg: 0x111d33,
    cssBg: "#111d33",
    ground: 0x182640,
    road: 0x223656,
    river: 0x136da8,
    bank: 0x2c4266,
    bridge: 0x45608a,
    park: 0x1f5c4a,
    sky: 0x9ac4ff,
    gnd: 0x1b2b48,
    sun: 0xc8e0ff,
    buildingPalette: [0x3d557e, 0x4c6896, 0x33476b, 0x5a7aa8, 0x3b5982],
    cardBg: "rgba(16,28,48,0.92)",
    cardFg: "#f6f9fe",
    subFg: "#aec6e6",
    litWindows: true,
  },
  editorial: {
    bg: 0xf2e3cc,
    cssBg: "#f2e3cc",
    ground: 0xf6ecdc,
    road: 0xe3d2b8,
    river: 0x599ab8,
    bank: 0xd8c6aa,
    bridge: 0xc8b598,
    park: 0xaac482,
    sky: 0xfff2dc,
    gnd: 0xc2ad90,
    sun: 0xffe0ac,
    buildingPalette: [0xf8efe2, 0xebdfd0, 0xf3e4d0, 0xe0d2bc],
    cardBg: "rgba(255,252,244,0.95)",
    cardFg: "#28221d",
    subFg: "#6b6157",
    litWindows: false,
  },
};

const WAYPOINTS: [number, number][] = [[-8, 10], [-8, -4], [0, -4], [0, -24], [8, -24], [8, -36]];
const riverZ = (x: number) => -16 + 2.1 * Math.sin(x * 0.16 + 0.6);

/** Deterministic procedural skyscraper window facade (diffuse + emissive). */
function createFacadeTextures(night: boolean, seed: number): { map: THREE.CanvasTexture; emissive?: THREE.CanvasTexture } {
  const rnd = mulberry(seed + 311);
  const W = 128;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  const ec = document.createElement("canvas");
  ec.width = W;
  ec.height = H;
  const ectx = ec.getContext("2d")!;

  ctx.fillStyle = night ? "#c7d4e8" : "#f4f6f9";
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = "#000000";
  ectx.fillRect(0, 0, W, H);

  const cols = 6;
  const rows = 14;
  const padX = 5;
  const padY = 5;
  const cw = W / cols;
  const ch = H / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + padX;
      const wy = r * ch + padY;
      const ww = cw - padX * 2;
      const wh = ch - padY * 2;
      const isLit = night ? rnd() < 0.44 : rnd() < 0.2;
      if (night) {
        if (isLit) {
          const warm = rnd() < 0.68;
          const colStr = warm ? "#ffda85" : "#80dfff";
          ctx.fillStyle = colStr;
          ctx.fillRect(wx, wy, ww, wh);
          ectx.fillStyle = colStr;
          ectx.fillRect(wx, wy, ww, wh);
        } else {
          ctx.fillStyle = "#2b3d5c";
          ctx.fillRect(wx, wy, ww, wh);
        }
      } else {
        ctx.fillStyle = isLit ? "#9dc0dc" : "#b8cedf";
        ctx.fillRect(wx, wy, ww, wh);
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  if (!night) return { map };

  const emissive = new THREE.CanvasTexture(ec);
  emissive.wrapS = THREE.RepeatWrapping;
  emissive.wrapT = THREE.RepeatWrapping;
  emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
}

function roundedRoute(pts: [number, number][], r = 1.6): THREE.Vector2[] {
  const out: THREE.Vector2[] = [new THREE.Vector2(pts[0][0], pts[0][1])];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = new THREE.Vector2(pts[i - 1][0], pts[i - 1][1]);
    const W = new THREE.Vector2(pts[i][0], pts[i][1]);
    const B = new THREE.Vector2(pts[i + 1][0], pts[i + 1][1]);
    const c1 = W.clone().add(A.clone().sub(W).normalize().multiplyScalar(r));
    const c2 = W.clone().add(B.clone().sub(W).normalize().multiplyScalar(r));
    out.push(c1);
    for (let k = 1; k < 10; k++) {
      const t = k / 10;
      out.push(c1.clone().lerp(W, t).lerp(W.clone().lerp(c2, t), t));
    }
    out.push(c2);
  }
  out.push(new THREE.Vector2(pts[pts.length - 1][0], pts[pts.length - 1][1]));
  return out;
}

const CityCameraRig: React.FC<{ pos: [number, number, number]; look: [number, number, number] }> = ({ pos, look }) => {
  const { camera } = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  camera.updateMatrixWorld();
  return null;
};

const CityScene: React.FC<{ theme: CityRouteTheme; accent: string; seed: number; u: number; t: number }> = ({
  theme,
  accent,
  seed,
  u,
  t,
}) => {
  const th = THEMES[theme];
  const { bGeo, bMat, capGeo, capMat, tGeo, tMat, routePts, blocks, tallCaps, trees, lamps } = useMemo(() => {
    const rnd = mulberry(seed);
    const blks: { x: number; z: number; w: number; d: number; h: number; col: number }[] = [];
    const caps: { x: number; z: number; w: number; d: number; y: number }[] = [];
    const trs: { x: number; z: number; r: number }[] = [];
    const lmps: { x: number; z: number }[] = [];
    const CELL = 4;
    const BLK = 3;
    const routePts = roundedRoute(WAYPOINTS);
    const nearRoute = (x: number, z: number) =>
      routePts.some((p) => (p.x - x) ** 2 + (p.y - z) ** 2 < 2.35 * 2.35);

    for (let i = -8; i < 8; i++) {
      for (let j = -12; j < 4; j++) {
        const cx = i * CELL + 2;
        const cz = j * CELL + 2;
        if (Math.abs(cz - riverZ(cx)) < 3.7) continue;
        if (rnd() < 0.16) {
          const nT = 3 + Math.floor(rnd() * 3);
          for (let k = 0; k < nT; k++) {
            const tx = cx + (rnd() - 0.5) * 2.2;
            const tz = cz + (rnd() - 0.5) * 2.2;
            if (!nearRoute(tx, tz)) trs.push({ x: tx, z: tz, r: 0.34 + rnd() * 0.22 });
          }
          continue;
        }
        const s = BLK - 0.36;
        const q = s / 2 - 0.1;
        for (const [dx, dz] of [
          [-s / 4 - 0.05, -s / 4 - 0.05],
          [s / 4 + 0.05, -s / 4 - 0.05],
          [-s / 4 - 0.05, s / 4 + 0.05],
          [s / 4 + 0.05, s / 4 + 0.05],
        ]) {
          const bx = cx + dx;
          const bz = cz + dz;
          if (nearRoute(bx, bz)) continue;
          const tall = rnd() < 0.14;
          const h = tall ? 2.5 + rnd() * 2.4 : 0.55 + rnd() * 1.25;
          const col = th.buildingPalette[Math.floor(rnd() * th.buildingPalette.length)];
          blks.push({ x: bx, z: bz, w: q, d: q, h, col });
          if (tall) caps.push({ x: bx, z: bz, w: q * 0.62, d: q * 0.62, y: h });
        }
      }
    }
    // Avenue streetlights
    for (const ax of [-8, 0, 8]) {
      for (let z = -34; z <= 8; z += 4) {
        if (Math.abs(z - riverZ(ax)) < 2.2) continue;
        lmps.push({ x: ax + 0.72, z });
      }
    }

    const bg = new THREE.BoxGeometry(1, 1, 1);
    bg.translate(0, 0.5, 0);
    const cg = new THREE.BoxGeometry(1, 0.35, 1);
    cg.translate(0, 0.175, 0);
    const tex = createFacadeTextures(th.litWindows, seed);

    return {
      bGeo: bg,
      bMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.map,
        emissive: th.litWindows ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
        emissiveMap: tex.emissive,
        emissiveIntensity: th.litWindows ? 1.15 : 0,
        roughness: th.litWindows ? 0.55 : 0.82,
        metalness: 0.12,
      }),
      capGeo: cg,
      capMat: new THREE.MeshStandardMaterial({ color: th.bridge, roughness: 0.65, metalness: 0.15 }),
      tGeo: new THREE.IcosahedronGeometry(1, 1),
      tMat: new THREE.MeshStandardMaterial({ color: th.park, roughness: 0.88 }),
      routePts,
      blocks: blks,
      tallCaps: caps,
      trees: trs,
      lamps: lmps,
    };
  }, [seed, th]);

  const bRef = React.useRef<THREE.InstancedMesh>(null);
  const cRef = React.useRef<THREE.InstancedMesh>(null);
  const tRef = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    if (bRef.current) {
      blocks.forEach((b, i) => {
        m.makeScale(b.w, b.h, b.d);
        m.setPosition(b.x, 0, b.z);
        bRef.current!.setMatrixAt(i, m);
        col.setHex(b.col);
        bRef.current!.setColorAt(i, col);
      });
      bRef.current.instanceMatrix.needsUpdate = true;
      if (bRef.current.instanceColor) bRef.current.instanceColor.needsUpdate = true;
    }
    if (cRef.current) {
      tallCaps.forEach((cp, i) => {
        m.makeScale(cp.w, 1, cp.d);
        m.setPosition(cp.x, cp.y, cp.z);
        cRef.current!.setMatrixAt(i, m);
      });
      cRef.current.instanceMatrix.needsUpdate = true;
    }
    if (tRef.current) {
      trees.forEach((tr, i) => {
        m.makeScale(tr.r, tr.r * 0.92, tr.r);
        m.setPosition(tr.x, tr.r * 0.82, tr.z);
        tRef.current!.setMatrixAt(i, m);
      });
      tRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [blocks, tallCaps, trees]);

  const headIdx = Math.min(routePts.length - 1, Math.max(0, Math.floor(u * (routePts.length - 1))));
  const head = routePts[headIdx];
  const end = routePts[routePts.length - 1];
  const pulse = (t * 1.4) % 1;

  const { ribbonGeo, glowRibbonGeo } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(routePts.slice(0, Math.max(2, headIdx + 1)).map((p) => new THREE.Vector3(p.x, 0.24, p.y)));
    return {
      ribbonGeo: new THREE.TubeGeometry(curve, Math.max(12, headIdx * 2), 0.26, 10, false),
      glowRibbonGeo: new THREE.TubeGeometry(curve, Math.max(12, headIdx * 2), 0.56, 10, false),
    };
  }, [routePts, headIdx]);

  const { riverGeo, bankGeo } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let x = -44; x <= 44; x += 2) pts.push(new THREE.Vector3(x, 0.04, riverZ(x)));
    const curve = new THREE.CatmullRomCurve3(pts);
    return {
      riverGeo: new THREE.TubeGeometry(curve, 68, 1.9, 8, false),
      bankGeo: new THREE.TubeGeometry(curve, 68, 2.38, 8, false),
    };
  }, []);

  return (
    <>
      <color attach="background" args={[th.bg]} />
      <fog attach="fog" args={[th.bg, 56, 118]} />
      <hemisphereLight args={[th.sky, th.gnd, 1.7]} />
      <directionalLight position={[18, 26, 16]} intensity={1.85} color={th.sun} castShadow />
      <directionalLight position={[-14, 16, -12]} intensity={0.65} color={theme === "night" ? 0x76b4ff : 0xc8dff8} />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color={th.ground} roughness={0.95} />
      </mesh>
      {/* Avenue road grid */}
      {[-16, -8, 0, 8, 16].map((x) => (
        <mesh key={`rdx-${x}`} position={[x, 0.015, -16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.2, 76]} />
          <meshStandardMaterial color={th.road} roughness={0.9} />
        </mesh>
      ))}
      {[-24, -4].map((z) => (
        <mesh key={`rdz-${z}`} position={[0, 0.016, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[68, 1.2]} />
          <meshStandardMaterial color={th.road} roughness={0.9} />
        </mesh>
      ))}

      {/* Riverbank promenade + water */}
      <mesh geometry={bankGeo} scale={[1, 0.05, 1]}>
        <meshStandardMaterial color={th.bank} roughness={0.85} />
      </mesh>
      <mesh geometry={riverGeo} scale={[1, 0.07, 1]}>
        <meshStandardMaterial color={th.river} roughness={0.22} metalness={0.38} />
      </mesh>

      {/* River bridges with glowing deck rails */}
      {[-8, 0, 8].map((bx) => (
        <group key={`br-${bx}`} position={[bx, 0.14, riverZ(bx)]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.75, 0.22, 5.4]} />
            <meshStandardMaterial color={th.bridge} roughness={0.72} />
          </mesh>
          {[-0.82, 0.82].map((rx) => (
            <mesh key={rx} position={[rx, 0.16, 0]}>
              <boxGeometry args={[0.1, 0.12, 5.4]} />
              <meshBasicMaterial color={theme === "night" ? "#90d5ff" : "#ffffff"} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Avenue streetlights */}
      {theme === "night" &&
        lamps.map((lp, i) => (
          <mesh key={`lm-${i}`} position={[lp.x, 0.12, lp.z]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshBasicMaterial color="#ffe29a" />
          </mesh>
        ))}

      <instancedMesh ref={bRef} args={[bGeo, bMat, blocks.length]} castShadow receiveShadow />
      {tallCaps.length > 0 && <instancedMesh ref={cRef} args={[capGeo, capMat, tallCaps.length]} castShadow />}
      <instancedMesh ref={tRef} args={[tGeo, tMat, trees.length]} castShadow />

      {/* Dual-layer glowing active route ribbon */}
      <mesh geometry={glowRibbonGeo}>
        <meshBasicMaterial color={accent} transparent opacity={0.34} />
      </mesh>
      <mesh geometry={ribbonGeo}>
        <meshBasicMaterial color="#e8faff" />
      </mesh>

      {/* Moving beacon beads along route */}
      {Array.from({ length: 5 }, (_, i) => {
        const frac = ((t * 0.42 + i / 5) % 1) * headIdx;
        const p = routePts[Math.min(headIdx, Math.floor(frac))];
        return (
          <mesh key={`bd-${i}`} position={[p.x, 0.56, p.y]}>
            <sphereGeometry args={[0.2, 12, 12]} />
            <meshBasicMaterial color={accent} />
          </mesh>
        );
      })}

      {/* Pulsing moving head marker */}
      <mesh position={[head.x, 0.28, head.y]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55 + pulse * 0.95, 0.78 + pulse * 1.0, 28]} />
        <meshBasicMaterial color={accent} transparent opacity={(1 - pulse) * 0.78} />
      </mesh>
      <mesh position={[head.x, 0.31, head.y]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.76, 24]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[head.x, 0.34, head.y]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.48, 24]} />
        <meshBasicMaterial color={accent} />
      </mesh>

      {/* Destination pin + soft ground halo */}
      <group position={[end.x, 0, end.y]}>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.0, 1.85, 32]} />
          <meshBasicMaterial color="#ff5a4f" transparent opacity={0.38} />
        </mesh>
        <mesh position={[0, 1.25, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.66, 1.9, 24]} />
          <meshStandardMaterial color="#f0483e" roughness={0.38} emissive="#7a1210" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 2.48, 0]}>
          <sphereGeometry args={[0.92, 24, 18]} />
          <meshStandardMaterial color="#f0483e" roughness={0.38} emissive="#7a1210" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 2.52, 0.65]}>
          <sphereGeometry args={[0.31, 16, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    </>
  );
};

export const CityRoute3D: React.FC<CityRoute3DProps> = ({
  theme = "white",
  accent = "#38bdf8",
  destination = "Central Hub",
  distanceKm = 4.2,
  minutes = 11,
  unit = "km",
  seed = 7,
  durationSec = 4.0,
  width = 1080,
  height = 960,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const u = Math.max(0, Math.min(1, t / Math.max(0.1, durationSec * 0.85)));
  const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const th = THEMES[theme];
  const camX = -12 + ease * 15;
  const camY = 20.5 - ease * 3.0;
  const camZ = 24.5 - ease * 15.0;

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: th.cssBg, ...style }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{ position: [camX, camY, camZ], fov: 36, near: 0.5, far: 250 }}
      >
        <CityCameraRig pos={[camX, camY, camZ]} look={[ease * 3.5, 0.8, -14 - ease * 9]} />
        <CityScene theme={theme} accent={accent} seed={seed} u={ease} t={t} />
      </ThreeCanvas>

      {/* ETA pill with live route progress bar */}
      <div
        style={{
          position: "absolute",
          left: Math.round(Math.min(40, width * 0.045)),
          top: Math.round(Math.min(36, height * 0.04)),
          background: th.cardBg,
          borderRadius: 22,
          padding: "16px 24px 18px",
          minWidth: 280,
          boxShadow: "0 14px 36px rgba(8,14,28,0.34)",
          border: theme === "night" ? "1px solid rgba(160,196,245,0.28)" : "1px solid rgba(20,30,45,0.1)",
          fontFamily: "Poppins, sans-serif",
          transformOrigin: "top left",
          transform: `scale(${Math.min(1, width / 760)})`,
          opacity: interpolate(t, [0, 0.25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: accent, display: "grid", placeItems: "center", color: "#fff", fontSize: 22, fontWeight: 800, boxShadow: `0 0 18px ${accent}66` }}>
            ▲
          </div>
          <div>
            <div style={{ fontSize: 27, fontWeight: 800, color: th.cardFg, lineHeight: 1.05 }}>{destination}</div>
            <div style={{ fontSize: 19, fontWeight: 600, color: th.subFg, marginTop: 4 }}>
              {minutes} min · {distanceKm.toFixed(1).replace(/\.0$/, "")} {unit}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 12, height: 6, borderRadius: 99, background: theme === "night" ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.round(ease * 100)}%`, borderRadius: 99, background: `linear-gradient(90deg, ${accent}, #ffffff)` }} />
        </div>
      </div>
    </div>
  );
};
