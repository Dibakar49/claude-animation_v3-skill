// Shared 3D building blocks (cached geometries, M, coreMat, Label, Flame, Smoke) + parametric world kit.
import React from "react";
import * as THREE from "three";
import { h1 } from "../../core/random.ts";
import type { V3 } from "../../core/types.ts";
import { toonMaterial, type TexKind } from "./materials.ts";

export { h1 };
export type { V3 };

const geoCache = new Map<string, THREE.BufferGeometry>();
const cachedGeo = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geoCache.get(key);
  if (!g) { if (geoCache.size > 300) geoCache.clear(); g = make(); geoCache.set(key, g); }
  return g;
};
export const boxG = (w: number, h: number, d: number) => cachedGeo(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
export const cylG = (rt: number, rb: number, h: number, n = 24, open = false, a0 = 0, arc = Math.PI * 2) =>
  cachedGeo(`c${rt}|${rb}|${h}|${n}|${open}|${a0}|${arc}`, () => new THREE.CylinderGeometry(rt, rb, h, n, 1, open, a0, arc));
export const sphG = (r: number, n = 24) => cachedGeo(`s${r}|${n}`, () => new THREE.SphereGeometry(r, n, Math.max(8, Math.round(n * 0.6))));
export const coneG = (r: number, h: number, n = 16) => cachedGeo(`k${r}|${h}|${n}`, () => new THREE.ConeGeometry(r, h, n));
export const torG = (r: number, t: number, arc = Math.PI * 2) => cachedGeo(`t${r}|${t}|${arc}`, () => new THREE.TorusGeometry(r, t, 10, 28, arc));

type MP = { p?: V3; r?: V3; s?: V3 | number; c: string; tex?: TexKind; ts?: number; e?: string; ei?: number; cast?: boolean; recv?: boolean; op?: number; side?: THREE.Side };
export const M: React.FC<MP & { g: THREE.BufferGeometry }> = ({ g, p, r, s, cast = true, recv = true, ...o }) => (
  <mesh geometry={g} material={toonMaterial({ color: o.c, tex: o.tex, texScale: o.ts, emissive: o.e, emissiveIntensity: o.ei, transparent: o.op !== undefined && o.op < 1, opacity: o.op, side: o.side })} position={p} rotation={r} scale={s} castShadow={cast} receiveShadow={recv} />
);

const coreCache = new Map<string, THREE.MeshBasicMaterial>();
export const coreMat = (col: string, k: number, op = 1) => {
  const key = `${col}|${k.toFixed(2)}|${op.toFixed(2)}`;
  let m = coreCache.get(key);
  if (!m) {
    if (coreCache.size > 200) coreCache.clear();
    m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), toneMapped: false, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
    coreCache.set(key, m);
  }
  return m;
};

const texCache = new Map<string, THREE.CanvasTexture>();
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  let t = texCache.get(key);
  if (!t) {
    if (texCache.size > 120) texCache.clear();
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d")!, w, h);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    texCache.set(key, t);
  }
  return t;
};

const labelMats = new Map<string, THREE.Material>();
export const Label: React.FC<{ text: string; p: V3; r?: V3; w: number; h: number; fg?: string; bg?: string; font?: number; stamp?: boolean }> = ({
  text, p, r, w, h, fg = "#1a1416", bg = "#f4ead6", font = 0.62, stamp,
}) => {
  const key = `${text}|${fg}|${bg}|${w}|${h}|${font}|${stamp ? 1 : 0}`;
  let m = labelMats.get(key);
  if (!m) {
    if (labelMats.size > 80) labelMats.clear();
    const W = 1024, H = Math.max(64, Math.round((W * h) / w));
    const tex = canvasTex(`L${key}`, W, H, (g) => {
      if (bg !== "none") { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
      g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
      let fs = H * font; g.font = `800 ${fs}px Poppins`;
      while (g.measureText(text).width > W * 0.9 && fs > 10) { fs *= 0.94; g.font = `800 ${fs}px Poppins`; }
      g.fillText(text, W / 2, H / 2 + fs * 0.04);
      if (stamp) { g.strokeStyle = fg; g.lineWidth = H * 0.07; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16); }
    });
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    m = bg === "none" ? new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }) : new THREE.MeshToonMaterial({ map: tex });
    labelMats.set(key, m);
  }
  return <mesh position={p} rotation={r} material={m} receiveShadow userData={{ outline: false }}><planeGeometry args={[w, h]} /></mesh>;
};

const Drop: React.FC<{ r: number; col: string; k: number; p: V3; sc: V3 }> = ({ r, col, k, p, sc }) => (
  <group position={p} scale={sc}>
    <mesh geometry={sphG(r, 20)} material={coreMat(col, k)} />
    <mesh geometry={coneG(r * 0.98, r * 2.4, 20)} material={coreMat(col, k)} position={[0, r * 1.18, 0]} />
  </group>
);
export const Flame: React.FC<{ p: V3; s?: number; t: number; seed?: number }> = ({ p, s = 1, t, seed = 0 }) => {
  const w = (k: number) => 1 + 0.1 * Math.sin(t * (9 + k) + seed * 3.1 + k);
  return (
    <group position={p} scale={s}>
      <Drop r={0.42} col="#e8300a" k={0.8} p={[0, 0.42, 0]} sc={[w(1), w(0) * 1.05, w(2)]} />
      <Drop r={0.3} col="#ff7a10" k={0.9} p={[0.04, 0.34, 0.12]} sc={[w(4), w(3), w(4)]} />
      <Drop r={0.17} col="#ffc21a" k={1.0} p={[0, 0.24, 0.26]} sc={[1, w(5), 1]} />
      <pointLight position={[0, 0.9, 0.4]} color="#ff7a20" intensity={6 * s * w(6)} distance={6 * s} decay={2} />
    </group>
  );
};
export const Smoke: React.FC<{ p: V3; s?: number; t: number; seed?: number; n?: number; color?: string }> = ({ p, s = 1, t, seed = 0, n = 5, color = "#8a7a84" }) => (
  <group position={p} scale={s}>
    {Array.from({ length: n }, (_, i) => {
      const u = (t * 0.18 + i / n + h1(seed + i) * 0.1) % 1;
      return <M key={i} g={sphG(0.6, 16)} c={color} p={[Math.sin(i * 2.3 + seed) * 0.4 + u * 1.2, u * 6, Math.cos(i * 1.7) * 0.3]} s={0.35 + u * 1.2} cast={false} />;
    })}
  </group>
);

let propShadowTex: THREE.CanvasTexture | null = null;
let propShadowMat: THREE.MeshBasicMaterial | null = null;
export const ContactShadow: React.FC<{ p?: V3; w?: number; d?: number; opacity?: number }> = ({ p = [0, 0.005, 0], w = 1, d = 1, opacity = 0.42 }) => {
  if (!propShadowTex) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const ctx = cv.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(22,26,42,1)"); g.addColorStop(0.55, "rgba(22,26,42,0.65)"); g.addColorStop(1, "rgba(22,26,42,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    propShadowTex = new THREE.CanvasTexture(cv); propShadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  propShadowMat ??= new THREE.MeshBasicMaterial({ map: propShadowTex, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  return <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} material={propShadowMat} renderOrder={1} userData={{ outline: false }}><planeGeometry args={[1, 1]} /></mesh>;
};

export const BuildingFacade: React.FC<{
  p: V3; r?: V3; w?: number; floors?: number; d?: number;
  style?: "brick" | "plaster" | "siding" | "modern"; color?: string; trimColor?: string;
  sign?: string; awning?: string; balcony?: boolean;
}> = ({ p, r, w = 7.5, floors = 3, d = 5, style = "brick", color = "#9e4f3e", trimColor = "#e7dfd0", sign, awning, balcony = false }) => {
  const floorH = 3.1, h = floors * floorH + 0.6;
  const tex: TexKind = style === "modern" ? "plaster" : style === "siding" ? "planks" : style;
  const cols = Math.max(2, Math.floor(w / 2.2)), dx = w / (cols + 0.4);
  return (
    <group position={p} rotation={r}>
      <ContactShadow p={[0, 0.01, 0]} w={w * 1.08} d={d * 1.08} opacity={0.35} />
      <M g={boxG(w, h, d)} p={[0, h / 2, 0]} c={color} tex={tex} ts={0.4} />
      <M g={boxG(w + 0.35, 0.42, d + 0.35)} p={[0, h + 0.15, 0]} c={trimColor} tex="stone" ts={0.5} />
      <M g={boxG(w + 0.12, 0.55, d + 0.12)} p={[0, 0.275, 0]} c="#4c4a52" tex="stone" ts={0.5} />
      {Array.from({ length: floors }, (_, fl) => Array.from({ length: cols }, (_, ci) => {
        const wx = (ci - (cols - 1) / 2) * dx, wy = 1.65 + fl * floorH, lit = h1(fl * 13 + ci * 7) > 0.35;
        return (
          <group key={`${fl}-${ci}`} position={[wx, wy, d / 2 + 0.03]}>
            <M g={boxG(1.18, 1.55, 0.14)} p={[0, 0, 0]} c={trimColor} tex="wood" ts={1} />
            <mesh position={[0, 0, 0.04]} material={lit ? coreMat("#ffdca8", 0.92) : coreMat("#2b364a", 0.6)} userData={{ outline: false }}><planeGeometry args={[0.92, 1.3]} /></mesh>
            <M g={boxG(1.26, 0.1, 0.22)} p={[0, -0.78, 0.05]} c={trimColor} tex="stone" />
          </group>
        );
      }))}
      {awning ? <M g={boxG(w * 0.88, 0.16, 1.15)} p={[0, 2.75, d / 2 + 0.58]} r={[0.28, 0, 0]} c={awning} tex="fabric" /> : null}
      {balcony ? (
        <group position={[0, floorH + 0.2, d / 2 + 0.48]}>
          <M g={boxG(w * 0.65, 0.14, 0.95)} p={[0, 0, 0]} c="#353842" tex="metal" />
          <M g={boxG(w * 0.65, 0.06, 0.06)} p={[0, 0.85, 0.44]} c="#22252c" tex="metal" />
        </group>
      ) : null}
      {sign ? (
        <group position={[0, 3.25, d / 2 + 0.18]}>
          <M g={boxG(Math.min(w * 0.82, sign.length * 0.34 + 0.9), 0.72, 0.14)} p={[0, 0, 0]} c="#242730" tex="wood" />
          <Label text={sign} p={[0, 0, 0.08]} w={Math.min(w * 0.78, sign.length * 0.32 + 0.7)} h={0.56} fg="#f7f2e4" bg="none" />
        </group>
      ) : null}
    </group>
  );
};

export const RoomShell: React.FC<{ w?: number; d?: number; h?: number; wallColor?: string; floorColor?: string; trimColor?: string; wallTex?: TexKind; floorTex?: TexKind; children?: React.ReactNode }> = ({
  w = 7, d = 7, h = 3.4, wallColor = "#e4d7c2", floorColor = "#8c6142", trimColor = "#f3eee3", wallTex = "plaster", floorTex = "planks", children,
}) => (
  <group>
    <M g={boxG(w, 0.14, d)} p={[0, -0.07, 0]} c={floorColor} tex={floorTex} ts={0.45} />
    <M g={boxG(w, 0.14, d)} p={[0, h + 0.07, 0]} c={trimColor} tex="plaster" ts={0.5} />
    <M g={boxG(w, h, 0.18)} p={[0, h / 2, -d / 2 - 0.09]} c={wallColor} tex={wallTex} ts={0.5} />
    <M g={boxG(0.18, h, d)} p={[-w / 2 - 0.09, h / 2, 0]} c={wallColor} tex={wallTex} ts={0.5} />
    <M g={boxG(0.18, h, d)} p={[w / 2 + 0.09, h / 2, 0]} c={wallColor} tex={wallTex} ts={0.5} />
    <M g={boxG(w, 0.16, 0.05)} p={[0, 0.08, -d / 2 + 0.025]} c={trimColor} tex="wood" />
    <M g={boxG(0.05, 0.16, d)} p={[-w / 2 + 0.025, 0.08, 0]} c={trimColor} tex="wood" />
    <M g={boxG(0.05, 0.16, d)} p={[w / 2 - 0.025, 0.08, 0]} c={trimColor} tex="wood" />
    {children}
  </group>
);

export const RoadSegment: React.FC<{ p?: V3; r?: V3; length?: number; width?: number; crosswalk?: boolean; curb?: boolean; asphalt?: string }> = ({
  p = [0, 0, 0], r, length = 30, width = 7.6, crosswalk = false, curb = true, asphalt = "#3d4048",
}) => (
  <group position={p} rotation={r}>
    <M g={boxG(width, 0.06, length)} p={[0, -0.03, 0]} c={asphalt} tex="stone" ts={0.35} />
    {Array.from({ length: Math.floor(length / 3.2) }, (_, i) => (
      <M key={i} g={boxG(0.14, 0.015, 1.4)} p={[0, 0.008, -length / 2 + 1.6 + i * 3.2]} c="#eab84b" cast={false} />
    ))}
    {crosswalk ? (
      <group position={[0, 0.01, 0]}>
        {Array.from({ length: 6 }, (_, i) => <M key={i} g={boxG(0.65, 0.015, 2.4)} p={[(i - 2.5) * 1.15, 0, 0]} c="#eceae2" cast={false} />)}
      </group>
    ) : null}
    {curb ? (
      <>
        <M g={boxG(2.4, 0.14, length)} p={[-width / 2 - 1.2, 0.04, 0]} c="#b2ada5" tex="stone" ts={0.45} />
        <M g={boxG(2.4, 0.14, length)} p={[width / 2 + 1.2, 0.04, 0]} c="#b2ada5" tex="stone" ts={0.45} />
      </>
    ) : null}
  </group>
);

export const RailTrack: React.FC<{ p?: V3; r?: V3; length?: number; heatGlow?: number }> = ({ p = [0, 0, 0], r, length = 36, heatGlow = 0 }) => {
  const ties = Math.floor(length / 0.65);
  return (
    <group position={p} rotation={r}>
      <M g={boxG(3.2, 0.14, length)} p={[0, 0.05, 0]} c="#8b7362" tex="rock" ts={0.85} />
      {Array.from({ length: ties }, (_, i) => <M key={i} g={boxG(2.2, 0.1, 0.24)} p={[0, 0.14, -length / 2 + 0.35 + i * 0.65]} c="#4c372a" tex="wood" ts={0.7} />)}
      {([-0.72, 0.72] as const).map((rx) => (
        <M key={rx} g={boxG(0.11, 0.14, length)} p={[rx, 0.25, 0]} c={heatGlow > 0.05 ? "#e06d53" : "#787d86"} tex="metal" e={heatGlow > 0.05 ? (heatGlow > 0.35 ? "#ff9840" : "#b84aff") : undefined} ei={heatGlow * 0.85} />
      ))}
    </group>
  );
};

export const RockStrata: React.FC<{ p: V3; r?: V3; w?: number; h?: number; d?: number; color?: string }> = ({ p, r, w = 14, h = 12, d = 5, color = "#b85535" }) => (
  <group position={p} rotation={r}>
    <M g={boxG(w, h, d)} p={[0, h / 2, 0]} c={color} tex="rock" ts={0.25} />
    <M g={boxG(w * 0.94, h * 0.32, d * 1.08)} p={[0.3, h * 0.28, 0.1]} c="#c96b43" tex="rock" ts={0.3} />
    <M g={boxG(w * 0.88, h * 0.24, d * 1.12)} p={[-0.2, h * 0.72, 0.15]} c="#9c422a" tex="rock" ts={0.3} />
  </group>
);

export const TrussBridge: React.FC<{ p: V3; length?: number; width?: number; color?: string }> = ({ p, length = 18, width = 3.4, color = "#545b66" }) => {
  const bays = Math.max(3, Math.floor(length / 3)), step = length / bays;
  return (
    <group position={p}>
      <M g={boxG(width, 0.3, length)} p={[0, 0, 0]} c={color} tex="metal" />
      {([-width / 2, width / 2] as const).map((sx) => (
        <group key={sx} position={[sx, 0, 0]}>
          <M g={boxG(0.16, 0.16, length)} p={[0, 2.4, 0]} c={color} tex="metal" />
          {Array.from({ length: bays + 1 }, (_, i) => <M key={i} g={boxG(0.14, 2.4, 0.14)} p={[0, 1.2, -length / 2 + i * step]} c={color} tex="metal" />)}
        </group>
      ))}
    </group>
  );
};

export const TrafficSign: React.FC<{ p: V3; r?: V3; kind?: "stop" | "speed" | "custom"; text?: string; subText?: string; height?: number }> = ({ p, r, kind = "stop", text, subText, height = 2.6 }) => {
  const label = text ?? (kind === "stop" ? "STOP" : kind === "speed" ? "25" : "SIGN");
  return (
    <group position={p} rotation={r}>
      <ContactShadow w={0.45} d={0.45} opacity={0.3} />
      <M g={cylG(0.045, 0.05, height, 10)} p={[0, height / 2, 0]} c="#737982" tex="metal" />
      <M g={boxG(0.82, kind === "speed" ? 1.02 : 0.78, 0.06)} p={[0, height - 0.15, 0]} c={kind === "stop" ? "#c93131" : "#f4f1e6"} />
      <Label text={label} p={[0, height - 0.15, 0.04]} w={0.74} h={0.56} fg={kind === "stop" ? "#ffffff" : "#1b1a2a"} bg="none" />
      {subText ? (
        <group position={[0, height - 0.75, 0]}>
          <M g={boxG(0.76, 0.34, 0.05)} p={[0, 0, 0]} c="#f2d665" />
          <Label text={subText} p={[0, 0, 0.03]} w={0.68} h={0.26} fg="#1b1a2a" bg="none" />
        </group>
      ) : null}
    </group>
  );
};

export const TrafficLight: React.FC<{ p: V3; r?: V3; active?: "red" | "yellow" | "green"; height?: number }> = ({ p, r, active = "red", height = 4.2 }) => (
  <group position={p} rotation={r}>
    <M g={cylG(0.08, 0.1, height, 12)} p={[0, height / 2, 0]} c="#363942" tex="metal" />
    <M g={boxG(0.42, 1.05, 0.36)} p={[0, height - 0.3, 0.14]} c="#262830" tex="metal" />
    {([["red", 0.3, "#ff3b30"], ["yellow", 0, "#ffcc00"], ["green", -0.3, "#34c759"]] as const).map(([id, dy, col]) => (
      <mesh key={id} position={[0, height - 0.3 + dy, 0.33]} material={coreMat(col, active === id ? 1.4 : 0.18)} userData={{ outline: false }}><circleGeometry args={[0.11, 16]} /></mesh>
    ))}
  </group>
);

export const FlipCounter: React.FC<{ p: V3; r?: V3; title: string; value: number | string; w?: number; h?: number; bg?: string }> = ({ p, r, title, value, w = 4.2, h = 2.6, bg = "#1f7a5a" }) => (
  <group position={p} rotation={r}>
    <M g={boxG(w, h, 0.28)} p={[0, 0, 0]} c={bg} tex="wood" />
    <Label text={title} p={[0, h * 0.28, 0.16]} w={w * 0.9} h={h * 0.26} fg="#ffffff" bg="none" />
    <M g={boxG(w * 0.42, h * 0.5, 0.14)} p={[0, -h * 0.12, 0.1]} c="#1b1c22" />
    <Label text={String(value)} p={[0, -h * 0.12, 0.19]} w={w * 0.38} h={h * 0.44} fg="#ffffff" bg="none" />
  </group>
);

export const CrowdGroup: React.FC<{ p: V3; count?: number; spread?: [number, number]; t?: number; seed?: number }> = ({ p, count = 14, spread = [5, 2.5], t = 0, seed = 1 }) => {
  const palette = ["#d45b4a", "#3f7ea6", "#e3b448", "#658f58", "#8f5d96", "#444854"];
  const skins = ["#f2cfb6", "#e9b994", "#d39a72", "#b77a52"];
  return (
    <group position={p}>
      {Array.from({ length: count }, (_, i) => {
        const x = (h1(i * 5 + seed) - 0.5) * spread[0];
        const z = (h1(i * 5 + seed + 2) - 0.5) * spread[1];
        const bob = Math.abs(Math.sin(t * 2.4 + i)) * 0.04;
        return (
          <group key={i} position={[x, bob, z]}>
            <M g={cylG(0.18, 0.22, 0.62, 10)} p={[0, 0.62, 0]} c={palette[i % palette.length]} />
            <M g={sphG(0.22, 12)} p={[0, 1.15, 0]} c={skins[i % skins.length]} />
          </group>
        );
      })}
    </group>
  );
};
