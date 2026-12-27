import * as THREE from "three";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { toonGradient, useInk, useToon } from "./materials.ts";
import { easeBack, easeInOut, easeOut, FACE_LEAD, GESTURE_FRAMES } from "../../edit/timeline.tsx";

export const KIT_INK = "#1d1a24";
export const KIT_FPS = 30;
export const KIT_WIDTH = 1080;
export const KIT_HEIGHT = 1920;
export const CAPTION_BAND = { top: 0.64, bottom: 0.78 };
export const KIT_SKIN = { white: "#f4f1ea", light: "#f1cfae", tan: "#d6a47a", brown: "#9c6b47", dark: "#6b4630" };
export const KIT_CLOTH = { violet: "#7c5cff", amber: "#f4a63a", green: "#3fbf7f", red: "#e5534b", blue: "#3d8bfd", teal: "#2bb3a8", grey: "#8a8f98", cream: "#efe6d2" };
export const kitHash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const INK = KIT_INK;
const CLOTH = KIT_CLOTH;
const hash = kitHash;
export { toonGradient, useInk, useToon };

// ---- kit/shapes ----
type V3 = [number, number, number];

// Ink-outlined mesh: the shape, plus a slightly bigger back-face copy in ink.
// Uniform scale suits round shapes; flat ones use Block/Cyl, which grow the hull per axis.
export const KitInked: React.FC<{ geometry: THREE.BufferGeometry; color: string; ink?: number; position?: V3; rotation?: V3; scale?: V3 }> = ({ geometry, color, ink = 0.035, position, rotation, scale = [1, 1, 1] }) => {
  const mat = useToon(color);
  const inkMat = useInk();
  geometry.computeBoundingSphere();
  const r = geometry.boundingSphere!.radius;
  const k = 1 + ink / Math.max(r, 0.05);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geometry} material={mat} userData={ink > 0 ? undefined : { outline: false }} />
      {ink > 0 && <mesh geometry={geometry} material={inkMat} scale={[k, k, k]} />}
    </group>
  );
};

type Placed = { color: string; position?: V3; rotation?: V3; ink?: number };

// Box with an even outline on every edge. ink={0} for walls and floors.
export const Block: React.FC<Placed & { size: V3 }> = ({ size, color, position, rotation, ink = 0.025 }) => {
  const [w, h, d] = size;
  const geo = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d]);
  const mat = useToon(color);
  const inkMat = useInk();
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={mat} userData={ink > 0 ? undefined : { outline: false }} />
      {ink > 0 && <mesh geometry={geo} material={inkMat} scale={[(w + 2 * ink) / w, (h + 2 * ink) / h, (d + 2 * ink) / d]} />}
    </group>
  );
};

// Cylinder or cone (rTop differs). Lie it down with rotation.
export const Cyl: React.FC<Placed & { r: number; h: number; rTop?: number; seg?: number }> = ({ r, h, rTop = r, seg = 24, color, position, rotation, ink = 0.025 }) => {
  const geo = useMemo(() => new THREE.CylinderGeometry(rTop, r, h, seg), [rTop, r, h, seg]);
  const mat = useToon(color);
  const inkMat = useInk();
  const k = (Math.max(r, rTop) + ink) / Math.max(r, rTop);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={mat} userData={ink > 0 ? undefined : { outline: false }} />
      {ink > 0 && <mesh geometry={geo} material={inkMat} scale={[k, (h + 2 * ink) / h, k]} />}
    </group>
  );
};

export const Ball: React.FC<Placed & { r: number; scale?: V3 }> = ({ r, color, position, rotation, scale, ink = 0.025 }) => {
  const geo = useMemo(() => new THREE.SphereGeometry(r, 24, 16), [r]);
  return <KitInked geometry={geo} color={color} ink={ink} position={position} rotation={rotation} scale={scale} />;
};

// Soft dark patch under anything that stands on the floor, so nothing looks like it floats.
export const KitContactShadow: React.FC<{ r: number; position?: V3; opacity?: number }> = ({ r, position = [0, 0, 0], opacity = 0.22 }) => (
  <mesh position={[position[0], position[1] + 0.004, position[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
    <circleGeometry args={[r, 32]} />
    <meshBasicMaterial color="#000000" transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

// Same input, same output: varied sizes and colours without Math.random.

const Inked = KitInked;

// ---- kit/Face ----
// A face is drawn in 2D and wrapped onto the front of the head, like a sticker.
// Faces SWAP (never morph): see faceAt() in timeline.ts for the blink between them.

export type KitEyes = "open" | "wide" | "happy" | "half" | "closed" | "angry" | "sad" | "dizzy" | "star" | "x" | "side";
export type KitMouth = "smile" | "grin" | "o" | "flat" | "frown" | "wavy" | "smirk" | "shout" | "teeth" | "small";
export type KitExtra = "sweat" | "tear" | "vein" | "blush";

export type KitExpression = {
  eyes: KitEyes;
  mouth: KitMouth;
  brows?: "none" | "up" | "down" | "worried" | "flat" | "raised1";
  look?: [number, number]; // pupil offset, -1..1
  extras?: KitExtra[];
};

export const FACES = {
  neutral: { eyes: "open", mouth: "small", brows: "flat" },
  happy: { eyes: "happy", mouth: "grin", brows: "up" },
  smile: { eyes: "open", mouth: "smile", brows: "flat" },
  smug: { eyes: "half", mouth: "smirk", brows: "raised1" },
  shocked: { eyes: "wide", mouth: "o", brows: "up" },
  panic: { eyes: "wide", mouth: "shout", brows: "worried", extras: ["sweat"] },
  scared: { eyes: "wide", mouth: "wavy", brows: "worried", extras: ["sweat"] },
  confused: { eyes: "open", mouth: "wavy", brows: "raised1", look: [0.4, 0.3] },
  thinking: { eyes: "side", mouth: "flat", brows: "raised1", look: [0.6, 0.6] },
  dizzy: { eyes: "dizzy", mouth: "wavy", brows: "none" },
  starstruck: { eyes: "star", mouth: "grin", brows: "up" },
  sad: { eyes: "sad", mouth: "frown", brows: "worried" },
  crying: { eyes: "sad", mouth: "frown", brows: "worried", extras: ["tear"] },
  angry: { eyes: "angry", mouth: "teeth", brows: "down", extras: ["vein"] },
  annoyed: { eyes: "half", mouth: "flat", brows: "down" },
  proud: { eyes: "happy", mouth: "smile", brows: "up", extras: ["blush"] },
  embarrassed: { eyes: "happy", mouth: "wavy", brows: "worried", extras: ["blush", "sweat"] },
  sleepy: { eyes: "half", mouth: "small", brows: "flat" },
  knockedOut: { eyes: "x", mouth: "o", brows: "none" },
  determined: { eyes: "open", mouth: "flat", brows: "down" },
} satisfies Record<string, KitExpression>;

export type FaceName = keyof typeof FACES;

const S = 512;

const drawFace = (ctx: CanvasRenderingContext2D, e: KitExpression, blink: number) => {
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const [lx, ly] = e.look ?? [0, 0];
  const eyeY = 230;
  const eyeX = [176, 336];
  const eyes: KitEyes = blink >= 1 ? "closed" : blink > 0 ? "half" : e.eyes;

  eyeX.forEach((x, i) => {
    const side = i === 0 ? -1 : 1;
    ctx.lineWidth = 14;
    ctx.beginPath();
    switch (eyes) {
      case "open":
      case "side":
        ctx.ellipse(x + lx * 12, eyeY + ly * 10, 26, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "wide":
        ctx.fillStyle = "#ffffff";
        ctx.ellipse(x, eyeY, 44, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(x + lx * 14, eyeY + ly * 14, 13, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "happy":
        ctx.arc(x, eyeY + 14, 30, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        break;
      case "half":
        ctx.ellipse(x, eyeY + 10, 28, 16, 0, 0, Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - 34, eyeY + 8);
        ctx.lineTo(x + 34, eyeY + 8);
        ctx.stroke();
        break;
      case "closed":
        ctx.arc(x, eyeY - 6, 30, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        break;
      case "angry":
        ctx.moveTo(x - 30, eyeY - 16 + (side < 0 ? -10 : 10));
        ctx.lineTo(x + 30, eyeY - 16 + (side < 0 ? 10 : -10));
        ctx.lineTo(x + 18 * side, eyeY + 26);
        ctx.lineTo(x - 18 * side, eyeY + 26);
        ctx.closePath();
        ctx.fill();
        break;
      case "sad":
        ctx.ellipse(x, eyeY + 8, 24, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x + 8, eyeY - 2, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        break;
      case "dizzy": {
        ctx.lineWidth = 9;
        for (let a = 0; a < Math.PI * 5; a += 0.15) {
          const r = 3 + a * 2.6;
          const px = x + Math.cos(a * side) * r;
          const py = eyeY + Math.sin(a * side) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        break;
      }
      case "star": {
        ctx.fillStyle = "#f4c430";
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? 46 : 20;
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const px = x + Math.cos(a) * r;
          const py = eyeY + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.fillStyle = INK;
        break;
      }
      case "x":
        ctx.moveTo(x - 26, eyeY - 26);
        ctx.lineTo(x + 26, eyeY + 26);
        ctx.moveTo(x + 26, eyeY - 26);
        ctx.lineTo(x - 26, eyeY + 26);
        ctx.stroke();
        break;
    }

    // Brows
    const b = e.brows ?? "flat";
    if (b !== "none") {
      ctx.lineWidth = 13;
      ctx.beginPath();
      const by = eyeY - 70;
      const tilt =
        b === "down" ? 16 : b === "worried" ? -16 : b === "raised1" && i === 1 ? 0 : 0;
      const lift = b === "up" ? -16 : b === "raised1" && i === 1 ? -22 : 0;
      ctx.moveTo(x - 32, by + lift - tilt * side * -1);
      ctx.lineTo(x + 32, by + lift + tilt * side * -1);
      ctx.stroke();
    }
  });

  // KitMouth
  const mx = 256;
  const my = 360;
  ctx.lineWidth = 14;
  ctx.beginPath();
  switch (e.mouth) {
    case "smile":
      ctx.arc(mx, my - 30, 50, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
      break;
    case "grin":
      ctx.moveTo(mx - 62, my - 10);
      ctx.quadraticCurveTo(mx, my + 80, mx + 62, my - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e86a6a";
      ctx.beginPath();
      ctx.ellipse(mx, my + 22, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      break;
    case "o":
      ctx.ellipse(mx, my + 6, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "flat":
      ctx.moveTo(mx - 40, my);
      ctx.lineTo(mx + 40, my);
      ctx.stroke();
      break;
    case "small":
      ctx.arc(mx, my - 18, 24, Math.PI * 0.25, Math.PI * 0.75);
      ctx.stroke();
      break;
    case "frown":
      ctx.arc(mx, my + 40, 44, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      break;
    case "wavy":
      ctx.moveTo(mx - 50, my);
      for (let k = 1; k <= 4; k++) ctx.quadraticCurveTo(mx - 50 + k * 25 - 12.5, my + (k % 2 ? -14 : 14), mx - 50 + k * 25, my);
      ctx.stroke();
      break;
    case "smirk":
      ctx.moveTo(mx - 36, my + 6);
      ctx.quadraticCurveTo(mx + 10, my + 14, mx + 44, my - 16);
      ctx.stroke();
      break;
    case "shout":
      ctx.ellipse(mx, my + 14, 46, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e86a6a";
      ctx.beginPath();
      ctx.ellipse(mx, my + 38, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      break;
    case "teeth":
      ctx.fillStyle = "#ffffff";
      ctx.rect(mx - 50, my - 16, 100, 34);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.lineWidth = 6;
      ctx.moveTo(mx - 50, my + 1);
      ctx.lineTo(mx + 50, my + 1);
      ctx.stroke();
      ctx.fillStyle = INK;
      break;
  }

  // Extras
  for (const x of e.extras ?? []) {
    if (x === "blush") {
      ctx.fillStyle = "rgba(240,110,120,0.45)";
      ctx.beginPath();
      ctx.ellipse(120, 300, 34, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(392, 300, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (x === "sweat") {
      ctx.fillStyle = "#7cc7ff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(420, 110);
      ctx.quadraticCurveTo(450, 170, 420, 180);
      ctx.quadraticCurveTo(390, 170, 420, 110);
      ctx.fill();
      ctx.stroke();
    }
    if (x === "tear") {
      ctx.fillStyle = "#7cc7ff";
      ctx.beginPath();
      ctx.ellipse(176, 300, 12, 24, 0, 0, Math.PI * 2);
      ctx.ellipse(336, 300, 12, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (x === "vein") {
      ctx.strokeStyle = "#d33";
      ctx.lineWidth = 8;
      ctx.beginPath();
      [[400, 70], [440, 110]].forEach(([cx, cy]) => {
        ctx.moveTo(cx - 14, cy - 4);
        ctx.quadraticCurveTo(cx, cy, cx - 4, cy - 14);
        ctx.moveTo(cx + 14, cy + 4);
        ctx.quadraticCurveTo(cx, cy, cx + 4, cy + 14);
      });
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
  }
};

const faceCache = new Map<string, THREE.CanvasTexture>();

export const kitFaceTexture = (e: KitExpression, blink: number) => {
  const key = JSON.stringify(e) + blink;
  const hit = faceCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  drawFace(canvas.getContext("2d")!, e, blink);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  faceCache.set(key, tex);
  return tex;
};

// The face sticker: a slice of a sphere just outside the head, covering the front.
export const FaceDecal: React.FC<{ radius: number; expression: KitExpression; blink: number }> = ({
  radius,
  expression,
  blink,
}) => {
  const tex = kitFaceTexture(expression, blink);
  const geo = useMemo(() => {
    const w = Math.PI * 0.62;
    const h = Math.PI * 0.62;
    return new THREE.SphereGeometry(radius * 1.004, 48, 32, Math.PI / 2 - w / 2, w, Math.PI / 2 - h / 2 + 0.05, h);
  }, [radius]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

// ---- kit/timeline extras ----
export type Key<T> = { at: number; value: T; dur?: number };
export const keyed = (frame: number, keys: Key<number>[], base: number, easing = easeOut) => {
  let v = base;
  for (const k of keys) {
    const dur = k.dur ?? GESTURE_FRAMES;
    if (frame >= k.at) v = k.value;
    else if (frame > k.at - dur) {
      v = interpolate(frame, [k.at - dur, k.at], [v, k.value], { easing });
      break;
    } else break;
  }
  return v;
};
export type FaceKey = { word: number; face: FaceName | KitExpression };
export const faceAt = (frame: number, keys: FaceKey[], start: FaceName | KitExpression = "neutral") => {
  const resolve = (f: FaceName | KitExpression) => (typeof f === "string" ? FACES[f] : f) as KitExpression;
  let expression = resolve(start);
  let blink = 0;
  for (const k of keys) {
    const land = k.word - FACE_LEAD;
    if (frame >= land) expression = resolve(k.face);
    else if (frame === land - 1) blink = 1;
    else if (frame === land - 2) blink = 0.5;
  }
  if (blink === 0) {
    const p = frame % 100;
    if (p === 60) blink = 0.5;
    if (p === 61) blink = 1;
    if (p === 62) blink = 0.5;
  }
  return { expression, blink };
};

// ---- kit/props/NumberObjects.tsx ----
// Every spoken number is a physical object event that lands ON its word's frame.
// Each object takes `at` (the frame of the number word) and rolls into the value just before it,
// then gives one small pop so the eye catches the moment. Before and after, it holds still.

type NumCommon = { at: number; position?: V3; rotation?: V3; scale?: number };

const ROLL = 14; // frames the number takes to roll up to its value, ending on `at`
const NUM_DARK = "#2f3445";

// 0 → 1 over the roll, finishing on `at`.
const rollIn = (frame: number, at: number, dur = ROLL) =>
  interpolate(frame, [at - dur, at], [0, 1], { easing: easeInOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

// A short overshoot right after the number lands: 1 → 1.12 → 1.
const pop = (frame: number, at: number) => {
  const t = frame - at;
  if (t < 0 || t > 8) return 1;
  return 1 + 0.12 * Math.sin((t / 8) * Math.PI) * (1 - t / 10);
};

// ---- Text on a flat card, drawn once per string to a canvas and cached ----

const cache = new Map<string, THREE.CanvasTexture>();
const FONT = '"Arial Black", "Helvetica Neue", Helvetica, Arial, sans-serif';

const textTexture = (text: string, color: string, aspect: number, weight: number) => {
  const key = `${text}|${color}|${aspect}|${weight}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const h = 256;
  const w = Math.round(h * aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let px = h * 0.86;
  ctx.font = `${weight} ${px}px ${FONT}`;
  // Shrink long strings to fit the card instead of clipping them.
  const fit = ctx.measureText(text).width;
  if (fit > w * 0.94) {
    px *= (w * 0.94) / fit;
    ctx.font = `${weight} ${px}px ${FONT}`;
  }
  ctx.fillText(text, w / 2, h * 0.54);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
};

export const PropLabel: React.FC<{ text: string; w: number; h: number; color?: string; position?: V3; rotation?: V3; weight?: number }> = ({
  text,
  w,
  h,
  color = INK,
  position,
  rotation,
  weight = 900,
}) => (
  <mesh position={position} rotation={rotation}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial map={textTexture(text, color, w / h, weight)} transparent depthWrite={false} toneMapped={false} />
  </mesh>
);

// ---- Seven-segment digits for the LED counter (no font needed) ----

const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg",
  "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": "",
};

const ledTexture = (text: string, lit: string) => {
  const key = `led|${text}|${lit}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const dw = 120;
  const dh = 220;
  const gap = 26;
  const canvas = document.createElement("canvas");
  canvas.width = text.length * (dw + gap) + gap;
  canvas.height = dh + 2 * gap;
  const ctx = canvas.getContext("2d")!;
  const t = 22; // segment thickness
  [...text].forEach((ch, i) => {
    const x = gap + i * (dw + gap);
    const y = gap;
    const on = SEGS[ch] ?? "";
    const seg: Record<string, [number, number, number, number]> = {
      a: [x + t, y, dw - 2 * t, t],
      b: [x + dw - t, y + t, t, dh / 2 - 1.5 * t],
      c: [x + dw - t, y + dh / 2 + t / 2, t, dh / 2 - 1.5 * t],
      d: [x + t, y + dh - t, dw - 2 * t, t],
      e: [x, y + dh / 2 + t / 2, t, dh / 2 - 1.5 * t],
      f: [x, y + t, t, dh / 2 - 1.5 * t],
      g: [x + t, y + dh / 2 - t / 2, dw - 2 * t, t],
    };
    for (const [name, [sx, sy, sw, sh]] of Object.entries(seg)) {
      // Unlit segments stay subtly visible, like a real display.
      ctx.fillStyle = on.includes(name) ? lit : "rgba(255,255,255,0.032)";
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, t / 2);
      ctx.fill();
    }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
};

// ---- LED counter: a boxy display whose digits count up to the value ----

export const LedCounter: React.FC<NumCommon & { value: number; from?: number; digits?: number; color?: string; caption?: string }> = ({
  at,
  value,
  from = 0,
  digits = String(Math.round(value)).length,
  color = CLOTH.red,
  caption,
  position,
  rotation,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const n = Math.round(from + (value - from) * rollIn(frame, at));
  const text = String(n).padStart(digits, " ");
  const w = 0.36 * digits + 0.2;
  const s = scale * pop(frame, at);
  const tex = ledTexture(text, color);
  return (
    <group position={position} rotation={rotation} scale={s}>
      <Block size={[w + 0.16, 0.66, 0.24]} color={NUM_DARK} position={[0, 0.33, 0]} />
      <Block size={[w, 0.5, 0.02]} color="#11131a" position={[0, 0.33, 0.12]} ink={0} />
      <mesh position={[0, 0.33, 0.135]}>
        <planeGeometry args={[w - 0.04, 0.46]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      {/* Two little feet and a caption plate */}
      <Block size={[0.1, 0.06, 0.18]} color={NUM_DARK} position={[-w / 2 + 0.05, -0.03, 0]} />
      <Block size={[0.1, 0.06, 0.18]} color={NUM_DARK} position={[w / 2 - 0.05, -0.03, 0]} />
      {caption && (
        <group position={[0, 0.78, 0]}>
          <Block size={[w * 0.8, 0.18, 0.04]} color={CLOTH.amber} />
          <PropLabel text={caption} w={w * 0.75} h={0.15} position={[0, 0, 0.025]} />
        </group>
      )}
    </group>
  );
};

// ---- Gauge: a half-dial whose needle swings from the left stop to value/max ----

const gaugeTexture = (bands: string[]) => {
  const key = `gauge|${bands.join()}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const c = S / 2;
  ctx.fillStyle = "#fbf7ee";
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  // Coloured bands round the top half, left (low) to right (high).
  bands.forEach((col, i) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.arc(c, c, c * 0.78, Math.PI + (i / bands.length) * Math.PI, Math.PI + ((i + 1) / bands.length) * Math.PI);
    ctx.stroke();
  });
  ctx.strokeStyle = INK;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    ctx.lineWidth = i % 5 === 0 ? 10 : 5;
    const r0 = i % 5 === 0 ? 0.52 : 0.58;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * c * r0, c + Math.sin(a) * c * r0);
    ctx.lineTo(c + Math.cos(a) * c * 0.66, c + Math.sin(a) * c * 0.66);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
};

export const Gauge: React.FC<NumCommon & { value: number; max?: number; from?: number; unit?: string; bands?: string[] }> = ({
  at,
  value,
  max = 100,
  from = 0,
  unit = "",
  bands = [CLOTH.green, CLOTH.amber, CLOTH.red],
  position,
  rotation,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const t = rollIn(frame, at);
  const v = from + (value - from) * t;
  // Needle overshoots a touch on landing, then settles: it reads as a real spring-loaded dial.
  const wobble = frame >= at && frame < at + 10 ? Math.sin((frame - at) * 1.3) * 0.06 * (1 - (frame - at) / 10) : 0;
  const angle = Math.PI / 2 - Math.min(Math.max(v / max, 0), 1) * Math.PI - wobble;
  const R = 0.62;
  return (
    <group position={position} rotation={rotation} scale={scale * pop(frame, at)}>
      {/* Body: a round dial on a short stand */}
      <Cyl r={R + 0.08} h={0.14} color={NUM_DARK} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.85, 0]} seg={40} />
      <mesh position={[0, 0.85, 0.075]}>
        <circleGeometry args={[R, 48]} />
        <meshBasicMaterial map={gaugeTexture(bands)} toneMapped={false} />
      </mesh>
      {/* Needle pivots at the dial centre */}
      <group position={[0, 0.85, 0.1]} rotation={[0, 0, angle]}>
        <Block size={[0.035, R * 0.75, 0.02]} color={CLOTH.red} position={[0, R * 0.36, 0]} ink={0.01} />
      </group>
      <Ball r={0.06} color={NUM_DARK} position={[0, 0.85, 0.11]} ink={0.01} />
      <PropLabel text={`${Math.round(v)}${unit}`} w={0.7} h={0.24} position={[0, 0.58, 0.08]} />
      <Block size={[0.14, 0.2, 0.1]} color={NUM_DARK} position={[0, 0.1, 0]} />
      <Block size={[0.6, 0.06, 0.3]} color={NUM_DARK} position={[0, 0.03, 0]} />
    </group>
  );
};

// ---- Calendar: a tear-off desk pad. Pages fly off one by one until the day number lands ----

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const Calendar: React.FC<NumCommon & { value: number; from?: number; month?: number; unit?: string }> = ({
  at,
  value,
  from = Math.max(1, value - 5),
  month,
  unit,
  position,
  rotation,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const steps = Math.max(0, value - from);
  const t = rollIn(frame, at);
  const shown = Math.min(value, from + Math.floor(t * steps + 1e-6));
  // The page being torn off: progress 0..1 through the current step.
  const tearing = t < 1 && steps > 0 ? (t * steps) % 1 : 0;
  const top = unit ?? (month !== undefined ? MONTHS[(month - 1 + 12) % 12] : "DAY");
  const W = 0.8;
  const H = 0.9;
  const Page: React.FC<{ n: number; z: number }> = ({ n, z }) => (
    <group position={[0, 0, z]}>
      <Block size={[W, H, 0.02]} color="#ffffff" ink={0.012} />
      <Block size={[W, 0.24, 0.025]} color={CLOTH.red} position={[0, H / 2 - 0.12, 0.002]} ink={0} />
      <PropLabel text={top} w={W * 0.8} h={0.17} color="#ffffff" position={[0, H / 2 - 0.12, 0.02]} />
      <PropLabel text={String(n)} w={W * 0.9} h={0.5} position={[0, -0.1, 0.015]} />
    </group>
  );
  return (
    <group position={position} rotation={rotation} scale={scale * pop(frame, at)}>
      <group position={[0, 0.6, 0]} rotation={[-0.12, 0, 0]}>
        {/* Stand behind the pad */}
        <Block size={[W + 0.1, H + 0.1, 0.12]} color={NUM_DARK} position={[0, -0.02, -0.08]} />
        <Page n={tearing > 0 ? shown + 1 : shown} z={0} />
        {tearing > 0 && (
          // The old page lifts from its top edge, swings up and away, and fades out of the way.
          <group position={[0, H / 2, 0.03 + tearing * 0.3]} rotation={[-tearing * 1.9, 0, tearing * 0.5]}>
            <group position={[tearing * 0.4, -H / 2 + tearing * 0.3, 0]}>
              <Page n={shown} z={0} />
            </group>
          </group>
        )}
        {/* Binder rings */}
        {[-0.22, 0.22].map((x) => (
          <Cyl key={x} r={0.035} h={0.12} color={CLOTH.grey} position={[x, H / 2, 0.02]} rotation={[Math.PI / 2, 0, 0]} ink={0.008} />
        ))}
      </group>
    </group>
  );
};

// ---- Clock: hands sweep forward from one time to another (for "3 hours", "at 7 o'clock") ----

const clockTexture = () => {
  const key = "clock";
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const c = S / 2;
  ctx.fillStyle = "#fbf7ee";
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 64px ${FONT}`;
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    if (h % 3 === 0) ctx.fillText(String(h), c + Math.cos(a) * c * 0.76, c + Math.sin(a) * c * 0.76 + 4);
    else {
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * c * 0.78, c + Math.sin(a) * c * 0.78, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
};

// Times are in hours on a 12-hour face: 3.5 = half past three. `to` may pass 12 (14 = 2 o'clock, a lap later).
export const Clock: React.FC<NumCommon & { to: number; from?: number; color?: string; dur?: number }> = ({
  at,
  to,
  from = 12,
  color = CLOTH.blue,
  dur = 20,
  position,
  rotation,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const hours = from + (to - from) * rollIn(frame, at, dur);
  const hourA = -(hours / 12) * Math.PI * 2;
  const minA = -(hours % 1) * Math.PI * 2 - Math.floor(hours - from) * Math.PI * 2;
  const R = 0.5;
  return (
    <group position={position} rotation={rotation} scale={scale * pop(frame, at)}>
      <group position={[0, 0.85, 0]}>
        {/* Alarm-clock body: rim, bells and feet */}
        <Cyl r={R + 0.08} h={0.22} color={color} rotation={[Math.PI / 2, 0, 0]} seg={40} />
        <mesh position={[0, 0, 0.115]}>
          <circleGeometry args={[R, 48]} />
          <meshBasicMaterial map={clockTexture()} toneMapped={false} />
        </mesh>
        {[-1, 1].map((sx) => (
          <Ball key={sx} r={0.15} color={CLOTH.amber} position={[sx * 0.4, 0.5, -0.02]} scale={[1, 0.7, 1]} />
        ))}
        <Block size={[0.06, 0.12, 0.06]} color={NUM_DARK} position={[0, 0.62, -0.02]} />
        {[-1, 1].map((sx) => (
          <Block key={sx} size={[0.06, 0.24, 0.06]} color={NUM_DARK} position={[sx * 0.33, -0.6, 0]} rotation={[0, 0, sx * 0.5]} />
        ))}
        {/* Hands */}
        <group position={[0, 0, 0.13]} rotation={[0, 0, hourA]}>
          <Block size={[0.05, R * 0.5, 0.015]} color={INK} position={[0, R * 0.22, 0]} ink={0} />
        </group>
        <group position={[0, 0, 0.14]} rotation={[0, 0, minA]}>
          <Block size={[0.03, R * 0.78, 0.015]} color={CLOTH.red} position={[0, R * 0.36, 0]} ink={0} />
        </group>
        <Ball r={0.04} color={INK} position={[0, 0, 0.15]} ink={0} />
      </group>
    </group>
  );
};

// ---- Stacked bars: a little chart whose bars grow one after another, the last one landing on `at` ----

export const StackedBars: React.FC<NumCommon & { values: number[]; colors?: string[]; unit?: string; maxHeight?: number }> = ({
  at,
  values,
  colors = [CLOTH.violet, CLOTH.teal, CLOTH.amber, CLOTH.green, CLOTH.blue, CLOTH.red],
  unit = "",
  maxHeight = 1.3,
  position,
  rotation,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const top = Math.max(...values);
  const bw = 0.28;
  const gap = 0.12;
  const total = values.length * bw + (values.length - 1) * gap;
  const stagger = 5;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Base plate */}
      <Block size={[total + 0.3, 0.06, 0.45]} color={NUM_DARK} position={[0, 0.03, 0]} />
      {values.map((v, i) => {
        const last = i === values.length - 1;
        const end = at - (values.length - 1 - i) * stagger;
        const g = interpolate(frame, [end - 10, end], [0, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const h = Math.max(0.02, (v / top) * maxHeight * g);
        const x = -total / 2 + bw / 2 + i * (bw + gap);
        const s = last ? pop(frame, at) : 1;
        return (
          <group key={i} position={[x, 0.06, 0]} scale={[s, 1, s]}>
            <Block size={[bw, h, bw]} color={colors[i % colors.length]} position={[0, h / 2, 0]} />
            {g > 0.6 && <PropLabel text={`${Math.round(v * g)}${unit}`} w={0.5} h={0.16} position={[0, h + 0.12, 0.05]} />}
          </group>
        );
      })}
    </group>
  );
};

// ---- kit/props/Everyday.tsx ----
// Batch 1 of the general props: the things explainer shorts reach for most.
// Sizes are real-world against an adult (~1.9 tall), so a phone fits a hand and a laptop fits a desk.
// Every prop takes an optional `at`: it pops in on that frame (a new picture every ~1.1 s).
// Props with a moment of their own (bulb lights, phone wakes, coins stack) also play it ending on `at`.

export type Common = { at?: number; position?: V3; rotation?: V3; scale?: number };

export const DARK = "#2f3445";
export const GOLD = "#f2c14e";
export const GOLD_DARK = "#c9962e";
export const PAPER = "#fbf7ee";
const POP = 6; // frames a prop takes to pop in

// 0 → 1.1 → 1 over POP frames, landing on `at`. Without `at` the prop is simply there.
const popScale = (frame: number, at?: number) => {
  if (at === undefined) return 1;
  return interpolate(frame, [at - POP, at - 2, at], [0, 1.1, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

// 0 → 1 over `dur` frames ending on `at` — for a prop's own moment.
export const moment = (frame: number, at: number | undefined, dur = 8) =>
  at === undefined ? 1 : interpolate(frame, [at - dur, at], [0, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

export const Pop: React.FC<Common & { children: React.ReactNode }> = ({ at, position, rotation, scale = 1, children }) => {
  const frame = useCurrentFrame();
  const s = scale * popScale(frame, at);
  if (s <= 0.001) return null;
  return (
    <group position={position} rotation={rotation} scale={s}>
      {children}
    </group>
  );
};

// ---- Phone: screen wakes from dark to a bright app on `at` ----
export const Phone: React.FC<Common & { screen?: string; text?: string }> = ({ screen = CLOTH.blue, text = "", ...c }) => {
  const frame = useCurrentFrame();
  const lit = moment(frame, c.at, 4);
  return (
    <Pop {...c}>
      <Block size={[0.3, 0.6, 0.04]} color={DARK} position={[0, 0.3, 0]} ink={0.012} />
      <Block size={[0.26, 0.52, 0.005]} color={lit > 0.5 ? screen : "#11131a"} position={[0, 0.31, 0.022]} ink={0} />
      {lit > 0.5 && (
        <>
          {/* Three app rows and a header bar */}
          <Block size={[0.26, 0.07, 0.004]} color="#ffffff" position={[0, 0.52, 0.026]} ink={0} />
          {[0.38, 0.26, 0.14].map((y) => (
            <Block key={y} size={[0.2, 0.07, 0.004]} color="#ffffff" position={[0, y, 0.026]} ink={0} />
          ))}
          {text && <PropLabel text={text} w={0.24} h={0.06} position={[0, 0.52, 0.03]} color={INK} />}
        </>
      )}
      <Cyl r={0.012} h={0.004} color="#11131a" rotation={[Math.PI / 2, 0, 0]} position={[0, 0.585, 0.022]} ink={0} />
    </Pop>
  );
};

// ---- Laptop: the lid swings open, ending on `at` ----
export const Laptop: React.FC<Common & { screen?: string; text?: string }> = ({ screen = "#dff1ff", text = "", ...c }) => {
  const frame = useCurrentFrame();
  const open = c.at === undefined ? 1 : interpolate(frame, [c.at - 8, c.at], [0, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      {/* Base with keyboard and trackpad */}
      <Block size={[0.9, 0.04, 0.6]} color={CLOTH.grey} position={[0, 0.02, 0]} ink={0.012} />
      <Block size={[0.76, 0.006, 0.28]} color={DARK} position={[0, 0.043, -0.06]} ink={0} />
      <Block size={[0.26, 0.006, 0.14]} color="#a5aab3" position={[0, 0.043, 0.19]} ink={0} />
      {/* Lid hinges on the back edge: flat and closed → upright, tilted back 0.25 rad */}
      <group position={[0, 0.04, -0.3]} rotation={[open * 0.25 - (1 - open) * (Math.PI / 2), 0, 0]}>
        <Block size={[0.9, 0.58, 0.03]} color={CLOTH.grey} position={[0, 0.29, 0]} ink={0.012} />
        <Block size={[0.82, 0.5, 0.005]} color={screen} position={[0, 0.3, 0.017]} ink={0} />
        {text && <PropLabel text={text} w={0.7} h={0.16} position={[0, 0.32, 0.022]} />}
        <Ball r={0.035} color="#ffffff" position={[0, 0.3, -0.017]} scale={[1, 1, 0.2]} ink={0} />
      </group>
    </Pop>
  );
};

// ---- Coin stack: coins drop in one by one, the last landing on `at` ----
export const CoinStack: React.FC<Common & { coins?: number }> = ({ coins = 6, ...c }) => {
  const frame = useCurrentFrame();
  const H = 0.05;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - coins * 3}>
      {Array.from({ length: coins }, (_, i) => {
        const land = c.at === undefined ? -Infinity : c.at - (coins - 1 - i) * 3;
        const drop = interpolate(frame, [land - 4, land], [0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (frame < land - 4) return null;
        return (
          <group key={i} position={[Math.sin(i * 2.3) * 0.012, H / 2 + i * H + drop, 0]} rotation={[0, i * 0.7, 0]}>
            <Cyl r={0.16} h={H * 0.92} color={GOLD} seg={28} ink={0.01} />
            <Cyl r={0.12} h={H * 0.94} color={GOLD_DARK} seg={28} ink={0} />
          </group>
        );
      })}
    </Pop>
  );
};

// ---- Money bag: tied sack with a $ on the front; it thumps down on `at` ----
export const MoneyBag: React.FC<Common & { symbol?: string }> = ({ symbol = "$", ...c }) => {
  const frame = useCurrentFrame();
  const squash = c.at === undefined ? 0 : Math.max(0, 1 - Math.abs(frame - c.at) / 4) * 0.12;
  return (
    <Pop {...c}>
      <group scale={[1 + squash, 1 - squash, 1 + squash]}>
        <Ball r={0.36} color="#c8a26b" position={[0, 0.34, 0]} scale={[1, 0.95, 0.9]} />
        <Cyl r={0.09} rTop={0.13} h={0.14} color="#c8a26b" position={[0, 0.72, 0]} />
        <Cyl r={0.1} h={0.05} color={CLOTH.red} position={[0, 0.66, 0]} ink={0.012} />
        {/* Flared neck: four little tufts */}
        {[0, 1, 2, 3].map((i) => (
          <Ball key={i} r={0.06} color="#c8a26b" position={[Math.cos(i * 1.57) * 0.09, 0.8, Math.sin(i * 1.57) * 0.09]} ink={0.012} />
        ))}
        <PropLabel text={symbol} w={0.34} h={0.34} color="#2e7d4f" position={[0, 0.34, 0.33]} />
      </group>
    </Pop>
  );
};

// ---- Light bulb: switches on (glow + rays) on `at` ----
export const LightBulb: React.FC<Common & { lit?: boolean }> = ({ lit, ...c }) => {
  const frame = useCurrentFrame();
  const on = lit ?? (c.at === undefined ? true : frame >= c.at);
  const flash = c.at === undefined ? 0 : Math.max(0, 1 - (frame - c.at) / 8) * (frame >= c.at ? 1 : 0);
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 6}>
      <Ball r={0.22} color={on ? "#ffe14d" : "#e8eef2"} position={[0, 0.42, 0]} scale={[1, 1.1, 1]} />
      <Cyl r={0.09} rTop={0.16} h={0.12} color={on ? "#ffe14d" : "#e8eef2"} position={[0, 0.24, 0]} ink={0} />
      {/* Screw base */}
      {[0.16, 0.12, 0.08].map((y) => (
        <Cyl key={y} r={0.1} h={0.035} color="#a5aab3" position={[0, y, 0]} ink={0.008} />
      ))}
      <Cyl r={0.05} rTop={0.08} h={0.05} color={DARK} position={[0, 0.04, 0]} ink={0.008} />
      {/* Filament */}
      <Block size={[0.12, 0.015, 0.015]} color={on ? CLOTH.red : "#8a8f98"} position={[0, 0.42, 0.2]} ink={0} />
      {on && (
        <>
          <mesh position={[0, 0.44, -0.05]}>
            <circleGeometry args={[0.42 + flash * 0.15, 40]} />
            <meshBasicMaterial color="#fff0a0" transparent opacity={0.6 + flash * 0.3} depthWrite={false} toneMapped={false} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            const r = 0.36 + flash * 0.08;
            return <Block key={i} size={[0.03, 0.12, 0.01]} color={CLOTH.amber} position={[Math.cos(a) * r, 0.44 + Math.sin(a) * r, 0]} rotation={[0, 0, a - Math.PI / 2]} ink={0.008} />;
          })}
        </>
      )}
    </Pop>
  );
};

// ---- Book: a closed hardback, or open flat with `open` ----
export const Book: React.FC<Common & { open?: boolean; cover?: string; title?: string }> = ({ open = false, cover = CLOTH.violet, title = "", ...c }) => (
  <Pop {...c}>
    {open ? (
      <>
        <Block size={[0.36, 0.03, 0.48]} color={cover} position={[-0.18, 0.015, 0]} rotation={[0, 0, 0.06]} ink={0.01} />
        <Block size={[0.36, 0.03, 0.48]} color={cover} position={[0.18, 0.015, 0]} rotation={[0, 0, -0.06]} ink={0.01} />
        <Block size={[0.33, 0.04, 0.44]} color={PAPER} position={[-0.17, 0.045, 0]} rotation={[0, 0, 0.08]} ink={0.006} />
        <Block size={[0.33, 0.04, 0.44]} color={PAPER} position={[0.17, 0.045, 0]} rotation={[0, 0, -0.08]} ink={0.006} />
        {[-0.12, -0.04, 0.04, 0.12].map((z) =>
          [-0.17, 0.17].map((x) => <Block key={`${x}${z}`} size={[0.22, 0.004, 0.015]} color="#b9b3a6" position={[x, 0.07, z]} ink={0} />),
        )}
      </>
    ) : (
      <>
        <Block size={[0.38, 0.5, 0.1]} color={cover} position={[0, 0.25, 0]} ink={0.012} />
        <Block size={[0.36, 0.47, 0.08]} color={PAPER} position={[0.015, 0.25, 0]} ink={0} />
        <Block size={[0.26, 0.04, 0.005]} color={GOLD} position={[0, 0.38, 0.053]} ink={0} />
        {title && <PropLabel text={title} w={0.3} h={0.08} color="#ffffff" position={[0, 0.22, 0.056]} />}
      </>
    )}
  </Pop>
);

// ---- Coffee cup: mug with steam that rises and fades in a loop ----
export const CoffeeCup: React.FC<Common & { color?: string }> = ({ color = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  return (
    <Pop {...c}>
      <Cyl r={0.13} rTop={0.14} h={0.26} color={color} position={[0, 0.13, 0]} />
      <Cyl r={0.12} h={0.01} color="#5a3420" position={[0, 0.245, 0]} ink={0} />
      {/* Handle: a squashed ring from three blocks */}
      <Block size={[0.1, 0.035, 0.04]} color={color} position={[0.18, 0.2, 0]} ink={0.01} />
      <Block size={[0.035, 0.12, 0.04]} color={color} position={[0.225, 0.14, 0]} ink={0.01} />
      <Block size={[0.1, 0.035, 0.04]} color={color} position={[0.18, 0.08, 0]} ink={0.01} />
      {/* Steam puffs, each on its own 40-frame loop */}
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 13) % 40) / 40;
        return (
          <Ball
            key={i}
            r={0.045 + t * 0.03}
            color="#ffffff"
            position={[Math.sin(t * 6 + i) * 0.04 + (i - 1) * 0.04, 0.32 + t * 0.35, 0]}
            scale={[1, 1, 0.4]}
            ink={0}
          />
        );
      })}
    </Pop>
  );
};

// ---- Question sign: a big ? on a post (or "!" via `mark`); it wobbles on `at` ----
export const QuestionSign: React.FC<Common & { mark?: string; color?: string }> = ({ mark = "?", color = CLOTH.amber, ...c }) => {
  const frame = useCurrentFrame();
  const wob = c.at === undefined ? 0 : Math.max(0, 1 - Math.abs(frame - c.at) / 12) * Math.sin((frame - c.at) * 0.9) * 0.18;
  return (
    <Pop {...c}>
      <Block size={[0.06, 0.84, 0.04]} color="#8a5a34" position={[0, 0.42, -0.06]} />
      <group position={[0, 1.15, 0]} rotation={[0, 0, wob]}>
        <Cyl r={0.34} h={0.06} color={color} rotation={[Math.PI / 2, 0, 0]} seg={36} />
        <PropLabel text={mark} w={0.5} h={0.5} color={INK} position={[0, -0.01, 0.035]} />
      </group>
    </Pop>
  );
};

// ---- Glass jar: a money jar whose coins (and folded notes) rise to `fill` on `at` ----
// fill 0..1 of the jar, from the level `from`. `drop` drops one coin in through the open top on `at`
// (the lid is left off). Glass is very faint so the coins read through it; rim, base and lid carry the outline.
export const GlassJar: React.FC<Common & { fill?: number; from?: number; notes?: boolean; drop?: boolean; lid?: boolean }> = ({
  fill = 0.7,
  from = 0,
  notes = false,
  drop = false,
  lid = !drop,
  ...c
}) => {
  const frame = useCurrentFrame();
  const R = 0.24;
  const H = 0.58;
  const inner = H - 0.06;
  const level = (from + (fill - from) * moment(frame, c.at, 10)) * inner;
  const COIN = 0.045;
  const layers = Math.floor(level / COIN);
  const fall = drop && c.at !== undefined ? interpolate(frame, [c.at - 7, c.at], [H + 0.45, Math.max(level, 0.02) + 0.025], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : null;
  return (
    <Pop {...c}>
      {/* Coins: a pile filling the jar, an edge line per layer so it reads as coins, not liquid */}
      {level > 0.005 && <Cyl r={R - 0.035} h={level} color={GOLD} position={[0, 0.035 + level / 2, 0]} seg={28} ink={0} />}
      {Array.from({ length: layers }, (_, i) => (
        <Cyl key={i} r={R - 0.033} h={0.006} color={GOLD_DARK} position={[0, 0.035 + (i + 1) * COIN, 0]} seg={28} ink={0} />
      ))}
      {level > 0.06 &&
        [-0.08, 0.06].map((x, i) => (
          <Cyl key={x} r={0.07} h={0.02} color={GOLD} position={[x, 0.045 + level, 0.04 - i * 0.06]} rotation={[0.35, 0, i ? -0.3 : 0.25]} seg={20} ink={0.008} />
        ))}
      {notes &&
        level > 0.1 &&
        [-0.07, 0.07].map((x, i) => (
          <Block key={x} size={[0.16, 0.12, 0.012]} color="#7cc47a" position={[x, 0.06 + level, 0.02]} rotation={[-0.15, 0, i ? -0.35 : 0.35]} ink={0.008} />
        ))}
      {/* The falling coin, side-on so it reads */}
      {fall !== null && frame >= (c.at ?? 0) - 7 && (
        <Cyl r={0.075} h={0.022} color={GOLD} position={[0.02, fall + 0.035, 0.02]} rotation={[frame < (c.at ?? 0) ? Math.PI / 2 - 0.2 : 0.2, 0, 0.15]} seg={20} ink={0.01} />
      )}
      {/* Glass wall: very faint, no depth write so the coins show */}
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[R, R, H, 32, 1, true]} />
        <meshBasicMaterial color="#dff3fb" transparent opacity={0.18} depthWrite={false} side={2} />
      </mesh>
      {/* Highlight strip */}
      <Block size={[0.035, H * 0.7, 0.004]} color="#ffffff" position={[-R * 0.62, H * 0.5, R * 0.79]} rotation={[0, -0.65, 0]} ink={0} />
      {/* Base and neck rim */}
      <Cyl r={R} h={0.035} color="#bfe2ee" position={[0, 0.0175, 0]} seg={32} ink={0.01} />
      <Cyl r={R - 0.02} h={0.05} color="#bfe2ee" position={[0, H + 0.02, 0]} seg={32} ink={0.01} />
      {lid && <Cyl r={R - 0.005} h={0.07} color={GOLD_DARK} position={[0, H + 0.08, 0]} seg={32} ink={0.012} />}
    </Pop>
  );
};

// ---- kit/props/Ideas.tsx ----
// Batch 2 of the general props: the ideas explainers keep pointing at — winning, launching,
// aiming, searching, growth, security, love, danger. Same contract as batch 1: `at` is the
// word's frame, the prop pops in and its own moment ends on it, then it holds still.

// Ring (or part of one) with an ink hull, for handles, shackles and lens rims.
export const Ring: React.FC<{ r: number; tube: number; arc?: number; color: string; position?: V3; rotation?: V3; ink?: number }> = ({ r, tube, arc = Math.PI * 2, color, position, rotation, ink = 0.012 }) => {
  const geo = useMemo(() => new THREE.TorusGeometry(r, tube, 12, 40, arc), [r, tube, arc]);
  return <Inked geometry={geo} color={color} ink={ink} position={position} rotation={rotation} />;
};

// Short burst on `at`: 1 → 0 over `len` frames, 0 before.
export const burst = (frame: number, at: number | undefined, len = 10) =>
  at === undefined || frame < at ? 0 : Math.max(0, 1 - (frame - at) / len);

// ---- Trophy: gold cup on a plinth; sparkles burst on `at` ----
export const Trophy: React.FC<Common & { text?: string }> = ({ text = "#1", ...c }) => {
  const frame = useCurrentFrame();
  const b = burst(frame, c.at, 12);
  return (
    <Pop {...c}>
      <Block size={[0.4, 0.08, 0.26]} color={DARK} position={[0, 0.04, 0]} ink={0.012} />
      <Block size={[0.3, 0.16, 0.2]} color="#4a5068" position={[0, 0.16, 0]} ink={0.012} />
      {text && <PropLabel text={text} w={0.22} h={0.1} color={GOLD} position={[0, 0.16, 0.103]} />}
      <Cyl r={0.05} rTop={0.03} h={0.14} color={GOLD_DARK} position={[0, 0.31, 0]} ink={0.01} />
      <Cyl r={0.06} rTop={0.24} h={0.32} color={GOLD} position={[0, 0.54, 0]} seg={32} ink={0.012} />
      <Cyl r={0.21} h={0.01} color={GOLD_DARK} position={[0, 0.7, 0]} seg={32} ink={0} />
      {/* Handles: half rings on each side */}
      <Ring r={0.09} tube={0.022} arc={Math.PI} color={GOLD} position={[-0.22, 0.56, 0]} rotation={[0, 0, Math.PI / 2]} />
      <Ring r={0.09} tube={0.022} arc={Math.PI} color={GOLD} position={[0.22, 0.56, 0]} rotation={[0, 0, -Math.PI / 2]} />
      {b > 0 &&
        [0, 1, 2, 3, 4].map((i) => {
          const a = 0.5 + i * 0.55;
          const r = 0.42 + (1 - b) * 0.12;
          return (
            <group key={i} position={[Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.05]} scale={b}>
              <Block size={[0.16, 0.035, 0.01]} color="#ffcf1f" ink={0} />
              <Block size={[0.035, 0.16, 0.01]} color="#ffcf1f" ink={0} />
            </group>
          );
        })}
    </Pop>
  );
};

// ---- Rocket: lifts off its pad on a flame, hovering by `at`; the flame keeps flickering ----
export const Rocket: React.FC<Common & { color?: string }> = ({ color = "#f3f4f8", ...c }) => {
  const frame = useCurrentFrame();
  const rise = c.at === undefined ? 0 : interpolate(frame, [c.at - 10, c.at], [-0.12, 0.12], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const flick = 1 + Math.sin(frame * 1.7) * 0.12 + Math.sin(frame * 2.9) * 0.06;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 10}>
      <group position={[0, 0.3 + rise, 0]}>
        <Cyl r={0.15} rTop={0.16} h={0.56} color={color} position={[0, 0.28, 0]} seg={28} ink={0.012} />
        <Cyl r={0.16} rTop={0.01} h={0.28} color={CLOTH.red} position={[0, 0.7, 0]} seg={28} ink={0.012} />
        <Cyl r={0.07} h={0.03} color="#9fd8ff" position={[0, 0.38, 0.15]} rotation={[Math.PI / 2, 0, 0]} ink={0.012} />
        {/* Three fins */}
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
          return <Block key={i} size={[0.04, 0.2, 0.14]} color={CLOTH.red} position={[Math.cos(a) * 0.17, 0.08, Math.sin(a) * 0.17]} rotation={[0, -a, 0]} ink={0.01} />;
        })}
        <Cyl r={0.08} rTop={0.11} h={0.06} color={DARK} position={[0, -0.03, 0]} ink={0.01} />
        {/* Flame: two unlit cones so toon shading never dulls them */}
        <group position={[0, -0.06, 0]} scale={[1, flick, 1]}>
          <mesh position={[0, -0.16, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.1, 0.32, 20]} />
            <meshBasicMaterial color="#ff9a2e" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.1, 0.02]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.055, 0.2, 20]} />
            <meshBasicMaterial color="#ffe14d" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </Pop>
  );
};

// ---- Target: board on a stand; a dart flies in and hits the bullseye on `at` ----
export const Target: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const fly = c.at === undefined ? 1 : interpolate(frame, [c.at - 6, c.at], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const quiver = c.at === undefined ? 0 : Math.max(0, 1 - Math.abs(frame - c.at) / 10) * Math.sin((frame - c.at) * 2.2) * 0.12 * (frame >= c.at ? 1 : 0);
  const rings = [CLOTH.red, "#ffffff", CLOTH.red, "#ffffff", CLOTH.red];
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      {/* Easel legs */}
      <Block size={[0.05, 0.9, 0.05]} color="#8a5a34" position={[-0.22, 0.42, -0.08]} rotation={[0, 0, -0.18]} />
      <Block size={[0.05, 0.9, 0.05]} color="#8a5a34" position={[0.22, 0.42, -0.08]} rotation={[0, 0, 0.18]} />
      <group position={[0, 0.9, 0]}>
        {rings.map((col, i) => (
          <Cyl key={i} r={0.38 - i * 0.075} h={0.05 + i * 0.006} color={col} rotation={[Math.PI / 2, 0, 0]} seg={40} ink={i === 0 ? 0.012 : 0} />
        ))}
        {frame >= (c.at ?? -Infinity) - 6 && (
          <group position={[(1 - fly) * 1.4, (1 - fly) * 0.25, 0.04 + 0.16]} rotation={[0, 1.0 + quiver, 0.15 + quiver]} scale={1.5}>
            {/* Dart points into the board (-z) */}
            <Cyl r={0.018} h={0.3} color={DARK} rotation={[Math.PI / 2, 0, 0]} ink={0.006} />
            <Cyl r={0.018} rTop={0.004} h={0.06} color="#a5aab3" position={[0, 0, -0.18]} rotation={[-Math.PI / 2, 0, 0]} ink={0} />
            <Block size={[0.12, 0.006, 0.09]} color={CLOTH.amber} position={[0, 0, 0.12]} ink={0.005} />
            <Block size={[0.006, 0.12, 0.09]} color={CLOTH.amber} position={[0, 0, 0.12]} ink={0.005} />
          </group>
        )}
      </group>
    </Pop>
  );
};

// ---- Magnifying glass: sweeps in from the left and settles on `at` ----
export const MagnifyingGlass: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const m = moment(frame, c.at, 8);
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      <group position={[(1 - m) * -0.4, 0, 0]} rotation={[0, 0, (1 - m) * 0.5]}>
        <Block size={[0.07, 0.36, 0.06]} color="#8a5a34" position={[0.2, 0.2, 0]} rotation={[0, 0, 0.6]} ink={0.012} />
        <Block size={[0.08, 0.06, 0.07]} color={DARK} position={[0.08, 0.36, 0]} rotation={[0, 0, 0.6]} ink={0.01} />
        <Ring r={0.2} tube={0.035} color={DARK} position={[-0.06, 0.56, 0]} />
        <mesh position={[-0.06, 0.56, 0]}>
          <circleGeometry args={[0.19, 40]} />
          <meshBasicMaterial color="#cfeaff" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </mesh>
        {/* Glint */}
        <Block size={[0.03, 0.12, 0.005]} color="#ffffff" position={[-0.14, 0.63, 0.01]} rotation={[0, 0, -0.6]} ink={0} />
      </group>
    </Pop>
  );
};

// ---- Chart board: a line chart draws itself point by point, its arrow landing on `at` ----
export const ChartBoard: React.FC<Common & { values?: number[]; color?: string; title?: string }> = ({ values = [0.15, 0.3, 0.25, 0.5, 0.75], color = CLOTH.green, title = "", ...c }) => {
  const frame = useCurrentFrame();
  const n = values.length - 1;
  const W = 0.8;
  const H = 0.5;
  const pts = values.map((v, i) => [-W / 2 + (i / n) * W, -H / 2 + v * H] as [number, number]);
  const startDraw = c.at === undefined ? -Infinity : c.at - n * 3;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : startDraw}>
      <Block size={[0.05, 0.7, 0.05]} color="#8a5a34" position={[-0.4, 0.35, -0.06]} />
      <Block size={[0.05, 0.7, 0.05]} color="#8a5a34" position={[0.4, 0.35, -0.06]} />
      <group position={[0, 1.05, 0]}>
        <Block size={[1.1, 0.8, 0.04]} color={DARK} ink={0.012} />
        <Block size={[1.02, 0.72, 0.01]} color={PAPER} position={[0, 0, 0.022]} ink={0} />
        {title && <PropLabel text={title} w={0.5} h={0.09} position={[0, 0.29, 0.03]} />}
        {/* Axes */}
        <Block size={[0.012, H + 0.06, 0.005]} color={INK} position={[-W / 2 - 0.03, -0.03, 0.03]} ink={0} />
        <Block size={[W + 0.06, 0.012, 0.005]} color={INK} position={[0, -H / 2 - 0.03, 0.03]} ink={0} />
        {pts.slice(1).map(([x, y], i) => {
          const [x0, y0] = pts[i];
          const t = interpolate(frame, [startDraw + i * 3, startDraw + (i + 1) * 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          if (t <= 0) return null;
          const dx = (x - x0) * t;
          const dy = (y - y0) * t;
          const len = Math.hypot(dx, dy);
          const last = i === n - 1;
          return (
            <group key={i}>
              <Block size={[len, 0.03, 0.006]} color={color} position={[x0 + dx / 2, y0 + dy / 2, 0.035]} rotation={[0, 0, Math.atan2(dy, dx)]} ink={0} />
              <Cyl r={0.025} h={0.006} color={color} position={[x0, y0, 0.036]} rotation={[Math.PI / 2, 0, 0]} ink={0} />
              {last && t >= 1 && (
                <mesh position={[x, y, 0.037]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]}>
                  <coneGeometry args={[0.05, 0.1, 3]} />
                  <meshBasicMaterial color={color} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </Pop>
  );
};

// ---- Padlock: the shackle snaps shut on `at` (or springs open with `open`) ----
export const Padlock: React.FC<Common & { open?: boolean; color?: string }> = ({ open = false, color = GOLD, ...c }) => {
  const frame = useCurrentFrame();
  const m = moment(frame, c.at, 5);
  const lift = open ? m * 0.14 : (1 - m) * 0.14;
  const snap = burst(frame, c.at, 5) * 0.06;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 5}>
      <group scale={[1 + snap, 1 - snap, 1]}>
        {/* Shackle: a half ring on two legs; open swings it aside on the left leg */}
        <group position={[-0.15, lift, 0]} rotation={[0, open ? m * 1.2 : (1 - m) * 1.2, 0]}>
          <Ring r={0.15} tube={0.04} arc={Math.PI} color="#a5aab3" position={[0.15, 0.5, 0]} />
          <Cyl r={0.04} h={0.14} color="#a5aab3" position={[0, 0.43, 0]} ink={0.012} />
          <Cyl r={0.04} h={0.14} color="#a5aab3" position={[0.3, 0.43, 0]} ink={0.012} />
        </group>
        <Block size={[0.46, 0.4, 0.16]} color={color} position={[0, 0.2, 0]} ink={0.012} />
        <Cyl r={0.045} h={0.01} color={DARK} position={[0, 0.23, 0.082]} rotation={[Math.PI / 2, 0, 0]} ink={0} />
        <Block size={[0.03, 0.08, 0.01]} color={DARK} position={[0, 0.17, 0.082]} ink={0} />
      </group>
    </Pop>
  );
};

// ---- Heart: two quick beats (lub-dub) on `at`, then still ----
export const Heart: React.FC<Common & { color?: string }> = ({ color = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  const beat = c.at === undefined ? 0 : (burst(frame, c.at, 4) + burst(frame, c.at + 6, 4)) * 0.14;
  return (
    <Pop {...c}>
      <group position={[0, 0.3, 0]} scale={1 + beat}>
        <Ball r={0.17} color={color} position={[-0.12, 0.08, 0]} scale={[1, 1, 0.7]} />
        <Ball r={0.17} color={color} position={[0.12, 0.08, 0]} scale={[1, 1, 0.7]} />
        <Block size={[0.31, 0.31, 0.2]} color={color} position={[0, -0.07, 0]} rotation={[0, 0, Math.PI / 4]} ink={0.012} />
        <Ball r={0.04} color="#ffffff" position={[-0.16, 0.14, 0.11]} scale={[1, 1.4, 0.3]} ink={0} />
      </group>
    </Pop>
  );
};

// ---- Warning sign: amber triangle with "!" on a post; it flashes on `at` ----
export const WarningSign: React.FC<Common & { mark?: string; color?: string }> = ({ mark = "!", color = CLOTH.amber, ...c }) => {
  const frame = useCurrentFrame();
  const f = burst(frame, c.at, 10);
  const pulse = 1 + f * 0.1;
  return (
    <Pop {...c}>
      <Block size={[0.06, 0.8, 0.04]} color="#a5aab3" position={[0, 0.4, -0.06]} />
      {/* A three-sided cylinder facing the camera is the triangle; rotation -π/2 puts a point on top */}
      <group position={[0, 1.05, 0]} scale={pulse}>
        {f > 0 && (
          <mesh position={[0, 0, -0.06]}>
            <circleGeometry args={[0.5, 40]} />
            <meshBasicMaterial color="#ffd27a" transparent opacity={0.6 * f} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
        <Cyl r={0.4} h={0.05} color={DARK} rotation={[-Math.PI / 2, 0, 0]} seg={3} ink={0.01} />
        <Cyl r={0.32} h={0.06} color={color} position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} seg={3} ink={0} />
        <PropLabel text={mark} w={0.22} h={0.26} color={INK} position={[0, -0.04, 0.035]} />
      </group>
    </Pop>
  );
};

// ---- kit/props/Signals.tsx ----
// Batch 3 of the general props: messages, time and status — waiting, mail, surprises,
// announcing, alerts, right/wrong, charge level, writing things down. Same contract:
// `at` is the word's frame, the prop pops in and its own moment ends on it, then it holds.

// 0 → 1 between two frames, clamped; 1 when there is no `at`.
export const span = (frame: number, from: number | undefined, to: number | undefined, easing = easeOut) =>
  from === undefined || to === undefined ? 1 : interpolate(frame, [from, to], [0, 1], { easing, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

// Flat stroke from p to q in the xy plane, drawn up to fraction t.
export const Stroke: React.FC<{ p: [number, number]; q: [number, number]; t: number; w: number; color: string; z?: number; ink?: number }> = ({ p, q, t, w, color, z = 0, ink = 0 }) => {
  if (t <= 0.02) return null;
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const len = Math.hypot(dx, dy) * t;
  return <Block size={[len + w * 0.6, w, 0.02]} color={color} position={[p[0] + (dx * t) / 2, p[1] + (dy * t) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx)]} ink={ink} />;
};

// See-through glass: unlit and pale so the sand inside always shows.
const Glass: React.FC<{ r: number; rTop: number; h: number; position: V3 }> = ({ r, rTop, h, position }) => (
  <mesh position={position}>
    <cylinderGeometry args={[rTop, r, h, 28, 1, true]} />
    <meshBasicMaterial color="#dff1ff" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
  </mesh>
);

// ---- Hourglass: flips over, landing on `at`; then the sand runs down for four seconds ----
export const Hourglass: React.FC<Common & { sand?: string }> = ({ sand = CLOTH.amber, ...c }) => {
  const frame = useCurrentFrame();
  const flip = span(frame, c.at === undefined ? undefined : c.at - 8, c.at, easeInOut);
  const flipped = c.at === undefined || frame >= c.at;
  const f = c.at === undefined ? 0.35 : Math.min(1, Math.max(0, (frame - c.at) / 120));
  const L = 0.9 * (1 - f); // sand left in the top bulb
  const pile = 0.04 + 0.16 * f; // sand heaped in the bottom bulb
  const wood = "#9a6a3e";
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      <group position={[0, 0.33, 0]} rotation={[0, 0, flipped ? 0 : flip * Math.PI]}>
        <group position={[0, -0.33, 0]}>
          <Cyl r={0.22} h={0.06} color={wood} position={[0, 0.03, 0]} seg={28} ink={0.012} />
          <Cyl r={0.22} h={0.06} color={wood} position={[0, 0.63, 0]} seg={28} ink={0.012} />
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
            return <Cyl key={i} r={0.016} h={0.54} color={wood} position={[Math.cos(a) * 0.19, 0.33, Math.sin(a) * 0.19]} ink={0.006} />;
          })}
          {/* Before the flip the sand sits in the bottom bulb and turns with the glass */}
          {!flipped && <Cyl r={0.15} rTop={0.065} h={0.2} color={sand} position={[0, 0.16, 0]} seg={28} ink={0.006} />}
          <Glass r={0.17} rTop={0.03} h={0.27} position={[0, 0.195, 0]} />
          <Glass r={0.03} rTop={0.17} h={0.27} position={[0, 0.465, 0]} />
        </group>
      </group>
      {flipped && (
        <>
          {L > 0.03 && <Cyl r={0.026} rTop={(0.03 + 0.14 * L) * 0.88} h={0.27 * L} color={sand} position={[0, 0.33 + 0.135 * L, 0]} seg={28} ink={0.006} />}
          <Cyl r={0.15} rTop={0.02} h={pile} color={sand} position={[0, 0.06 + pile / 2, 0]} seg={28} ink={0.006} />
          {f < 1 && <Cyl r={0.009} h={0.27 - pile} color={sand} position={[0, 0.06 + pile + (0.27 - pile) / 2, 0]} ink={0} />}
        </>
      )}
    </Pop>
  );
};

// ---- Envelope: flap swings open, then the letter rises out, landing on `at` ----
export const Envelope: React.FC<Common & { text?: string; color?: string }> = ({ text = "HI!", color = "#f4e0ae", ...c }) => {
  const frame = useCurrentFrame();
  const open = span(frame, c.at === undefined ? undefined : c.at - 12, c.at === undefined ? undefined : c.at - 6);
  const rise = span(frame, c.at === undefined ? undefined : c.at - 6, c.at);
  const flap = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.3, 0);
    s.lineTo(0.3, 0);
    s.lineTo(0, -0.22);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
  }, []);
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 12}>
      {/* Letter, inside the envelope and rising out of its top */}
      <group position={[0, 0.2 + rise * 0.22, 0]}>
        <Block size={[0.5, 0.34, 0.01]} color={PAPER} ink={0.008} />
        {text && <PropLabel text={text} w={0.3} h={0.12} color={CLOTH.violet} position={[0, 0.07, 0.006]} />}
        {[-0.05, -0.1].map((y) => (
          <Block key={y} size={[0.32, 0.018, 0.004]} color="#c9c3d6" position={[0, y, 0.007]} ink={0} />
        ))}
      </group>
      {/* Front and back panels, so the letter is hidden until it rises */}
      <Block size={[0.6, 0.4, 0.012]} color={color} position={[0, 0.2, 0.016]} ink={0.012} />
      <Block size={[0.6, 0.4, 0.012]} color={color} position={[0, 0.2, -0.016]} ink={0.012} />
      <Stroke p={[-0.29, 0.39]} q={[0, 0.2]} t={1} w={0.012} color="#c9a865" z={0.023} />
      <Stroke p={[0.29, 0.39]} q={[0, 0.2]} t={1} w={0.012} color="#c9a865" z={0.023} />
      {/* Flap hinged on the top edge: folded down over the front, swings back to open */}
      <group position={[0, 0.4, 0.024]} rotation={[-open * Math.PI * 1.15, 0, 0]}>
        <Inked geometry={flap} color="#e8cf8f" ink={0.01} />
        <Cyl r={0.05} h={0.02} color={CLOTH.red} position={[0, -0.17, 0.012]} rotation={[Math.PI / 2, 0, 0]} ink={0.008} />
      </group>
    </Pop>
  );
};

// ---- GiftBox: lid pops off on `at` with a burst of confetti ----
export const GiftBox: React.FC<Common & { color?: string; ribbon?: string }> = ({ color = CLOTH.violet, ribbon = GOLD, ...c }) => {
  const frame = useCurrentFrame();
  const lift = span(frame, c.at === undefined ? undefined : c.at - 5, c.at);
  const b = burst(frame, c.at, 14);
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      <Block size={[0.44, 0.4, 0.44]} color={color} position={[0, 0.2, 0]} ink={0.014} />
      <Block size={[0.08, 0.402, 0.446]} color={ribbon} position={[0, 0.2, 0]} ink={0} />
      <Block size={[0.446, 0.402, 0.08]} color={ribbon} position={[0, 0.2, 0]} ink={0} />
      <group position={[lift * 0.16, 0.45 + lift * 0.32, 0]} rotation={[0, 0, -lift * 0.55]}>
        <Block size={[0.5, 0.1, 0.5]} color={color} ink={0.014} />
        <Block size={[0.08, 0.102, 0.506]} color={ribbon} ink={0} />
        <Block size={[0.506, 0.102, 0.08]} color={ribbon} ink={0} />
        {/* Bow */}
        <Ball r={0.07} scale={[1.4, 0.8, 0.6]} color={ribbon} position={[-0.08, 0.09, 0]} ink={0.01} />
        <Ball r={0.07} scale={[1.4, 0.8, 0.6]} color={ribbon} position={[0.08, 0.09, 0]} ink={0.01} />
        <Ball r={0.035} color={GOLD_DARK} position={[0, 0.08, 0.02]} ink={0.008} />
      </group>
      {b > 0 &&
        Array.from({ length: 10 }, (_, i) => {
          const a = 0.35 + (i / 9) * (Math.PI - 0.7);
          const r = 0.18 + (1 - b) * 0.42;
          const cols = [CLOTH.amber, CLOTH.green, CLOTH.red, CLOTH.blue, "#ffcf1f"];
          return (
            <group key={i} position={[Math.cos(a) * r, 0.42 + Math.sin(a) * r * 1.1, 0.12]} rotation={[0, 0, hash(i) * 6 + (1 - b) * 4]} scale={0.4 + b * 0.6}>
              <Block size={[0.07, 0.035, 0.01]} color={cols[i % cols.length]} ink={0} />
            </group>
          );
        })}
    </Pop>
  );
};

// ---- Megaphone: three sound arcs burst out of the mouth, the last one on `at` ----
export const Megaphone: React.FC<Common & { color?: string }> = ({ color = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  const kick = c.at === undefined ? 0 : burst(frame, c.at - 6, 6) * 0.06;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      <group position={[-0.04 - kick, 0.3, 0]} rotation={[0, 0, 0.15]}>
        <Cyl r={0.07} rTop={0.2} h={0.42} color={color} position={[0, 0, 0]} rotation={[0, 0, -Math.PI / 2]} seg={28} ink={0.012} />
        <Ring r={0.2} tube={0.025} color={PAPER} position={[0.21, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        <Cyl r={0.17} h={0.01} color={DARK} position={[0.205, 0, 0]} rotation={[0, 0, -Math.PI / 2]} seg={28} ink={0} />
        <Cyl r={0.08} h={0.08} color={DARK} position={[-0.24, 0, 0]} rotation={[0, 0, -Math.PI / 2]} ink={0.01} />
        <Block size={[0.06, 0.2, 0.06]} color={DARK} position={[-0.08, -0.15, 0]} rotation={[0, 0, -0.25]} ink={0.01} />
        {[0, 1, 2].map((i) => {
          const s = c.at === undefined ? 1 : span(frame, c.at - 9 + i * 3, c.at - 6 + i * 3);
          if (s <= 0.01) return null;
          return <Ring key={i} r={(0.12 + i * 0.1) * (0.6 + 0.4 * s)} tube={0.022} arc={1.3} color={CLOTH.amber} position={[0.3, 0, 0]} rotation={[0, 0, -0.65]} ink={0.008} />;
        })}
      </group>
    </Pop>
  );
};

// ---- Bell: swings and settles, then a red badge with a number pops on `at` ----
export const Bell: React.FC<Common & { count?: string; color?: string }> = ({ count = "3", color = GOLD, ...c }) => {
  const frame = useCurrentFrame();
  const t = span(frame, c.at === undefined ? undefined : c.at - 14, c.at, (x) => x);
  const swing = c.at === undefined ? 0 : Math.sin(t * Math.PI * 4) * 0.45 * (1 - t);
  const badge = c.at === undefined ? 1 : interpolate(frame, [c.at - 4, c.at - 1, c.at], [0, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 14}>
      <group position={[0, 0.62, 0]} rotation={[0, 0, swing]}>
        <group position={[0, -0.62, 0]}>
          <Ball r={0.05} color={GOLD_DARK} position={[0, 0.6, 0]} ink={0.01} />
          <Ball r={0.13} scale={[1, 0.85, 1]} color={color} position={[0, 0.44, 0]} ink={0.012} />
          <Cyl r={0.25} rTop={0.13} h={0.3} color={color} position={[0, 0.25, 0]} seg={32} ink={0.012} />
          <Cyl r={0.28} h={0.05} color={GOLD_DARK} position={[0, 0.1, 0]} seg={32} ink={0.012} />
          <Ball r={0.06} color={GOLD_DARK} position={[0, 0.04, 0]} ink={0.01} />
        </group>
      </group>
      {badge > 0.01 && (
        <group position={[0.2, 0.52, 0.22]} scale={badge}>
          <Cyl r={0.1} h={0.03} color={CLOTH.red} rotation={[Math.PI / 2, 0, 0]} seg={28} ink={0.01} />
          <PropLabel text={count} w={0.14} h={0.14} color="#ffffff" position={[0, 0, 0.017]} />
        </group>
      )}
    </Pop>
  );
};

// ---- CheckMark: a tick draws in on a green badge, landing on `at`; `wrong` makes a red X ----
export const CheckMark: React.FC<Common & { wrong?: boolean }> = ({ wrong = false, ...c }) => {
  const frame = useCurrentFrame();
  const s1 = span(frame, c.at === undefined ? undefined : c.at - 8, c.at === undefined ? undefined : c.at - 4, (x) => x);
  const s2 = span(frame, c.at === undefined ? undefined : c.at - 4, c.at, easeOut);
  const col = wrong ? CLOTH.red : CLOTH.green;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 8}>
      <Block size={[0.3, 0.05, 0.16]} color={DARK} position={[0, 0.025, 0]} ink={0.01} />
      <Block size={[0.05, 0.14, 0.05]} color={DARK} position={[0, 0.12, 0]} ink={0.01} />
      <group position={[0, 0.48, 0]}>
        <Cyl r={0.3} h={0.06} color={col} rotation={[Math.PI / 2, 0, 0]} seg={40} ink={0.014} />
        {wrong ? (
          <>
            <Stroke p={[-0.13, 0.13]} q={[0.13, -0.13]} t={s1} w={0.07} color="#ffffff" z={0.035} />
            <Stroke p={[0.13, 0.13]} q={[-0.13, -0.13]} t={s2} w={0.07} color="#ffffff" z={0.035} />
          </>
        ) : (
          <>
            <Stroke p={[-0.14, 0.01]} q={[-0.04, -0.1]} t={s1} w={0.07} color="#ffffff" z={0.035} />
            <Stroke p={[-0.04, -0.1]} q={[0.16, 0.13]} t={s2} w={0.07} color="#ffffff" z={0.035} />
          </>
        )}
      </group>
    </Pop>
  );
};

// ---- Battery: bars fill one by one, the last one on `at`; colour goes red → amber → green ----
export const Battery: React.FC<Common & { level?: number }> = ({ level = 4, ...c }) => {
  const frame = useCurrentFrame();
  const shown = Array.from({ length: 4 }, (_, i) => (i >= level ? 0 : c.at === undefined ? 1 : span(frame, c.at - (level - 1 - i) * 4 - 3, c.at - (level - 1 - i) * 4)));
  const filled = shown.filter((s) => s > 0.5).length;
  const col = filled <= 1 ? CLOTH.red : filled === 2 ? CLOTH.amber : CLOTH.green;
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - level * 4 - 2}>
      <Block size={[0.36, 0.6, 0.14]} color={DARK} position={[0, 0.3, 0]} ink={0.012} />
      <Block size={[0.14, 0.05, 0.08]} color={DARK} position={[0, 0.625, 0]} ink={0.01} />
      <Block size={[0.28, 0.52, 0.01]} color="#e9e4f5" position={[0, 0.3, 0.071]} ink={0} />
      {shown.map((s, i) =>
        s > 0.01 ? (
          <group key={i} position={[0, 0.115 + i * 0.123, 0.08]} scale={[1, s, 1]}>
            <Block size={[0.24, 0.1, 0.012]} color={col} ink={0} />
          </group>
        ) : null,
      )}
    </Pop>
  );
};

// ---- Clipboard: a pencil writes a line across the page, finishing on `at` ----
export const Clipboard: React.FC<Common & { title?: string }> = ({ title = "PLAN", ...c }) => {
  const frame = useCurrentFrame();
  const t = span(frame, c.at === undefined ? undefined : c.at - 14, c.at, (x) => x);
  const N = 16;
  const pt = (k: number): [number, number] => {
    const x = -0.14 + (k / N) * 0.28;
    return [x, -0.12 + Math.sin(k * 1.3) * 0.025];
  };
  const head = t * N;
  const k0 = Math.min(N - 1, Math.floor(head));
  const tip = (() => {
    const [ax, ay] = pt(k0);
    const [bx, by] = pt(k0 + 1);
    const u = head - k0;
    return [ax + (bx - ax) * u, ay + (by - ay) * u] as [number, number];
  })();
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 14}>
      <group position={[0, 0.34, 0]}>
        <Block size={[0.44, 0.6, 0.03]} color="#9a6a3e" ink={0.012} />
        <Block size={[0.38, 0.5, 0.008]} color={PAPER} position={[0, -0.02, 0.019]} ink={0} />
        <Block size={[0.16, 0.07, 0.04]} color="#b8bcc8" position={[0, 0.29, 0.02]} ink={0.008} />
        {title && <PropLabel text={title} w={0.26} h={0.08} color={DARK} position={[0, 0.15, 0.024]} />}
        {[0.06, 0.0, -0.06].map((y) => (
          <Block key={y} size={[0.28, 0.016, 0.004]} color="#c9c3d6" position={[0, y, 0.024]} ink={0} />
        ))}
        {/* The written line, segment by segment */}
        {Array.from({ length: N }, (_, k) => (
          <Stroke key={k} p={pt(k)} q={pt(k + 1)} t={Math.min(1, Math.max(0, head - k))} w={0.018} color={CLOTH.blue} z={0.026} />
        ))}
        {/* Pencil, its tip on the end of the line */}
        <group position={[tip[0], tip[1], 0.03]} rotation={[0.5, 0, -0.45]}>
          <Cyl r={0.001} rTop={0.012} h={0.025} color={DARK} position={[0, 0.0125, 0]} ink={0} />
          <Cyl r={0.012} rTop={0.03} h={0.05} color="#e8c49a" position={[0, 0.05, 0]} ink={0.006} />
          <Cyl r={0.03} h={0.3} color={GOLD} position={[0, 0.225, 0]} seg={6} ink={0.008} />
          <Cyl r={0.031} h={0.03} color="#b8bcc8" position={[0, 0.39, 0]} ink={0.006} />
          <Cyl r={0.03} h={0.04} color="#f28da0" position={[0, 0.425, 0]} ink={0.006} />
        </group>
      </group>
    </Pop>
  );
};

// ---- kit/props/Actions.tsx ----
// Batch 5, the last of the general props: thinking, pulling in, and hitting home.
// Same contract: `at` is the word's frame, the prop pops in and its own moment ends on it,
// then it holds.

const actBefore = (at: number | undefined, n: number) => (at === undefined ? undefined : at - n);
const easeIn = (x: number) => x * x;

// Gold sparks shooting out from a centre while `b` runs 1 → 0.
const Sparks: React.FC<{ b: number; n: number; r: number; len: number; c: [number, number]; z?: number; from?: number; to?: number }> = ({ b, n, r, len, c, z = 0.05, from = 0, to = Math.PI * 2 }) => {
  if (b <= 0) return null;
  const out = r + (1 - b) * len * 0.8;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = from + ((to - from) * (i + (to - from < 6 ? 0 : 0.5))) / (to - from < 6 ? n - 1 : n);
        const p: [number, number] = [c[0] + Math.cos(a) * out, c[1] + Math.sin(a) * out];
        const q: [number, number] = [p[0] + Math.cos(a) * len * b, p[1] + Math.sin(a) * len * b];
        return <Stroke key={i} p={p} q={q} t={1} w={0.03} color={GOLD} z={z} />;
      })}
    </>
  );
};

// ---- Brain: a glow builds behind it, then it pulses and sparks fly on `at` ----
const LUMPS: [number, number, number, number][] = [
  [0.1, 0.12, 0.08, 0.09], [0.17, 0.03, 0.03, 0.08], [0.08, -0.03, 0.1, 0.08], [0.14, 0.15, -0.06, 0.09],
  [0.06, 0.2, 0.01, 0.08], [0.19, 0.09, -0.1, 0.08], [0.1, 0.0, -0.12, 0.08], [0.04, 0.09, 0.14, 0.07],
];
export const Brain: React.FC<Common & { color?: string }> = ({ color = "#f29bb5", ...c }) => {
  const frame = useCurrentFrame();
  const glow = span(frame, actBefore(c.at, 10), c.at);
  const b = burst(frame, c.at, 10);
  const pulse = 1 + 0.12 * b;
  return (
    <Pop {...c}>
      <Cyl r={0.15} rTop={0.12} h={0.1} color={DARK} position={[0, 0.05, 0]} seg={28} ink={0.012} />
      <Cyl r={0.04} h={0.1} color="#d97a95" position={[0, 0.14, 0]} ink={0.008} />
      <mesh position={[0, 0.36, -0.2]}>
        <circleGeometry args={[0.36 + b * 0.08, 40]} />
        <meshBasicMaterial color="#fff0a0" transparent opacity={glow * 0.5 + b * 0.3} depthWrite={false} toneMapped={false} />
      </mesh>
      <group position={[0, 0.3, 0]} scale={pulse}>
        {[1, -1].map((s) => (
          <group key={s}>
            <Ball r={0.17} scale={[0.75, 0.8, 1]} color={color} position={[s * 0.1, 0.08, 0]} ink={0.012} />
            {LUMPS.map(([x, y, z, r], i) => (
              <Ball key={i} r={r} color={i % 2 ? color : "#e7849f"} position={[s * x, y, z]} ink={0.008} />
            ))}
          </group>
        ))}
        {/* the seam between the halves */}
        <Block size={[0.012, 0.26, 0.2]} color="#c0607c" position={[0, 0.1, 0.06]} ink={0} />
      </group>
      <Sparks b={b} n={8} r={0.32} len={0.14} c={[0, 0.38]} z={0.1} />
    </Pop>
  );
};

// ---- Magnet: steel balls fly in and snap onto its tips, the last on `at` ----
const ACT_STEEL: { from: V3; to: V3 }[] = [
  { from: [0.75, 0.04, 0.08], to: [0.265, 0.2, 0] },
  { from: [0.9, 0.04, -0.06], to: [0.265, 0.44, 0] },
  { from: [0.62, 0.04, 0.14], to: [0.355, 0.2, 0] },
];
export const Magnet: React.FC<Common & { color?: string }> = ({ color = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  const b = burst(frame, c.at, 10);
  const R = 0.12;
  return (
    <Pop {...c}>
      <Block size={[0.34, 0.04, 0.22]} color={DARK} position={[-0.05, 0.02, 0]} ink={0.012} />
      <Block size={[0.06, 0.2, 0.06]} color="#4a5068" position={[-0.12, 0.12, 0]} ink={0.008} />
      {/* built opening up, then turned so the open end faces +x */}
      <group position={[0, 0.32, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <Ring r={R} tube={0.05} arc={Math.PI} color={color} rotation={[0, 0, Math.PI]} />
        {[1, -1].map((s) => (
          <group key={s}>
            <Cyl r={0.05} h={0.16} color={color} position={[s * R, 0.08, 0]} ink={0.012} />
            <Cyl r={0.052} h={0.06} color="#c9ccd4" position={[s * R, 0.19, 0]} ink={0.012} />
          </group>
        ))}
      </group>
      {ACT_STEEL.map((p, i) => {
        const u = span(frame, actBefore(c.at, 14 - i * 2), actBefore(c.at, 4 - i * 2), easeIn);
        const x = p.from[0] + (p.to[0] - p.from[0]) * u;
        const y = p.from[1] + (p.to[1] - p.from[1]) * u + Math.sin(u * Math.PI) * 0.08;
        const z = p.from[2] + (p.to[2] - p.from[2]) * u;
        return <Ball key={i} r={0.045} color="#9aa0ad" position={[x, y, z]} ink={0.008} />;
      })}
      <Sparks b={b} n={5} r={0.1} len={0.1} c={[0.24, 0.32]} from={-1.1} to={1.1} />
    </Pop>
  );
};

// ---- Hammer: winds up and strikes, driving the nail home on `at` ----
export const Hammer: React.FC<Common & { color?: string }> = ({ color = "#9a6a3e", ...c }) => {
  const frame = useCurrentFrame();
  const wind = span(frame, actBefore(c.at, 14), actBefore(c.at, 5), easeInOut);
  const strike = span(frame, actBefore(c.at, 4), c.at, easeIn);
  const b = burst(frame, c.at, 8);
  const L = 0.42;
  // hinged at the hand: 0 = flat on the nail, negative = raised
  const angle = -0.3 * (1 - wind) - 1.1 * wind * (1 - strike) - 0.15 * Math.sin(Math.PI * (1 - b)) * (b > 0 ? 1 : 0);
  const sink = strike;
  const nailX = -0.05;
  const top = 0.14;
  const stick = 0.1 - sink * 0.08;
  return (
    <Pop {...c}>
      <Block size={[0.5, top, 0.3]} color="#d9a066" position={[0, top / 2, 0]} ink={0.012} />
      <Cyl r={0.012} h={stick} color="#9aa0ad" position={[nailX, top + stick / 2, 0]} ink={0.006} />
      <Cyl r={0.03} h={0.014} color="#9aa0ad" position={[nailX, top + stick, 0]} ink={0.006} />
      <group position={[nailX + L, top + 0.02 + 0.11, 0]} rotation={[0, 0, angle]}>
        <Block size={[L, 0.045, 0.045]} color={color} position={[-L / 2, 0, 0]} ink={0.01} />
        <Block size={[0.12, 0.055, 0.055]} color={DARK} position={[-0.06, 0, 0]} ink={0.01} />
        <Block size={[0.09, 0.22, 0.1]} color="#6c7280" position={[-L, 0, 0]} ink={0.012} />
      </group>
      <Sparks b={b} n={5} r={0.08} len={0.12} c={[nailX, top + 0.02]} z={0.16} from={0.3} to={Math.PI - 0.3} />
    </Pop>
  );
};

// ---- kit/props/Power.tsx ----
// Batch 4: electricity — fuel, fire, boiler, steam, turbine, generator, transformer, pylons and
// wires, cooling tower, chimney, condenser, and the things that use power (TV, fan).
// Same contract: `at` is the word's frame, the prop pops in and its moment lands ON `at`, then holds
// (spinning and steaming things keep turning, which is their hold).

const PWR_STEEL = "#9aa3ad";
const PWR_STEEL_DARK = "#6c7580";
const COPPER = "#d8823a";
const PWR_CONCRETE = "#d9d3c6";
const SPARK = "#ffe14d";

// A thin rod from p to q (any direction).
export const Beam: React.FC<{ p: V3; q: V3; r?: number; color?: string; ink?: number }> = ({ p, q, r = 0.03, color = PWR_STEEL_DARK, ink = 0.008 }) => {
  const a = new THREE.Vector3(...p);
  const b = new THREE.Vector3(...q);
  const d = b.clone().sub(a);
  const len = d.length();
  if (len < 1e-4) return null;
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const e = new THREE.Euler().setFromQuaternion(quat);
  const mid = a.add(b).multiplyScalar(0.5);
  return <Cyl r={r} h={len} color={color} position={[mid.x, mid.y, mid.z]} rotation={[e.x, e.y, e.z]} seg={8} ink={ink} />;
};

// Spin angle that ramps from rest up to `speed` rad/frame over `ramp` frames after `at`.
// Without `at` it simply turns at `speed`.
export const spinAngle = (frame: number, at: number | undefined, speed: number, ramp = 30) => {
  if (at === undefined) return frame * speed;
  const t = frame - at;
  if (t <= 0) return 0;
  if (t < ramp) return (speed * t * t) / (2 * ramp);
  return speed * (ramp / 2 + (t - ramp));
};

// ---- Puffs: steam or smoke rising in a loop from `origin` along `dir`, from frame `start` ----
export const Puffs: React.FC<{ origin?: V3; dir?: V3; len?: number; count?: number; period?: number; size?: number; color?: string; start?: number; opacity?: number }> = ({
  origin = [0, 0, 0],
  dir = [0, 1, 0],
  len = 1.4,
  count = 6,
  period = 40,
  size = 0.25,
  color = "#ffffff",
  start,
  opacity = 0.85,
}) => {
  const frame = useCurrentFrame();
  const t0 = start ?? -10000;
  if (frame < t0) return null;
  return (
    <group position={origin}>
      {Array.from({ length: count }, (_, i) => {
        const age = (frame - t0) / period - i / count;
        if (age < 0) return null;
        const ph = age - Math.floor(age);
        const wob = Math.sin((i + Math.floor(age)) * 2.3) * 0.15 * ph;
        const s = size * (0.45 + 1.1 * ph);
        return (
          <mesh key={i} position={[dir[0] * len * ph + wob, dir[1] * len * ph, dir[2] * len * ph]} scale={[s, s, s]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshBasicMaterial color={color} transparent opacity={opacity * Math.min(1, ph * 6) * (1 - ph)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- PowerGlow disc: the kit's way to make something look lit (toon shading dulls pale colours) ----
const PowerGlow: React.FC<{ r: number; color?: string; opacity?: number; position?: V3 }> = ({ r, color = "#fff0a0", opacity = 0.6, position }) => (
  <mesh position={position}>
    <circleGeometry args={[r, 32]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
  </mesh>
);

// ---- Zap: a zig-zag lightning bolt that strikes on `at` with a flash ----
export const Zap: React.FC<Common & { color?: string }> = ({ color = SPARK, ...c }) => {
  const frame = useCurrentFrame();
  const f = burst(frame, c.at, 10);
  const pts: [number, number][] = [[0.12, 0.9], [-0.1, 0.5], [0.08, 0.45], [-0.14, 0]];
  return (
    <Pop {...c}>
      <PowerGlow r={0.5 + f * 0.25} opacity={0.25 + f * 0.4} position={[0, 0.45, -0.05]} />
      {pts.slice(1).map((q, i) => {
        const p = pts[i];
        const dx = q[0] - p[0];
        const dy = q[1] - p[1];
        return <Block key={i} size={[0.1, Math.hypot(dx, dy) + 0.06, 0.05]} color={color} position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]} ink={0.012} />;
      })}
    </Pop>
  );
};

// ---- CoalPile: black lumps tumble onto a heap, the last landing on `at` ----
export const CoalPile: React.FC<Common & { lumps?: number }> = ({ lumps = 14, ...c }) => {
  const frame = useCurrentFrame();
  const spots = useMemo(
    () =>
      Array.from({ length: lumps }, (_, i) => {
        const ring = i < 7 ? 0 : i < 12 ? 1 : 2;
        const a = i * 2.4;
        const rad = [0.32, 0.18, 0][ring];
        return [Math.cos(a) * rad, 0.09 + ring * 0.13, Math.sin(a) * rad * 0.8, 0.11 + hash(i) * 0.04] as const;
      }),
    [lumps],
  );
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - lumps * 2}>
      {spots.map(([x, y, z, r], i) => {
        const land = c.at === undefined ? -Infinity : c.at - (lumps - 1 - i) * 2;
        if (frame < land - 5) return null;
        const drop = interpolate(frame, [land - 5, land], [0.6, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return <Ball key={i} r={r} color={i % 3 ? "#2a2b31" : "#3b3d46"} position={[x, y + drop, z]} scale={[1.1, 0.8, 1]} ink={0.012} />;
      })}
    </Pop>
  );
};

// ---- Fire: flickering flames that flare up on `at` ----
export const Fire: React.FC<Common & { size?: number }> = ({ size = 1, ...c }) => {
  const frame = useCurrentFrame();
  const grow = moment(frame, c.at, 10);
  const flare = burst(frame, c.at, 14);
  const flames: [number, number, number, string][] = [
    [0, 0.62, 0.2, CLOTH.red],
    [-0.16, 0.42, 0.14, CLOTH.red],
    [0.17, 0.46, 0.14, CLOTH.red],
    [-0.05, 0.42, 0.14, CLOTH.amber],
    [0.08, 0.36, 0.12, CLOTH.amber],
    [0.0, 0.24, 0.09, SPARK],
  ];
  return (
    <Pop {...c}>
      <PowerGlow r={0.55 * size * (0.5 + 0.5 * grow) + flare * 0.15} color="#ffb347" opacity={0.35 * grow + flare * 0.3} position={[0, 0.3 * size, -0.2]} />
      {[-0.18, 0, 0.18].map((x, i) => (
        <Ball key={i} r={0.1} color={grow > 0.5 ? "#7a2a1a" : "#2a2b31"} position={[x * size, 0.06, (i - 1) * 0.04]} scale={[1.2, 0.7, 1]} ink={0.01} />
      ))}
      {flames.map(([x, h, r, col], i) => {
        const fl = 1 + 0.18 * Math.sin(frame * 0.7 + i * 1.9) + 0.08 * Math.sin(frame * 1.3 + i);
        const hh = h * size * grow * fl * (1 + flare * 0.4);
        if (hh < 0.02) return null;
        return <Cyl key={i} r={r * size} rTop={0.005} h={hh} color={col} position={[x * size, 0.08 + hh / 2, i >= 3 ? 0.06 : 0]} seg={10} ink={0.01} />;
      })}
    </Pop>
  );
};

// ---- Boiler: a tall tank over a fire; through its round window the water starts boiling on `at`,
// and steam jets from the pipe on top ----
export const Boiler: React.FC<Common & { fire?: boolean; steam?: boolean }> = ({ fire = true, steam = true, ...c }) => {
  const frame = useCurrentFrame();
  const on = c.at === undefined || frame >= c.at - 8;
  const heat = c.at === undefined ? 1 : interpolate(frame, [c.at - 8, c.at + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const water = new THREE.Color("#2a86c9").lerp(new THREE.Color("#8fd0ff"), heat).getStyle();
  return (
    <Pop {...c}>
      {/* Brick firebox */}
      <Block size={[1.2, 0.5, 0.9]} color="#a5543a" position={[0, 0.25, 0]} ink={0.015} />
      <Block size={[0.6, 0.3, 0.02]} color="#1d1a24" position={[0, 0.22, 0.455]} ink={0} />
      {fire && <Fire at={c.at === undefined ? undefined : c.at - 8} position={[0, 0.08, 0.32]} scale={0.55} />}
      {/* Tank */}
      <Cyl r={0.48} h={1.3} color={PWR_STEEL} position={[0, 1.15, 0]} seg={32} ink={0.015} />
      <Ball r={0.48} color={PWR_STEEL} position={[0, 1.8, 0]} scale={[1, 0.45, 1]} ink={0.015} />
      {[0.62, 1.15, 1.68].map((y) => (
        <Cyl key={y} r={0.5} h={0.04} color={PWR_STEEL_DARK} position={[0, y, 0]} seg={32} ink={0} />
      ))}
      {/* Window into the water */}
      <group position={[0, 1.15, 0.49]}>
        <mesh>
          <circleGeometry args={[0.26, 32]} />
          <meshBasicMaterial color={DARK} />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <circleGeometry args={[0.22, 32]} />
          <meshBasicMaterial color={water} toneMapped={false} />
        </mesh>
        {on &&
          Array.from({ length: 9 }, (_, i) => {
            const ph = ((frame * (0.03 + 0.02 * heat) + i / 9) % 1 + 1) % 1;
            const x = (hash(i + 3) - 0.5) * 0.3;
            const y = -0.2 + ph * 0.4;
            if (Math.hypot(x, y) > 0.2) return null;
            return (
              <mesh key={i} position={[x, y, 0.01]}>
                <circleGeometry args={[0.018 + 0.02 * hash(i), 12]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.9 * heat} />
              </mesh>
            );
          })}
      </group>
      {/* Steam pipe out of the top, bending toward +x */}
      <Cyl r={0.07} h={0.5} color={PWR_STEEL_DARK} position={[0, 2.1, 0]} ink={0.01} />
      <Cyl r={0.07} h={0.5} color={PWR_STEEL_DARK} position={[0.22, 2.35, 0]} rotation={[0, 0, Math.PI / 2]} ink={0.01} />
      {steam && <Puffs origin={[0.5, 2.35, 0]} dir={[1, 0.35, 0]} len={1.2} size={0.16} period={22} start={c.at} />}
    </Pop>
  );
};

// ---- Turbine: a fan of curved blades in a ring that spins up from `at` (or `spinAt`, when it should
// arrive first and start turning later). Faces +z ----
export const Turbine: React.FC<Common & { blades?: number; speed?: number; steam?: boolean; spinAt?: number }> = ({ blades = 14, speed = 0.35, steam = false, spinAt, ...c }) => {
  const frame = useCurrentFrame();
  const go = spinAt ?? c.at;
  const a = spinAngle(frame, go, speed);
  return (
    <Pop {...c}>
      {/* Stand */}
      <Block size={[0.9, 0.5, 0.5]} color={PWR_STEEL_DARK} position={[0, 0.25, -0.05]} ink={0.015} />
      <group position={[0, 1.15, 0]}>
        <Ring r={0.72} tube={0.07} color={CLOTH.teal} />
        <Cyl r={0.8} h={0.2} color={PWR_STEEL} position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]} seg={40} ink={0.015} />
        <group rotation={[0, 0, -a]}>
          {Array.from({ length: blades }, (_, i) => {
            const t = (i / blades) * Math.PI * 2;
            return (
              <group key={i} rotation={[0, 0, t]}>
                <Block size={[0.13, 0.52, 0.02]} color={i % 2 ? "#e6ebef" : "#c9d2da"} position={[0, 0.38, 0.02]} rotation={[0, 0.55, 0]} ink={0.008} />
              </group>
            );
          })}
          <Ball r={0.15} color={CLOTH.amber} position={[0, 0, 0.05]} scale={[1, 1, 0.6]} ink={0.012} />
          <Block size={[0.04, 0.16, 0.02]} color={DARK} position={[0, 0.0, 0.14]} ink={0} />
        </group>
      </group>
      {steam && <Puffs origin={[-1.35, 1.35, 0.15]} dir={[1, -0.15, 0]} len={0.85} size={0.13} period={14} count={7} start={go === undefined ? undefined : go - 10} />}
    </Pop>
  );
};

// ---- Generator: a cut-away drum; inside, a red/blue magnet spins inside copper coils. On `at` it
// starts turning and sparks jump from the coil. Faces +z ----
export const Generator: React.FC<Common & { speed?: number; shaft?: boolean; spinAt?: number }> = ({ speed = 0.3, shaft = true, spinAt, ...c }) => {
  const frame = useCurrentFrame();
  const go = spinAt ?? c.at;
  const a = spinAngle(frame, go, speed);
  const live = go === undefined || frame >= go + 6;
  const f = burst(frame, go === undefined ? undefined : go + 6, 14);
  return (
    <Pop {...c}>
      <Block size={[1.1, 0.4, 0.7]} color={PWR_STEEL_DARK} position={[0, 0.2, -0.05]} ink={0.015} />
      <group position={[0, 1.05, 0]}>
        {/* Drum, back plate and rim */}
        <Cyl r={0.7} h={0.4} color={CLOTH.blue} position={[0, 0, -0.25]} rotation={[Math.PI / 2, 0, 0]} seg={40} ink={0.015} />
        <Ring r={0.66} tube={0.05} color="#2c5fb0" position={[0, 0, -0.04]} />
        {/* Copper coils: a ring of windings round the inside */}
        {Array.from({ length: 8 }, (_, i) => {
          const t = (i / 8) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, 0, t]}>
              {[0, 1, 2, 3].map((k) => (
                <Ring key={k} r={0.07} tube={0.018} color={COPPER} position={[0, 0.5, -0.12 + k * 0.045]} rotation={[0, 0, 0]} ink={0.004} />
              ))}
            </group>
          );
        })}
        {/* Spinning magnet */}
        <group rotation={[0, 0, -a]}>
          <Block size={[0.16, 0.36, 0.12]} color={CLOTH.red} position={[0, 0.18, 0]} ink={0.012} />
          <Block size={[0.16, 0.36, 0.12]} color={CLOTH.blue} position={[0, -0.18, 0]} ink={0.012} />
          <PropLabel text="N" w={0.12} h={0.12} color="#ffffff" position={[0, 0.25, 0.065]} />
          <PropLabel text="S" w={0.12} h={0.12} color="#ffffff" position={[0, -0.25, 0.065]} />
        </group>
        <Ball r={0.06} color={PWR_STEEL} position={[0, 0, 0.08]} ink={0.008} />
        {/* Sparks round the coil once it's live */}
        {live &&
          Array.from({ length: 8 }, (_, i) => {
            const t = (i / 8) * Math.PI * 2 + a * 0.5;
            const on = Math.sin(frame * 0.9 + i * 2.1) > 0.2 || f > 0;
            if (!on) return null;
            return <Block key={i} size={[0.03, 0.12 + f * 0.1, 0.01]} color={SPARK} position={[Math.cos(t) * 0.78, Math.sin(t) * 0.78, 0.05]} rotation={[0, 0, t - Math.PI / 2]} ink={0} />;
          })}
        {live && <PowerGlow r={0.95 + f * 0.2} color="#fff6b0" opacity={0.18 + f * 0.35} position={[0, 0, -0.5]} />}
      </group>
      {/* Shaft coming in from the left (the turbine side) */}
      {shaft && <Cyl r={0.06} h={0.8} color={PWR_STEEL} position={[-0.95, 1.05, -0.2]} rotation={[0, 0, Math.PI / 2]} ink={0.01} />}
    </Pop>
  );
};

// ---- Transformer: a finned grey box with three bushings; `text` on its plate ("STEP UP");
// on `at` the bushings spark and an arrow shows which way the voltage goes ----
export const Transformer: React.FC<Common & { text?: string; up?: boolean }> = ({ text = "", up = true, ...c }) => {
  const frame = useCurrentFrame();
  const f = burst(frame, c.at, 12);
  const k = moment(frame, c.at, 8);
  const body = "#7d8f86";
  return (
    <Pop {...c}>
      <Block size={[1.0, 0.12, 0.7]} color={PWR_STEEL_DARK} position={[0, 0.06, 0]} ink={0.012} />
      <Block size={[0.85, 0.95, 0.55]} color={body} position={[0, 0.6, 0]} ink={0.015} />
      {/* Cooling fins on both sides */}
      {[-1, 1].map((s) =>
        Array.from({ length: 5 }, (_, i) => <Block key={`${s}${i}`} size={[0.16, 0.8, 0.03]} color="#6b7c73" position={[s * 0.5, 0.55, -0.2 + i * 0.1]} ink={0.006} />),
      )}
      {/* Bushings */}
      {[-0.25, 0, 0.25].map((x) => (
        <group key={x} position={[x, 1.08, 0]}>
          {[0, 0.07, 0.14, 0.21].map((y) => (
            <Cyl key={y} r={0.07} rTop={0.05} h={0.06} color="#f2efe6" position={[0, y, 0]} ink={0.006} />
          ))}
          <Ball r={0.035} color={COPPER} position={[0, 0.27, 0]} ink={0.006} />
          {f > 0 && <Block size={[0.02, 0.2 * f + 0.05, 0.01]} color={SPARK} position={[0.03, 0.38, 0.02]} rotation={[0, 0, 0.5]} ink={0} />}
        </group>
      ))}
      {/* Plate */}
      {text && (
        <>
          <Block size={[0.66, 0.2, 0.02]} color="#f6d84a" position={[0, 0.78, 0.285]} ink={0.006} />
          <PropLabel text={text} w={0.6} h={0.16} position={[0, 0.78, 0.3]} />
        </>
      )}
      {/* Up / down arrow */}
      <group position={[0, 0.42, 0.29]} rotation={[0, 0, up ? 0 : Math.PI]} scale={0.7 + 0.3 * k}>
        <Block size={[0.07, 0.18, 0.02]} color={up ? CLOTH.red : CLOTH.green} position={[0, -0.03, 0]} ink={0.006} />
        <Cyl r={0.11} rTop={0.002} h={0.12} color={up ? CLOTH.red : CLOTH.green} position={[0, 0.11, 0]} seg={3} rotation={[0, 0, 0]} ink={0.006} />
      </group>
    </Pop>
  );
};

// ---- Pylon: a steel lattice tower with two cross arms and hanging insulators ----
// Height ~4.6 at scale 1. `pylonTips(position, scale, facing)` gives the six wire points.
const PYLON_H = 4.6;
const ARMS: [number, number][] = [
  [3.7, 1.15],
  [4.3, 0.8],
];
export const pylonTips = (position: V3, scale = 1, facing = 0): V3[] => {
  const out: V3[] = [];
  for (const [y, w] of ARMS)
    for (const s of [-1, 1]) {
      const lx = s * w * 0.92;
      out.push([position[0] + Math.cos(facing) * lx * scale, position[1] + (y - 0.32) * scale, position[2] - Math.sin(facing) * lx * scale]);
    }
  return out;
};
export const Pylon: React.FC<Common & { color?: string }> = ({ color = "#7f8a96", ...c }) => {
  const legs = useMemo(() => {
    const B = 0.55;
    const T = 0.16;
    const corners = (y: number): V3[] => {
      const w = B + (T - B) * (y / PYLON_H);
      return [
        [-w, y, -w],
        [w, y, -w],
        [w, y, w],
        [-w, y, w],
      ];
    };
    const levels = [0, 1.1, 2.1, 2.9, 3.7, 4.3, PYLON_H];
    const rods: [V3, V3, number][] = [];
    for (let l = 0; l < levels.length - 1; l++) {
      const a = corners(levels[l]);
      const b = corners(levels[l + 1]);
      for (let i = 0; i < 4; i++) {
        rods.push([a[i], b[i], 0.035]); // leg
        rods.push([b[i], b[(i + 1) % 4], 0.018]); // ring
        rods.push([a[i], b[(i + 1) % 4], 0.014]); // brace
        rods.push([a[(i + 1) % 4], b[i], 0.014]); // brace
      }
    }
    for (const [y, w] of ARMS) {
      const cw = B + (T - B) * (y / PYLON_H);
      for (const s of [-1, 1]) {
        rods.push([[s * cw, y, -cw * 0.6], [s * w, y, 0], 0.025]);
        rods.push([[s * cw, y, cw * 0.6], [s * w, y, 0], 0.025]);
        rods.push([[s * cw, y + 0.35, 0], [s * w, y, 0], 0.016]);
      }
    }
    return rods;
  }, []);
  return (
    <Pop {...c}>
      {legs.map(([p, q, r], i) => (
        <Beam key={i} p={p} q={q} r={r} color={color} ink={0.006} />
      ))}
      {ARMS.flatMap(([y, w]) =>
        [-1, 1].map((s) => (
          <group key={`${y}${s}`} position={[s * w * 0.92, y, 0]}>
            {[0.06, 0.14, 0.22].map((d) => (
              <Cyl key={d} r={0.05} h={0.05} color="#9fd0e8" position={[0, -d, 0]} ink={0.004} />
            ))}
          </group>
        )),
      )}
      <Block size={[1.4, 0.12, 1.4]} color={PWR_CONCRETE} position={[0, 0.06, 0]} ink={0.01} />
    </Pop>
  );
};

// ---- Wire: a sagging cable from `from` to `to`. With `flow`, glowing pulses race along it from
// `at` (or always, if no `at`). Not a Pop: wires simply draw on with `at`. ----
export const Wire: React.FC<{ from: V3; to: V3; sag?: number; at?: number; flow?: boolean; color?: string; pulse?: string; r?: number; speed?: number; draw?: number }> = ({
  from,
  to,
  sag = 0.35,
  at,
  flow = true,
  color = "#3a3f4b",
  pulse = SPARK,
  r = 0.014,
  speed = 0.03,
  draw = 10,
}) => {
  const frame = useCurrentFrame();
  const N = 16;
  const pt = (t: number): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  const shown = at === undefined ? 1 : interpolate(frame, [at - draw, at], [0, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (shown <= 0) return null;
  const segs = Math.max(1, Math.round(N * shown));
  const live = flow && (at === undefined || frame >= at);
  return (
    <group>
      {Array.from({ length: segs }, (_, i) => (
        <Beam key={i} p={pt(i / N)} q={pt(Math.min(shown, (i + 1) / N))} r={r} color={color} ink={0} />
      ))}
      {live &&
        [0, 0.33, 0.66].map((o, i) => {
          const t = ((frame - (at ?? 0)) * speed + o) % 1;
          const p = pt(t);
          return (
            <group key={i} position={p}>
              <mesh>
                <sphereGeometry args={[r * 3.2, 12, 8]} />
                <meshBasicMaterial color={pulse} toneMapped={false} />
              </mesh>
              <mesh>
                <sphereGeometry args={[r * 7, 12, 8]} />
                <meshBasicMaterial color={pulse} transparent opacity={0.35} depthWrite={false} toneMapped={false} />
              </mesh>
            </group>
          );
        })}
    </group>
  );
};

// ---- CoolingTower: the curved concrete tower, steam billowing from the top ----
export const CoolingTower: React.FC<Common & { steam?: boolean }> = ({ steam = true, ...c }) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const y = (i / 20) * 3;
      const u = (y - 2.1) / 2.1;
      pts.push(new THREE.Vector2(0.75 + 0.55 * u * u * (y < 2.1 ? 1 : 0.55), y));
    }
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  return (
    <Pop {...c}>
      <Inked geometry={geo} color={PWR_CONCRETE} ink={0.02} />
      <Cyl r={0.92} h={0.08} color="#c4bcab" position={[0, 2.97, 0]} seg={40} ink={0.01} />
      <Cyl r={1.32} h={0.12} color="#b9b09d" position={[0, 0.06, 0]} seg={40} ink={0.01} />
      {[0.5, 0.75].map((y) => (
        <Cyl key={y} r={1.32 - y * 0.75 + 0.02} h={0.05} color={CLOTH.red} position={[0, y + 2.1, 0]} seg={40} ink={0} />
      ))}
      {steam && <Puffs origin={[0, 3.0, 0]} dir={[0.2, 1, 0]} len={2.4} size={0.75} count={7} period={70} start={c.at} opacity={0.9} />}
    </Pop>
  );
};

// ---- Chimney: a tall striped stack puffing grey smoke ----
export const Chimney: React.FC<Common & { smoke?: string; height?: number }> = ({ smoke = "#8d8f97", height = 4, ...c }) => (
  <Pop {...c}>
    <Cyl r={0.34} rTop={0.24} h={height} color={PWR_CONCRETE} position={[0, height / 2, 0]} seg={24} ink={0.015} />
    {[0.78, 0.9].map((k) => (
      <Cyl key={k} r={0.34 - 0.1 * k + 0.01} h={height * 0.06} color={CLOTH.red} position={[0, height * k, 0]} seg={24} ink={0} />
    ))}
    <Puffs origin={[0, height + 0.1, 0]} dir={[0.35, 1, 0]} len={2} size={0.45} count={6} period={60} start={c.at} color={smoke} opacity={0.8} />
  </Pop>
);

// ---- Condenser: steam drifts in on the left, meets the cold blue pipes and falls out as water
// drops into a tray; starts on `at` ----
export const Condenser: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const on = c.at === undefined || frame >= c.at - 10;
  return (
    <Pop {...c}>
      <Block size={[1.3, 0.12, 0.7]} color={PWR_STEEL_DARK} position={[0, 0.06, 0]} ink={0.012} />
      {/* Tank with a window */}
      <Cyl r={0.42} h={1.2} color={PWR_STEEL} position={[0, 0.9, 0]} rotation={[0, 0, Math.PI / 2]} seg={32} ink={0.015} />
      <Block size={[0.9, 0.5, 0.02]} color="#cfeaff" position={[0, 0.9, 0.4]} ink={0.01} />
      {/* Cold pipes zig-zag across the window */}
      {[0.75, 0.9, 1.05].map((y, i) => (
        <Cyl key={y} r={0.035} h={0.9} color={CLOTH.blue} position={[0, y, 0.43 + i * 0.002]} rotation={[0, 0, Math.PI / 2]} ink={0.006} />
      ))}
      {/* Snowflake badge = cold */}
      <PropLabel text="❄" w={0.2} h={0.2} color={CLOTH.blue} position={[0.5, 1.22, 0.42]} />
      {/* Steam in, water out */}
      {on && <Puffs origin={[-1.2, 1.0, 0.1]} dir={[1, -0.05, 0]} len={0.55} size={0.13} period={18} count={5} start={c.at === undefined ? undefined : c.at - 10} />}
      <Cyl r={0.06} h={0.25} color={PWR_STEEL_DARK} position={[0.3, 0.42, 0]} ink={0.008} />
      <Block size={[0.5, 0.08, 0.4]} color="#5aa9e6" position={[0.3, 0.16, 0.05]} ink={0.008} />
      {on &&
        [0, 1, 2].map((i) => {
          const ph = ((((frame - (c.at ?? 0)) / 16 + i / 3) % 1) + 1) % 1;
          return <Ball key={i} r={0.04} color="#3d8bfd" position={[0.3, 0.3 - ph * 0.12, 0]} scale={[0.8, 1.2, 0.8]} ink={0.005} />;
        })}
    </Pop>
  );
};

// ---- TV: the screen flicks on at `at` to a bright sunny picture ----
export const TV: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const on = c.at === undefined || frame >= c.at;
  const f = burst(frame, c.at, 8);
  return (
    <Pop {...c} at={c.at === undefined ? undefined : c.at - 6}>
      <Block size={[0.3, 0.04, 0.2]} color={DARK} position={[0, 0.02, 0]} ink={0.01} />
      <Block size={[0.06, 0.12, 0.04]} color={DARK} position={[0, 0.1, 0]} ink={0.008} />
      <Block size={[1.0, 0.6, 0.05]} color={DARK} position={[0, 0.45, 0]} ink={0.012} />
      {on ? (
        <group position={[0, 0.45, 0.027]}>
          <Block size={[0.92, 0.52, 0.004]} color="#8fd0ff" ink={0} />
          <Block size={[0.92, 0.16, 0.004]} color="#6cc46a" position={[0, -0.18, 0.002]} ink={0} />
          <mesh position={[0.25, 0.1, 0.006]}>
            <circleGeometry args={[0.08, 24]} />
            <meshBasicMaterial color="#ffd23f" toneMapped={false} />
          </mesh>
          {f > 0 && <Block size={[0.92, 0.52, 0.004]} color="#ffffff" position={[0, 0, 0.008]} ink={0} />}
        </group>
      ) : (
        <Block size={[0.92, 0.52, 0.004]} color="#11131a" position={[0, 0.45, 0.027]} ink={0} />
      )}
    </Pop>
  );
};

// ---- Fan: a desk fan whose blades spin up from `at` ----
export const Fan: React.FC<Common & { color?: string; spinAt?: number }> = ({ color = CLOTH.teal, spinAt, ...c }) => {
  const frame = useCurrentFrame();
  const a = spinAngle(frame, spinAt ?? c.at, 0.5, 20);
  return (
    <Pop {...c}>
      <Cyl r={0.2} h={0.05} color={color} position={[0, 0.025, 0]} ink={0.01} />
      <Cyl r={0.03} h={0.45} color={PWR_STEEL} position={[0, 0.27, 0]} ink={0.008} />
      <group position={[0, 0.55, 0]}>
        <Ring r={0.28} tube={0.015} color={PWR_STEEL} />
        <group rotation={[0, 0, -a]}>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i / 3) * Math.PI * 2]}>
              <Ball r={0.12} color={color} position={[0, 0.14, 0.02]} scale={[0.7, 1, 0.15]} ink={0.008} />
            </group>
          ))}
          <Ball r={0.05} color={DARK} position={[0, 0, 0.04]} ink={0.006} />
        </group>
      </group>
    </Pop>
  );
};

// ---- kit/props/BuildUp.tsx ----
// Batch 5: "build it up" diorama parts — the pieces a machine is assembled from one fix at a time
// (pot on a fire, pipes that draw themselves on, flow arrows, a pump, a sight glass, an alarm light,
// a little village with houses and poles). Same `at` contract as the other props.

const BLD_STEEL = "#9aa3ad";
const BLD_STEEL_DARK = "#6c7580";
const BRICK = "#b5553c";
const WOOD = "#7a5232";

const BuildGlow: React.FC<{ r: number; color?: string; opacity?: number; position?: V3 }> = ({ r, color = "#fff0a0", opacity = 0.6, position }) => (
  <mesh position={position}>
    <circleGeometry args={[r, 32]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
  </mesh>
);

// ---- DropIn: the part falls from `height` above and lands ON `at` with a small bounce.
// Use it for the "so you add X" beat: a new part arriving from above reads as being placed. ----
export const DropIn: React.FC<Common & { height?: number; dur?: number; children: React.ReactNode }> = ({ at, height = 2.5, dur = 10, position = [0, 0, 0], rotation, scale = 1, children }) => {
  const frame = useCurrentFrame();
  if (at !== undefined && frame < at - dur) return null;
  const t = at === undefined ? 1 : interpolate(frame, [at - dur, at], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fall = (1 - t * t) * height; // accelerates like a real drop
  const squash = at === undefined ? 0 : burst(frame, at, 8) * 0.12;
  return (
    <group position={[position[0], position[1] + fall, position[2]]} rotation={rotation} scale={[scale * (1 + squash * 0.5), scale * (1 - squash), scale * (1 + squash * 0.5)]}>
      {children}
    </group>
  );
};

// Polyline helpers: total length and a point at distance d.
const lengths = (pts: V3[]) => {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + new THREE.Vector3(...pts[i]).distanceTo(new THREE.Vector3(...pts[i - 1])));
  return out;
};
const along = (pts: V3[], acc: number[], d: number): V3 => {
  const total = acc[acc.length - 1];
  const dd = Math.max(0, Math.min(total, d));
  for (let i = 1; i < pts.length; i++) {
    if (dd <= acc[i] || i === pts.length - 1) {
      const seg = acc[i] - acc[i - 1] || 1;
      const k = (dd - acc[i - 1]) / seg;
      const a = pts[i - 1], b = pts[i];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
  }
  return pts[pts.length - 1];
};

// ---- Pipe: a fat pipe along `points` that draws itself on, finishing ON `at`. Joints get a collar. ----
export const Pipe: React.FC<{ points: V3[]; at?: number; draw?: number; color?: string; r?: number }> = ({ points, at, draw = 12, color = BLD_STEEL, r = 0.06 }) => {
  const frame = useCurrentFrame();
  const acc = useMemo(() => lengths(points), [points]);
  const total = acc[acc.length - 1];
  const shown = at === undefined ? 1 : interpolate(frame, [at - draw, at], [0, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (shown <= 0) return null;
  const d = total * shown;
  const head = along(points, acc, d);
  return (
    <group>
      {points.slice(1).map((q, i) => {
        if (acc[i] >= d) return null;
        const end = acc[i + 1] <= d ? q : head;
        return <Beam key={i} p={points[i]} q={end} r={r} color={color} ink={0.01} />;
      })}
      {points.map((p, i) => (acc[i] <= d ? <Ball key={i} r={r * 1.35} color={BLD_STEEL_DARK} position={p} ink={0.008} /> : null))}
      {shown < 1 && <Ball r={r * 1.35} color={BLD_STEEL_DARK} position={head} ink={0.008} />}
    </group>
  );
};

// ---- FlowArrows: little chevrons sliding along `points` from `at`, showing which way things flow ----
export const FlowArrows: React.FC<{ points: V3[]; at?: number; color?: string; count?: number; speed?: number; size?: number; lift?: number }> = ({
  points,
  at,
  color = "#ffffff",
  count = 4,
  speed = 0.012,
  size = 0.09,
  lift = 0.13,
}) => {
  const frame = useCurrentFrame();
  const acc = useMemo(() => lengths(points), [points]);
  if (at !== undefined && frame < at) return null;
  const total = acc[acc.length - 1];
  const fade = moment(frame, at === undefined ? undefined : at + 6, 6);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const t = (((frame - (at ?? 0)) * speed + i / count) % 1 + 1) % 1;
        const p = along(points, acc, t * total);
        const q = along(points, acc, Math.min(total, t * total + 0.05));
        const dir = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (dir.lengthSq() < 1e-8) return null;
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        const e = new THREE.Euler().setFromQuaternion(quat);
        const s = size * fade * Math.min(1, t * 8, (1 - t) * 8);
        if (s < 0.005) return null;
        return (
          <group key={i} position={[p[0], p[1] + lift, p[2]]} rotation={[e.x, e.y, e.z]}>
            <Cyl r={s} rTop={0.001} h={s * 1.6} color={color} seg={12} ink={0.006} />
          </group>
        );
      })}
    </group>
  );
};

// ---- Hearth: a ring of bricks to set a pot on. Origin on the ground; the pot sits at y = 0.42 ----
export const HEARTH_TOP = 0.42;
export const Hearth: React.FC<Common> = (c) => (
  <Pop {...c}>
    {[-1, 1].map((s) => (
      <Block key={s} size={[0.18, 0.4, 0.7]} color={BRICK} position={[s * 0.36, 0.2, 0]} ink={0.012} />
    ))}
    <Block size={[0.9, 0.4, 0.16]} color={BRICK} position={[0, 0.2, -0.31]} ink={0.012} />
    {/* mortar lines */}
    {[-1, 1].map((s) => (
      <Block key={`m${s}`} size={[0.185, 0.015, 0.705]} color="#e8d9c4" position={[s * 0.36, 0.2, 0]} ink={0} />
    ))}
    <Block size={[0.905, 0.015, 0.165]} color="#e8d9c4" position={[0, 0.2, -0.31]} ink={0} />
    <Cyl r={0.5} h={0.02} color="#3a3330" position={[0, 0.01, 0]} ink={0} />
  </Pop>
);

// ---- Pot: a steel pot of water. Origin at its base. `boil` = frame the water starts bubbling;
// `steam` = frame steam starts lazily drifting out of the open top; `lid` = frame the lid drops on
// (after which nothing escapes from the top). ----
export const Pot: React.FC<Common & { boil?: number; steam?: number; lid?: number; color?: string }> = ({ boil, steam, lid, color = BLD_STEEL, ...c }) => {
  const frame = useCurrentFrame();
  const boiling = boil !== undefined && frame >= boil;
  const sealed = lid !== undefined && frame >= lid;
  const lidDrop = lid === undefined ? -1 : interpolate(frame, [lid - 8, lid], [0.9, 0], { easing: easeBack, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Pop {...c}>
      <Cyl r={0.45} rTop={0.47} h={0.6} color={color} position={[0, 0.3, 0]} seg={32} ink={0.015} />
      <Cyl r={0.49} h={0.05} color={BLD_STEEL_DARK} position={[0, 0.6, 0]} seg={32} ink={0.01} />
      {[-1, 1].map((s) => (
        <Block key={s} size={[0.14, 0.05, 0.1]} color={DARK} position={[s * 0.54, 0.5, 0]} ink={0.008} />
      ))}
      {/* water surface: sits just above the solid rim disc (0.575–0.625) so it reads as water, not a grey cap */}
      <Cyl r={0.43} h={0.01} color="#4f9be0" position={[0, 0.632, 0]} seg={32} ink={0} />
      {boiling &&
        !sealed &&
        [0, 1, 2, 3, 4].map((i) => {
          const ph = (((frame - boil!) / 12 + i / 5) % 1);
          const a = i * 2.1 + Math.floor((frame - boil!) / 12 + i / 5) * 1.3;
          return <Ball key={i} r={0.04 + 0.04 * Math.sin(ph * Math.PI)} color="#cfe8ff" position={[Math.cos(a) * 0.25, 0.645, Math.sin(a) * 0.22]} ink={0.004} />;
        })}
      {steam !== undefined && !sealed && <Puffs origin={[0, 0.62, 0]} dir={[0.15, 1, 0]} len={1.6} size={0.22} count={7} period={50} start={steam} opacity={0.8} />}
      {lidDrop >= 0 && frame >= (lid ?? 0) - 8 && (
        <group position={[0, 0.64 + lidDrop, 0]}>
          <Cyl r={0.5} rTop={0.42} h={0.08} color={BLD_STEEL_DARK} seg={32} ink={0.012} />
          <Cyl r={0.06} h={0.08} color={DARK} position={[0.18, 0.08, 0]} ink={0.006} />
          {/* bolts = sealed */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Ball key={i} r={0.03} color={DARK} position={[Math.cos(i * 1.047) * 0.44, 0.02, Math.sin(i * 1.047) * 0.44]} ink={0.004} />
          ))}
        </group>
      )}
    </Pop>
  );
};

// ---- SightGlass: a glass tube on a stand showing the water level (0..1). Blue column. ----
export const SightGlass: React.FC<Common & { level: number; height?: number; warn?: boolean }> = ({ level, height = 0.7, warn = false, ...c }) => {
  const h = Math.max(0.001, Math.min(1, level)) * (height - 0.04);
  return (
    <Pop {...c}>
      <Cyl r={0.09} h={height} color="#e7f3ff" position={[0, height / 2, 0]} seg={20} ink={0.012} />
      <Cyl r={0.075} h={h} color={warn ? CLOTH.red : "#3d8bfd"} position={[0, 0.02 + h / 2, 0.02]} seg={20} ink={0} />
      <Cyl r={0.12} h={0.05} color={BLD_STEEL_DARK} position={[0, 0.025, 0]} ink={0.008} />
      <Cyl r={0.12} h={0.05} color={BLD_STEEL_DARK} position={[0, height, 0]} ink={0.008} />
      {[0.25, 0.5, 0.75].map((k) => (
        <Block key={k} size={[0.06, 0.012, 0.01]} color={DARK} position={[0.1, height * k, 0.06]} ink={0} />
      ))}
    </Pop>
  );
};

// ---- Alarm: a red beacon that flashes from `at` until `until` ----
export const Alarm: React.FC<Common & { until?: number }> = ({ until, ...c }) => {
  const frame = useCurrentFrame();
  const on = c.at !== undefined && frame >= c.at && (until === undefined || frame < until);
  const flash = on && Math.floor((frame - (c.at ?? 0)) / 5) % 2 === 0;
  return (
    <Pop {...c}>
      <Cyl r={0.1} h={0.06} color={DARK} position={[0, 0.03, 0]} ink={0.008} />
      <Ball r={0.09} color={flash ? "#ff4d4d" : "#8a2a2a"} position={[0, 0.1, 0]} scale={[1, 1.2, 1]} ink={0.008} />
      {flash && <BuildGlow r={0.35} color="#ff5a4a" opacity={0.45} position={[0, 0.12, 0.06]} />}
    </Pop>
  );
};

// ---- Pump: a little motor with a spinning flywheel and an inlet/outlet. Origin on the ground;
// pipes connect at (±0.3, 0.15, 0). Starts turning on `at`; coasts to a stop on `stopAt` (power cut). ----
export const Pump: React.FC<Common & { color?: string; stopAt?: number }> = ({ color = CLOTH.blue, stopAt, ...c }) => {
  const frame = useCurrentFrame();
  const coast = 20;
  const k = stopAt === undefined || frame <= stopAt ? 0 : Math.min(1, (frame - stopAt) / coast);
  const t = stopAt === undefined || frame <= stopAt ? frame : stopAt + coast * (1 - (1 - k) ** 2) / 2;
  const a = spinAngle(t, c.at, 0.4, 15);
  return (
    <Pop {...c}>
      <Block size={[0.5, 0.06, 0.4]} color={BLD_STEEL_DARK} position={[0, 0.03, 0]} ink={0.01} />
      <Cyl r={0.17} h={0.4} color={color} position={[0, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} seg={24} ink={0.012} />
      <Cyl r={0.06} h={0.2} color={BLD_STEEL} position={[-0.3, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} ink={0.006} />
      <Cyl r={0.06} h={0.2} color={BLD_STEEL} position={[0.3, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} ink={0.006} />
      <group position={[0, 0.24, 0.24]} rotation={[0, 0, -a]}>
        <Cyl r={0.15} h={0.04} color={DARK} rotation={[Math.PI / 2, 0, 0]} ink={0.006} />
        {[0, 1, 2].map((i) => (
          <Block key={i} size={[0.28, 0.035, 0.05]} color={BLD_STEEL} rotation={[0, 0, (i * Math.PI) / 3]} position={[0, 0, 0.03]} ink={0} />
        ))}
      </group>
    </Pop>
  );
};

// ---- House: a small cottage, door on +z. Windows light up warm on `lit` and go dark on `off`
// (power cut). Origin on the ground, footprint about 1.0 × 0.9, ridge at about 1.25. ----
export const House: React.FC<Common & { color?: string; roof?: string; lit?: number; off?: number }> = ({ color = "#f1e3c8", roof = CLOTH.red, lit, off, ...c }) => {
  const frame = useCurrentFrame();
  const on = lit !== undefined && frame >= lit && (off === undefined || frame < off);
  const f = burst(frame, lit, 10);
  const roofGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.6, 0);
    s.lineTo(0.6, 0);
    s.lineTo(0, 0.5);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.05, bevelEnabled: false });
    g.translate(0, 0, -0.525);
    return g;
  }, []);
  const win = on ? "#ffd86b" : "#3a4560";
  return (
    <Pop {...c}>
      <Block size={[1.0, 0.75, 0.9]} color={color} position={[0, 0.375, 0]} ink={0.015} />
      <Inked geometry={roofGeo} color={roof} ink={0.012} position={[0, 0.75, 0]} />
      <Block size={[0.2, 0.36, 0.02]} color={WOOD} position={[0, 0.18, 0.455]} ink={0.006} />
      {[-0.3, 0.3].map((x) => (
        <group key={x} position={[x, 0.48, 0.456]}>
          <Block size={[0.2, 0.2, 0.015]} color={win} ink={0.006} />
          {on && <BuildGlow r={0.2 + f * 0.1} color="#ffcf5a" opacity={0.35 + f * 0.3} position={[0, 0, 0.02]} />}
        </group>
      ))}
      <Block size={[0.015, 0.2, 0.9]} color={win} position={[0.505, 0.45, 0]} ink={0} />
      <Block size={[0.12, 0.3, 0.12]} color="#8c7b6b" position={[0.28, 1.05, -0.2]} ink={0.008} />
    </Pop>
  );
};

// ---- Pole: a wooden power pole with a crossbar. `poleTip` gives the wire point on top. ----
export const poleTip = (position: V3, h = 2): V3 => [position[0], position[1] + h - 0.05, position[2]];
export const Pole: React.FC<Common & { h?: number }> = ({ h = 2, ...c }) => (
  <Pop {...c}>
    <Cyl r={0.05} rTop={0.04} h={h} color={WOOD} position={[0, h / 2, 0]} seg={10} ink={0.008} />
    <Block size={[0.5, 0.05, 0.06]} color={WOOD} position={[0, h - 0.12, 0]} ink={0.006} />
    {[-0.2, 0.2].map((x) => (
      <Cyl key={x} r={0.025} h={0.06} color="#e8e2d0" position={[x, h - 0.07, 0]} ink={0.004} />
    ))}
  </Pop>
);

// ---- kit/props/Dam.tsx ----
// Batch 6: dam parts for "build it up" shorts. A dam spans a gorge along x (from -half to +half),
// with the lake on the -z side and the downstream valley on +z. Same `at` contract as the other props.

export const DAM_CONCRETE = "#bdb7aa";
export const CLAY = "#9a6a42";
export const LAKE = "#2f8fd0";

// Upstream face of the wall at x: straight at z = -thin/2, bowed into the lake by `curve` (0..1).
// `bow` is how far the middle bulges upstream at curve = 1.
export const damFaceZ = (x: number, half: number, thin: number, curve: number, bow = 0.4) => -thin / 2 - curve * bow * Math.max(0, 1 - (x / half) ** 2);

type WallShape = { half: number; height: number; thin: number; base: number; curve: number; bow: number; over: number };

// Cross-section stations along x: upstream-bottom, downstream-bottom, downstream-top, upstream-top.
const stations = (s: WallShape, N: number) => {
  const xs = Array.from({ length: N + 1 }, (_, i) => -(s.half + s.over) + ((2 * (s.half + s.over)) * i) / N);
  return xs.map((x) => {
    const z = damFaceZ(x, s.half, s.thin, s.curve, s.bow);
    // Normal of the face in the xz plane (pointing downstream).
    const dz = (damFaceZ(x + 0.01, s.half, s.thin, s.curve, s.bow) - damFaceZ(x - 0.01, s.half, s.thin, s.curve, s.bow)) / 0.02;
    const len = Math.hypot(dz, 1);
    const nx = -dz / len;
    const nz = 1 / len;
    const at = (u: number, y: number): V3 => [x + nx * u, y, z + nz * u];
    return { at, x, z, nx, nz };
  });
};

const wallGeometry = (s: WallShape) => {
  const N = 24;
  const st = stations(s, N);
  const ring = st.map((p) => [p.at(0, 0), p.at(s.base, 0), p.at(s.thin, s.height), p.at(0, s.height)]);
  const pos: number[] = [];
  // Wound so faces point outwards (the ink hull is BackSide, so inward faces would render solid black).
  const quad = (a: V3, b: V3, c: V3, d: V3) => pos.push(...a, ...c, ...b, ...a, ...d, ...c);
  for (let i = 0; i < N; i++) {
    const A = ring[i];
    const B = ring[i + 1];
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      quad(A[k], A[k2], B[k2], B[k]);
    }
  }
  // End caps
  const [a0, a1, a2, a3] = ring[0];
  quad(a0, a3, a2, a1);
  const [b0, b1, b2, b3] = ring[N];
  quad(b0, b1, b2, b3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

// ---- DamWall: a concrete wall across the gorge. `base` is the bottom thickness (thin = top), so
// thin === base is a plain slab and a bigger base makes a gravity-dam wedge; `curve` 0..1 bows it into
// the lake. `crack` (frame) draws a zig-zag crack on the downstream face, tints the wall red and
// squirts water through it until `fixed`. `spill` (0..1) hangs an overflowing water sheet down the
// downstream face. ----
export const DamWall: React.FC<{
  half?: number;
  height?: number;
  thin?: number;
  base?: number;
  curve?: number;
  bow?: number;
  over?: number;
  color?: string;
  red?: number;
  crack?: number;
  fixed?: number;
  spill?: number;
}> = ({ half = 1, height = 1.4, thin = 0.18, base = 0.18, curve = 0, bow = 0.4, over = 0.2, color = DAM_CONCRETE, red = 0, crack, fixed, spill = 0 }) => {
  const frame = useCurrentFrame();
  const q = (n: number) => Math.round(n * 200) / 200;
  const shape: WallShape = { half, height, thin, base: q(base), curve: q(curve), bow, over };
  const geo = useMemo(() => wallGeometry(shape), [half, height, thin, shape.base, shape.curve, bow, over]);
  const tint = "#" + new THREE.Color(color).lerp(new THREE.Color("#d9483b"), red).getHexString();
  const mat = useToon(tint);
  const inkMat = useInk();
  // Outline: same geometry pushed a little outwards. A uniform scale about the centre is enough here.
  const k = 1.012;
  const cracked = crack !== undefined && frame >= crack && (fixed === undefined || frame < fixed);
  const grow = crack === undefined ? 0 : interpolate(frame, [crack, crack + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // Crack: a jagged line down the middle of the downstream face (only for the plain slab).
  const crackPts: V3[] = [
    [0.05, height * 0.98, 0],
    [-0.12, height * 0.78, 0],
    [0.08, height * 0.6, 0],
    [-0.06, height * 0.42, 0],
    [0.1, height * 0.22, 0],
    [-0.02, height * 0.05, 0],
  ];
  const zDown = damFaceZ(0, half, thin, curve, bow) + thin + 0.006;
  const sheet = useMemo(() => {
    if (spill <= 0) return null;
    const N = 24;
    const st = stations({ ...shape, over: 0 }, N);
    const pos: number[] = [];
    const lift = 0.025;
    for (let i = 0; i < N; i++) {
      const p = st[i];
      const r = st[i + 1];
      const a = p.at(shape.thin + lift, height + 0.04);
      const b = r.at(shape.thin + lift, height + 0.04);
      const c = r.at(shape.base + lift, 0.02);
      const d = p.at(shape.base + lift, 0.02);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, [spill > 0, shape.base, shape.curve, half, height]);
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <mesh geometry={geo} material={inkMat} scale={[k, k, k]} />
      {cracked &&
        crackPts.slice(1).map((p, i) => {
          if (i / (crackPts.length - 1) > grow) return null;
          const a = crackPts[i];
          const dx = p[0] - a[0];
          const dy = p[1] - a[1];
          const len = Math.hypot(dx, dy);
          return <Block key={i} size={[0.035, len + 0.03, 0.01]} color="#2a1d18" position={[(a[0] + p[0]) / 2, (a[1] + p[1]) / 2, zDown]} rotation={[0, 0, Math.atan2(-dx, dy)]} ink={0} />;
        })}
      {cracked &&
        [0.6, 0.42, 0.22].map((y, i) => {
          const t0 = (crack ?? 0) + 8 + i * 4;
          if (frame < t0) return null;
          return (
            <group key={i} position={[crackPts[i + 2][0], height * y, zDown]}>
              {Array.from({ length: 6 }, (_, j) => {
                const ph = ((frame - t0) / 14 + j / 6) % 1;
                return (
                  <mesh key={j} position={[0, -0.55 * ph * ph, 0.05 + 0.45 * ph]} scale={0.035 + 0.03 * ph}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshBasicMaterial color="#8fd0ff" transparent opacity={0.9 * (1 - ph)} depthWrite={false} />
                  </mesh>
                );
              })}
            </group>
          );
        })}
      {sheet && (
        <mesh geometry={sheet}>
          <meshBasicMaterial color="#5fb4ee" transparent opacity={0.75 * spill} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

// ---- StoneRow: round stones in a line across the gorge, each landing in turn from `at`.
// Gaps between them on purpose: the water gets through. ----
export const StoneRow: React.FC<{ half?: number; count?: number; at?: number; step?: number; z?: number; size?: number }> = ({ half = 1, count = 7, at, step = 2, z = 0, size = 0.15 }) => {
  const frame = useCurrentFrame();
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const x = -half + ((i + 0.5) * 2 * half) / count;
        const t0 = at === undefined ? undefined : at + i * step;
        if (t0 !== undefined && frame < t0 - 8) return null;
        const t = t0 === undefined ? 1 : interpolate(frame, [t0 - 8, t0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const r = size * (0.85 + hash(i * 3.7) * 0.35);
        const sq = burst(frame, t0, 7) * 0.15;
        const y = r * 0.8 + (1 - t * t) * 2;
        return (
          <Ball
            key={i}
            r={r}
            color={i % 2 ? "#8d8a84" : "#a19d95"}
            position={[x, y, z + (hash(i * 9.1) - 0.5) * 0.08]}
            scale={[1.15 + sq, 0.9 - sq, 1.0 + sq]}
            ink={0.012}
          />
        );
      })}
    </group>
  );
};

// ---- ClayFill: a soft brown bank packed between the stones. `soft` (0..1) darkens it and slumps it
// down and downstream, as it washes away. ----
export const ClayFill: React.FC<{ half?: number; height?: number; z?: number; soft?: number }> = ({ half = 1, height = 0.42, z = 0, soft = 0 }) => {
  const h = height * (1 - 0.85 * soft);
  const color = "#" + new THREE.Color(CLAY).lerp(new THREE.Color("#5e3b22"), soft).getHexString();
  if (h < 0.01) return null;
  return (
    <group position={[0, 0, z + 0.25 * soft]}>
      <Block size={[2 * half + 0.1, h, 0.42 + 0.5 * soft]} color={color} position={[0, h / 2, 0]} ink={0.012} />
      {[-0.6, -0.15, 0.35, 0.75].map((x, i) => (
        <Ball key={i} r={0.13} color={color} position={[x * half, h, 0.05]} scale={[1.6, 0.5 * (1 - soft), 1.3]} ink={0.008} />
      ))}
    </group>
  );
};

// ---- Rain: streaks falling over a box (`center`, `size`) while `amount` > 0 ----
export const Rain: React.FC<{ center: V3; size: V3; amount: number; count?: number }> = ({ center, size, amount, count = 160 }) => {
  const frame = useCurrentFrame();
  if (amount <= 0) return null;
  return (
    <group position={center}>
      {Array.from({ length: count }, (_, i) => {
        if (i / count > amount) return null;
        const x = (hash(i * 1.7) - 0.5) * size[0];
        const z = (hash(i * 5.3) - 0.5) * size[2];
        const y = ((((hash(i * 2.9) * size[1] - frame * 0.22) % size[1]) + size[1]) % size[1]) - size[1] / 2;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0, 0, 0.12]}>
            <boxGeometry args={[0.012, 0.32, 0.012]} />
            <meshBasicMaterial color="#d8e8ff" transparent opacity={0.55} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Chute: an open concrete channel along `points` (a spillway or a mill race), with water running
// down it once `water` (0..1) is above zero. `width` inside; walls `wall` high. ----
export const Chute: React.FC<{ points: V3[]; width?: number; wall?: number; water?: number; color?: string }> = ({ points, width = 0.5, wall = 0.18, water = 0, color = DAM_CONCRETE }) => {
  const frame = useCurrentFrame();
  return (
    <group>
      {points.slice(1).map((q, i) => {
        const p = points[i];
        const dx = q[0] - p[0];
        const dy = q[1] - p[1];
        const dz = q[2] - p[2];
        const flat = Math.hypot(dx, dz);
        const len = Math.hypot(flat, dy);
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, flat);
        const mid: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
        return (
          <group key={i} position={mid} rotation={[0, yaw, 0]}>
            <group rotation={[pitch, 0, 0]}>
              <Block size={[width + 0.16, 0.08, len + 0.08]} color={color} position={[0, -0.04, 0]} ink={0.01} />
              {[-1, 1].map((s) => (
                <Block key={s} size={[0.08, wall, len + 0.08]} color={color} position={[s * (width / 2 + 0.04), wall / 2 - 0.04, 0]} ink={0.01} />
              ))}
              {water > 0 && (
                <group>
                  <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[width, len + 0.06]} />
                    <meshBasicMaterial color="#4aa6e6" transparent opacity={0.9 * water} depthWrite={false} />
                  </mesh>
                  {Array.from({ length: 5 }, (_, j) => {
                    const ph = ((frame * 0.03 + j / 5 + i * 0.37) % 1 + 1) % 1;
                    return (
                      <mesh key={j} position={[(hash(j * 4.1 + i) - 0.5) * width * 0.7, 0.035, -len / 2 + ph * len]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[0.05, 0.22]} />
                        <meshBasicMaterial color="#d8f0ff" transparent opacity={0.8 * water * Math.sin(ph * Math.PI)} depthWrite={false} />
                      </mesh>
                    );
                  })}
                </group>
              )}
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ---- kit/props/Farm.tsx ----
// Batch 5: the farm. Same contract as every prop: `at` is the word's frame, the prop pops in,
// its own moment ends on `at` (or starts on it, for things that pour or spill), then it holds.

const farmBefore = (at: number | undefined, n: number) => (at === undefined ? undefined : at - n);
const SOIL = "#7c5233";
const STEM = "#2f9a63";
const LEAF = "#4cbf7a";

// Four-point sparkle ring, scaled by a burst value.
const Sparkles: React.FC<{ b: number; r?: number; color?: string; y?: number }> = ({ b, r = 0.3, color = "#fff6c9", y = 0 }) =>
  b <= 0 ? null : (
    <group position={[0, y, 0.05]}>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const d = r + (1 - b) * 0.25;
        return <Ball key={i} r={0.035 * b} color={color} position={[Math.cos(a) * d, Math.sin(a) * d, 0]} ink={0} />;
      })}
    </group>
  );

// ---- GoldCoin: spins in edge-on, lands facing the camera on `at`, glints ----
export const GoldCoin: React.FC<Common & { mark?: string }> = ({ mark = "★", ...c }) => {
  const frame = useCurrentFrame();
  const spin = span(frame, farmBefore(c.at, 14), c.at, easeInOut);
  const b = burst(frame, c.at, 12);
  const R = 0.22;
  return (
    <Pop {...c}>
      <group position={[0, R + 0.02, 0]} rotation={[0, (1 - spin) * Math.PI * 4, 0]}>
        <Cyl r={R} h={0.04} color={GOLD} rotation={[Math.PI / 2, 0, 0]} seg={36} ink={0.012} />
        <Ring r={R * 0.78} tube={0.012} color={GOLD_DARK} position={[0, 0, 0.022]} />
        <Ring r={R * 0.78} tube={0.012} color={GOLD_DARK} position={[0, 0, -0.022]} />
        <Cyl r={R * 0.42} h={0.05} color="#f7d677" rotation={[Math.PI / 2, 0, 0]} seg={5} ink={0.008} />
        {mark && <Ball r={0.03} color="#fff3c4" position={[-R * 0.45, R * 0.45, 0.03]} ink={0} />}
      </group>
      <Sparkles b={b} r={0.3} y={R} />
    </Pop>
  );
};

// ---- SeedPouch: tied cloth sack; seeds spill out from `at` and fall to the ground ----
export const SeedPouch: React.FC<Common & { color?: string }> = ({ color = "#d9b98a", ...c }) => {
  const frame = useCurrentFrame();
  const tip = span(frame, farmBefore(c.at, 8), c.at, easeInOut);
  const t = c.at === undefined ? 0 : Math.max(0, frame - c.at);
  return (
    <Pop {...c}>
      <group position={[0, 0.2, 0]} rotation={[0, 0, -tip * 0.9]}>
        <Ball r={0.18} color={color} scale={[1, 1.05, 0.9]} />
        <Cyl r={0.06} rTop={0.09} h={0.08} color={color} position={[0, 0.2, 0]} ink={0.01} />
        <Ring r={0.07} tube={0.014} color={CLOTH.red} position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <Block size={[0.12, 0.03, 0.01]} color={CLOTH.red} position={[0.06, 0.13, 0.08]} rotation={[0, 0, -0.6]} ink={0} />
      </group>
      {/* Seeds pour from the mouth for ~1 s after `at` */}
      {c.at !== undefined &&
        Array.from({ length: 10 }, (_, i) => {
          const life = t - i * 2.5;
          if (life < 0) return null;
          const fall = Math.min(1, life / 12);
          const x = 0.24 + (hash(i * 3) - 0.5) * 0.08 + fall * 0.05;
          const y = 0.34 - fall * 0.32;
          return <Ball key={i} r={0.022} color="#6b4630" position={[x, y, (hash(i * 7) - 0.5) * 0.12]} scale={[1, 0.7, 1]} ink={0.004} />;
        })}
    </Pop>
  );
};

// ---- Crop: sprout grows into the plant, its vegetable pops on `at` ----
export type CropKind = "tomato" | "carrot" | "cabbage" | "pumpkin";
const CropBody: React.FC<{ kind: CropKind; grow: number; ripe: number }> = ({ kind, grow, ripe }) => {
  if (kind === "tomato") {
    const h = 0.1 + grow * 0.45;
    return (
      <group>
        <Cyl r={0.012} h={h + 0.1} color="#9a7a55" position={[0.06, (h + 0.1) / 2, -0.03]} ink={0.004} />
        <Cyl r={0.016} h={h} color={STEM} position={[0, h / 2, 0]} ink={0.005} />
        {[0.35, 0.6, 0.85].map((f, i) => (
          <Ball key={i} r={0.09 * grow} color={LEAF} position={[(i % 2 ? -1 : 1) * 0.07, h * f, 0]} scale={[1.2, 0.6, 0.8]} ink={0.006} />
        ))}
        {[[-0.08, 0.45, 0.06], [0.09, 0.62, 0.05], [-0.02, 0.78, 0.08]].map(([x, f, z], i) => (
          <Ball key={`t${i}`} r={0.055 * ripe} color={CLOTH.red} position={[x, h * f, z]} ink={0.008} />
        ))}
      </group>
    );
  }
  if (kind === "carrot") {
    return (
      <group>
        <Cyl r={0.05 * ripe} rTop={0.005} h={0.14 * ripe} color="#f08a2c" position={[0, 0.03, 0]} rotation={[Math.PI, 0, 0]} ink={0.006} />
        {[-0.35, 0, 0.35].map((a, i) => (
          <Ball key={i} r={0.06} color={LEAF} position={[Math.sin(a) * 0.06 * grow, 0.06 + 0.12 * grow, 0]} scale={[0.35, 1.6 * grow + 0.1, 0.35]} rotation={[0, 0, -a]} ink={0.005} />
        ))}
      </group>
    );
  }
  if (kind === "cabbage") {
    const s = 0.35 + grow * 0.65;
    return (
      <group scale={s}>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2;
          return <Ball key={i} r={0.11} color="#8fd18a" position={[Math.cos(a) * 0.09, 0.07, Math.sin(a) * 0.09]} scale={[1, 0.55, 1]} rotation={[0, -a, 0.5]} ink={0.006} />;
        })}
        <Ball r={0.1 * (0.3 + ripe * 0.7)} color="#c7ecb0" position={[0, 0.12, 0]} ink={0.008} />
      </group>
    );
  }
  // pumpkin
  return (
    <group>
      <Cyl r={0.012} h={0.5 * grow} color={STEM} position={[-0.15, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} ink={0.004} />
      {[-0.3, 0.05].map((x, i) => (
        <Ball key={i} r={0.08 * grow} color={LEAF} position={[x, 0.05, i ? -0.06 : 0.05]} scale={[1.2, 0.4, 1]} ink={0.006} />
      ))}
      <group position={[0.05, 0.11 * ripe, 0.05]} scale={ripe}>
        <Ball r={0.13} color="#f28c28" scale={[1.25, 0.85, 1.1]} ink={0.01} />
        <Cyl r={0.018} h={0.07} color="#5c7a2a" position={[0, 0.13, 0]} ink={0.005} />
      </group>
    </group>
  );
};
export const Crop: React.FC<Common & { kind?: CropKind }> = ({ kind = "tomato", ...c }) => {
  const frame = useCurrentFrame();
  const grow = 0.15 + 0.85 * span(frame, farmBefore(c.at, 16), farmBefore(c.at, 4));
  const ripe = span(frame, farmBefore(c.at, 6), c.at);
  return (
    <Pop {...c}>
      <Ball r={0.12} color={SOIL} position={[0, 0, 0]} scale={[1, 0.25, 1]} ink={0} />
      <CropBody kind={kind} grow={grow} ripe={ripe} />
    </Pop>
  );
};

// ---- CropRow: `n` crops across x, each a few frames after the last; the last lands on `at` ----
export const CropRow: React.FC<Common & { kind?: CropKind; n?: number; gap?: number; stagger?: number }> = ({ kind = "tomato", n = 5, gap = 0.5, stagger = 3, at, position, rotation, scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    {Array.from({ length: n }, (_, i) => (
      <Crop key={i} kind={kind} at={at === undefined ? undefined : at - (n - 1 - i) * stagger} position={[(i - (n - 1) / 2) * gap, 0, 0]} />
    ))}
  </group>
);

// ---- FruitTree: trunk rises, canopy swells, fruit pops in on `at` ----
export const FruitTree: React.FC<Common & { fruit?: string }> = ({ fruit = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  const grow = 0.2 + 0.8 * span(frame, farmBefore(c.at, 18), farmBefore(c.at, 6));
  const ripe = span(frame, farmBefore(c.at, 6), c.at);
  const b = burst(frame, c.at, 10);
  const H = 1.1 * grow;
  return (
    <Pop {...c}>
      <Cyl r={0.08} rTop={0.06} h={H} color="#6b4630" position={[0, H / 2, 0]} />
      <group position={[0, H, 0]} scale={grow}>
        <Ball r={0.5} color={CLOTH.green} position={[0, 0.25, 0]} />
        <Ball r={0.36} color="#3fa86a" position={[-0.38, 0.05, 0.05]} />
        <Ball r={0.36} color="#3fa86a" position={[0.4, 0.08, 0]} />
        {[[-0.25, 0.3, 0.42], [0.2, 0.05, 0.45], [0.42, 0.3, 0.3], [-0.05, 0.55, 0.35], [-0.5, 0.0, 0.3], [0.05, 0.2, 0.5]].map(([x, y, z], i) => (
          <Ball key={i} r={0.07 * ripe} color={fruit} position={[x, y, z]} ink={0.008} />
        ))}
        <Sparkles b={b} r={0.55} y={0.2} color="#fff6c9" />
      </group>
    </Pop>
  );
};

// ---- Hoe: raised, then chops down into the soil on `at`; clods jump ----
export const Hoe: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const swing = span(frame, farmBefore(c.at, 6), c.at, easeInOut);
  const b = burst(frame, c.at, 10);
  const lift = 1 - swing;
  return (
    <Pop {...c}>
      <group rotation={[0, 0, 0.35 + lift * 1.0]}>
        <Cyl r={0.022} h={1.1} color="#b07a45" position={[0, 0.55, 0]} ink={0.008} />
        <Block size={[0.2, 0.05, 0.14]} color="#8a8f99" position={[-0.08, 0.04, 0]} rotation={[0, 0, 0.2]} ink={0.008} />
      </group>
      {b > 0 &&
        Array.from({ length: 5 }, (_, i) => {
          const a = Math.PI * (0.2 + 0.15 * i);
          const d = (1 - b) * 0.25;
          return <Ball key={i} r={0.03 * b + 0.01} color={SOIL} position={[-0.15 + Math.cos(a) * d, 0.03 + Math.sin(a) * d * 0.9 - (1 - b) * (1 - b) * 0.1, 0.05]} ink={0} />;
        })}
    </Pop>
  );
};

// ---- WateringCan: tips forward to pour on `at`, water drops fall for ~1 s ----
export const WateringCan: React.FC<Common & { color?: string }> = ({ color = CLOTH.blue, ...c }) => {
  const frame = useCurrentFrame();
  const tilt = span(frame, farmBefore(c.at, 8), c.at, easeInOut);
  const t = c.at === undefined ? -1 : frame - c.at;
  const pouring = t >= 0 && t < 36;
  return (
    <Pop {...c}>
      <group position={[0, 0.2, 0]} rotation={[0, 0, -tilt * 0.6]}>
        <Cyl r={0.17} rTop={0.15} h={0.3} color={color} seg={28} />
        <Cyl r={0.025} rTop={0.035} h={0.36} color={color} position={[0.24, 0.05, 0]} rotation={[0, 0, -1.0]} ink={0.008} />
        <Cyl r={0.055} h={0.03} color={color} position={[0.4, 0.15, 0]} rotation={[0, 0, -1.0]} ink={0.006} />
        <Ring r={0.11} tube={0.018} arc={Math.PI} color={color} position={[-0.05, 0.15, 0]} rotation={[0, 0, 0.3]} />
      </group>
      {pouring &&
        Array.from({ length: 8 }, (_, i) => {
          const life = ((t + i * 4) % 14) / 14;
          const x = 0.46 + (hash(i * 5) - 0.5) * 0.08;
          return <Ball key={i} r={0.022} color="#7cc8ff" position={[x + life * 0.04, 0.18 - life * 0.38, (hash(i * 9) - 0.5) * 0.1]} scale={[0.8, 1.3, 0.8]} ink={0} />;
        })}
    </Pop>
  );
};

// ---- DigSpot: a hole with a soil heap beside it; clods fly out on `at` ----
export const DigSpot: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const heap = span(frame, farmBefore(c.at, 10), c.at);
  const b = burst(frame, c.at, 12);
  return (
    <Pop {...c}>
      <Cyl r={0.28} h={0.02} color="#3d2818" position={[0, 0.005, 0]} seg={28} ink={0} />
      <Ring r={0.28} tube={0.035} color={SOIL} position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} ink={0} />
      <Ball r={0.22} color="#8f6340" position={[0.45, 0, -0.05]} scale={[1.2, 0.35 + heap * 0.35, 1]} ink={0.006} />
      {b > 0 &&
        Array.from({ length: 6 }, (_, i) => {
          const a = Math.PI * (0.15 + 0.13 * i);
          const d = (1 - b) * 0.4;
          return <Ball key={i} r={0.035} color={SOIL} position={[Math.cos(a) * d * 1.2, 0.05 + Math.sin(a) * d - (1 - b) * (1 - b) * 0.2, 0.05]} ink={0} />;
        })}
    </Pop>
  );
};

// ---- kit/props/Market.tsx ----
// Batch 6: the market and daydreams. Same contract as every prop: `at` is the word's frame, the prop
// pops in, its own moment ends on `at` (or starts on it, for steam and spills), then it holds.

const mktBefore = (at: number | undefined, n: number) => (at === undefined ? undefined : at - n);

// ---- ThoughtBubble: three trail puffs pop one after another, the cloud blooms on `at`; children sit inside ----
// Put it above-left or above-right of a head; `flip` sends the trail down to the right instead of the left.
export const ThoughtBubble: React.FC<Common & { flip?: boolean; color?: string; children?: React.ReactNode }> = ({ flip = false, color = "#ffffff", children, ...c }) => {
  const frame = useCurrentFrame();
  const at = c.at;
  const dir = flip ? 1 : -1;
  const puff = (k: number) => (at === undefined ? 1 : span(frame, at - 14 + k * 4, at - 10 + k * 4));
  const cloud = span(frame, mktBefore(at, 4), at);
  const bob = Math.sin(frame / 9) * 0.03;
  return (
    <group position={c.position} rotation={c.rotation} scale={c.scale ?? 1}>
      {[0, 1, 2].map((k) => {
        const s = puff(k);
        return s <= 0.01 ? null : <Ball key={k} r={(0.05 + k * 0.035) * s} color={color} position={[dir * (0.75 - k * 0.22), -0.95 + k * 0.24, 0]} ink={0.012} />;
      })}
      {cloud > 0.01 && (
        <group position={[0, bob, 0]} scale={cloud}>
          {/* glow disc */}
          <Cyl r={1.0} h={0.01} color="#fff6c9" position={[0, 0, -0.25]} rotation={[Math.PI / 2, 0, 0]} seg={36} ink={0} />
          <Ball r={0.42} color={color} position={[0, 0, -0.1]} scale={[1.55, 1, 0.45]} ink={0.02} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <Ball key={i} r={0.24} color={color} position={[Math.cos(a) * 0.58, Math.sin(a) * 0.36, -0.12]} scale={[1, 1, 0.45]} ink={0.02} />;
          })}
          <group position={[0, 0, 0.1]}>{children}</group>
        </group>
      )}
    </group>
  );
};

// ---- FoodBowl: rice and curry on a plate; steam curls rise from `at` ----
export const FoodBowl: React.FC<Common & { curry?: string }> = ({ curry = "#e88a2a", ...c }) => {
  const frame = useCurrentFrame();
  const t = c.at === undefined ? frame : frame - c.at;
  const b = burst(frame, c.at, 12);
  return (
    <Pop {...c}>
      <Cyl r={0.36} rTop={0.4} h={0.05} color="#fbf7ee" position={[0, 0.025, 0]} seg={32} />
      <Ring r={0.33} tube={0.014} color={CLOTH.blue} position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <Cyl r={0.16} rTop={0.26} h={0.16} color="#c0453a" position={[0, 0.13, 0]} seg={28} />
      <Cyl r={0.24} h={0.02} color={curry} position={[0, 0.21, 0]} seg={28} ink={0} />
      {[0, 1, 2].map((i) => (
        <Ball key={i} r={0.045} color={i === 1 ? "#4cbf7a" : "#c45a2a"} position={[-0.08 + i * 0.08, 0.225, (i - 1) * 0.04]} ink={0.004} />
      ))}
      {/* rice mound */}
      <Ball r={0.13} color="#fffaf0" position={[0.2, 0.1, 0.16]} scale={[1.2, 0.7, 1]} ink={0.012} />
      {/* steam: three wavy puffs that rise and fade */}
      {t >= 0 &&
        [0, 1, 2].map((i) => {
          const life = ((t + i * 10) % 30) / 30;
          return <Ball key={`s${i}`} r={0.06 * (1 - life * 0.5)} color="#ffffff" position={[(i - 1) * 0.1 + Math.sin(life * 6 + i) * 0.04, 0.3 + life * 0.45, 0]} ink={0} />;
        })}
      {b > 0 && <Cyl r={0.5 + (1 - b) * 0.2} h={0.01} color="#fff6c9" position={[0, 0.12, -0.3]} rotation={[Math.PI / 2, 0, 0]} seg={32} ink={0} />}
    </Pop>
  );
};

// ---- Shirt: a kurta on a hanger swings in and settles on `at` ----
export const Shirt: React.FC<Common & { color?: string; trim?: string }> = ({ color = CLOTH.teal, trim = GOLD, ...c }) => {
  const frame = useCurrentFrame();
  const settle = span(frame, mktBefore(c.at, 10), (c.at ?? 0) + 14);
  const swing = c.at === undefined ? 0 : Math.sin(settle * Math.PI * 3) * (1 - settle) * 0.35;
  return (
    <Pop {...c}>
      <group position={[0, 1.0, 0]} rotation={[0, 0, swing]}>
        {/* hook + hanger */}
        <Ring r={0.06} tube={0.012} arc={Math.PI * 1.3} color="#9aa0aa" position={[0, 0.08, 0]} />
        <Cyl r={0.012} h={0.62} color="#8a5a34" position={[0, -0.03, 0]} rotation={[0, 0, Math.PI / 2]} ink={0.004} />
        {/* body */}
        <Block size={[0.5, 0.72, 0.06]} color={color} position={[0, -0.42, 0]} />
        {/* sleeves */}
        <Block size={[0.2, 0.36, 0.05]} color={color} position={[-0.3, -0.2, 0]} rotation={[0, 0, 0.5]} />
        <Block size={[0.2, 0.36, 0.05]} color={color} position={[0.3, -0.2, 0]} rotation={[0, 0, -0.5]} />
        {/* collar placket + trim */}
        <Block size={[0.06, 0.3, 0.02]} color={trim} position={[0, -0.2, 0.04]} ink={0.004} />
        <Block size={[0.5, 0.05, 0.02]} color={trim} position={[0, -0.76, 0.04]} ink={0.004} />
        {[0, 1, 2].map((i) => (
          <Ball key={i} r={0.016} color="#fbf7ee" position={[0, -0.1 - i * 0.09, 0.055]} ink={0} />
        ))}
      </group>
    </Pop>
  );
};

// ---- Basket: a wicker basket; the produce pops in one by one, the last landing on `at` ----
export const Basket: React.FC<Common & { fill?: string[] }> = ({ fill = [CLOTH.red, "#f28c28", "#4cbf7a", "#f2c14e", CLOTH.violet, CLOTH.red, "#4cbf7a"], ...c }) => {
  const frame = useCurrentFrame();
  const b = burst(frame, c.at, 12);
  const spots: V3[] = [
    [-0.16, 0.36, 0.05], [0, 0.38, 0.1], [0.16, 0.36, 0.04], [-0.08, 0.42, -0.08], [0.09, 0.44, -0.06], [0, 0.5, 0], [-0.2, 0.4, -0.12],
  ];
  return (
    <Pop {...c}>
      <Cyl r={0.26} rTop={0.34} h={0.32} color="#c99a5a" position={[0, 0.16, 0]} seg={20} />
      {[0.07, 0.16, 0.25].map((y) => (
        <Ring key={y} r={0.27 + y * 0.25} tube={0.012} color="#9c6b35" position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <Ring r={0.34} tube={0.025} color="#8a5a34" position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* handle */}
      <Ring r={0.3} tube={0.025} arc={Math.PI} color="#8a5a34" position={[0, 0.32, 0]} />
      {fill.map((col, i) => {
        const s = c.at === undefined ? 1 : span(frame, c.at - 14 + i * 2, c.at - 8 + i * 2, easeInOut);
        return s <= 0.01 ? null : <Ball key={i} r={0.1 * s} color={col} position={[spots[i % spots.length][0], spots[i % spots.length][1] + (1 - s) * 0.3, spots[i % spots.length][2]]} ink={0.008} />;
      })}
      {b > 0 &&
        Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 + hash(i);
          const d = 0.45 + (1 - b) * 0.25;
          return <Ball key={`k${i}`} r={0.035 * b} color="#fff6c9" position={[Math.cos(a) * d, 0.45 + Math.sin(a) * d * 0.6, 0.1]} ink={0} />;
        })}
    </Pop>
  );
};

// ---- kit/props/Outdoors.tsx ----
// Batch: outdoor and "big physical event" props — the trucks, swarms, signs and boards that
// news-style explainers cut between. Same rules as the rest: deterministic, frame-driven, `at`
// lands the prop's moment. Instanced props (BallSwarm, BallPour) draw hundreds of balls cheaply.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rnd = (n: number) => {
  const h = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return h - Math.floor(h);
};

const useInstancedPair = (count: number, r: number, color: string) => {
  const body = useMemo(() => new THREE.SphereGeometry(r, 14, 10), [r]);
  const mat = useMemo(() => new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() }), [color]);
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1a24", side: THREE.BackSide }), []);
  const a = useRef<THREE.InstancedMesh>(null);
  const b = useRef<THREE.InstancedMesh>(null);
  return { body, mat, ink, a, b, count };
};

const write = (mesh: THREE.InstancedMesh | null, i: number, m: THREE.Matrix4) => {
  if (mesh) mesh.setMatrixAt(i, m);
};

// ---- BallSwarm: a floating carpet of balls spreading out from `origin` until the area is full ----
// Balls pack on a hex grid over a `size` [w, d] rectangle centred on `position` (put y on the
// water surface). They appear outward from `origin` (local x, z) between `from` and `at`, each with
// a tiny pop and a gentle bob. `fill` 0..1 lets a shot start part-way covered.
export const BallSwarm: React.FC<{
  position?: V3;
  size?: [number, number];
  r?: number;
  color?: string;
  origin?: [number, number];
  from?: number;
  at?: number;
  fill?: number;
  max?: number;
}> = ({ position = [0, 0, 0], size = [8, 8], r = 0.12, color = "#26262c", origin = [0, 0], from = 0, at = 60, fill = 0, max = 2600 }) => {
  const frame = useCurrentFrame();
  const spots = useMemo(() => {
    const out: { x: number; z: number; d: number; s: number }[] = [];
    const dx = r * 2.04;
    const dz = dx * 0.866;
    const cols = Math.floor(size[0] / dx);
    const rows = Math.floor(size[1] / dz);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = -size[0] / 2 + (i + (j % 2) * 0.5 + 0.5) * dx + (rnd(i * 31 + j) - 0.5) * r * 0.15;
        const z = -size[1] / 2 + (j + 0.5) * dz;
        out.push({ x, z, d: Math.hypot(x - origin[0], z - origin[1]), s: rnd(i + j * 977) });
      }
    out.sort((p, q) => p.d - q.d);
    return out.slice(0, max);
  }, [size, r, origin, max]);
  const maxD = spots.length ? spots[spots.length - 1].d : 1;
  const p = Math.max(fill, interpolate(frame, [from, at], [0, 1], { ...clamp, easing: easeOut }));
  const reach = p * (maxD + r * 6);
  const g = useInstancedPair(spots.length, r, color);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    spots.forEach((s, i) => {
      const k = Math.min(1, Math.max(0, (reach - s.d) / (r * 6)));
      const pop = k <= 0 ? 0 : k < 0.7 ? (k / 0.7) * 1.12 : 1.12 - ((k - 0.7) / 0.3) * 0.12;
      const bob = Math.sin(frame * 0.12 + s.s * 6.28) * r * 0.12;
      v.set(s.x, r * 0.55 + bob, s.z);
      sc.setScalar(Math.max(pop, 0.0001));
      m.compose(v, q, sc);
      write(g.a.current, i, m);
      sc.setScalar(Math.max(pop * 1.14, 0.0001));
      m.compose(v, q, sc);
      write(g.b.current, i, m);
    });
    if (g.a.current) g.a.current.instanceMatrix.needsUpdate = true;
    if (g.b.current) g.b.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={position}>
      <instancedMesh ref={g.a} args={[g.body, g.mat, spots.length]} frustumCulled={false} />
      <instancedMesh ref={g.b} args={[g.body, g.ink, spots.length]} frustumCulled={false} />
    </group>
  );
};

// ---- BallPour: a stream of balls tumbling from `from` to `to` (world points) while start..end ----
// Each ball rides a short arc; `rate` balls per frame. Pair with a DumpTruck's tipped bed.
export const BallPour: React.FC<{ from: V3; to: V3; start: number; end: number; r?: number; color?: string; count?: number; spread?: number }> = ({
  from,
  to,
  start,
  end,
  r = 0.12,
  color = "#26262c",
  count = 70,
  spread = 0.5,
}) => {
  const frame = useCurrentFrame();
  const g = useInstancedPair(count, r, color);
  const life = 14;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      // each ball loops the arc every `life` frames; it exists only if it left the bed inside start..end
      const raw = (frame - start) / life + i / count;
      const t = raw - Math.floor(raw);
      const born = frame - t * life;
      const alive = born >= start && born <= end;
      const jx = (rnd(i * 7.1) - 0.5) * spread;
      const jz = (rnd(i * 3.7) - 0.5) * spread;
      v.set(
        from[0] + (to[0] - from[0]) * t + jx,
        from[1] + (to[1] - from[1]) * t * t + Math.sin(t * Math.PI) * 0.4,
        from[2] + (to[2] - from[2]) * t + jz,
      );
      const s = alive ? 1 : 0.0001;
      sc.setScalar(s);
      m.compose(v, q, sc);
      write(g.a.current, i, m);
      sc.setScalar(s * 1.14);
      m.compose(v, q, sc);
      write(g.b.current, i, m);
    }
    if (g.a.current) g.a.current.instanceMatrix.needsUpdate = true;
    if (g.b.current) g.b.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={g.a} args={[g.body, g.mat, count]} frustumCulled={false} />
      <instancedMesh ref={g.b} args={[g.body, g.ink, count]} frustumCulled={false} />
    </group>
  );
};

// ---- DumpTruck: faces +x, ~3.4 long. The bed tips up over the 12 frames ending on `tipAt` ----
// `drive` slides it along x from drive.fromX to the group position over drive.start..drive.end.
// `load` shows a heap of balls in the bed. The bed's rear lip (pour point) sits at local [-1.75, 1.25, 0]
// once tipped — feed that (plus the truck position) into BallPour.from.
export const DumpTruck: React.FC<Common & { color?: string; tipAt?: number; load?: string; drive?: { fromX: number; start: number; end: number } }> = ({
  color = "#ff8a1f",
  tipAt,
  load = "#26262c",
  drive,
  at,
  position = [0, 0, 0],
  rotation,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const tilt = tipAt === undefined ? 0 : interpolate(frame, [tipAt - 12, tipAt], [0, 0.75], { ...clamp, easing: easeOut });
  const dx = drive ? interpolate(frame, [drive.start, drive.end], [drive.fromX - position[0], 0], { ...clamp, easing: easeOut }) : 0;
  const roll = drive ? -dx / 0.42 : 0;
  const shake = drive && frame < drive.end ? Math.sin(frame * 1.7) * 0.012 : 0;
  return (
    <Pop at={at} position={[position[0] + dx, position[1] + shake, position[2]]} rotation={rotation} scale={scale}>
      {/* chassis */}
      <Block size={[3.4, 0.25, 1.3]} color="#3a3d48" position={[0, 0.55, 0]} />
      {/* cab */}
      <Block size={[1.0, 1.15, 1.35]} color={color} position={[1.15, 1.22, 0]} />
      <Block size={[0.05, 0.5, 1.1]} color="#bfe8ff" position={[1.66, 1.45, 0]} ink={0.012} />
      <Block size={[0.6, 0.45, 0.05]} color="#bfe8ff" position={[1.2, 1.45, 0.68]} ink={0.012} />
      <Block size={[0.12, 0.3, 1.2]} color="#e8e8e8" position={[1.7, 0.75, 0]} ink={0.012} />
      <Ball r={0.07} color="#fff3b0" position={[1.72, 0.85, 0.45]} ink={0.01} />
      <Ball r={0.07} color="#fff3b0" position={[1.72, 0.85, -0.45]} ink={0.01} />
      {/* wheels */}
      {[1.15, -0.55, -1.25].map((x) =>
        [0.62, -0.62].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.42, z]} rotation={[Math.PI / 2, roll, 0]}>
            <Cyl r={0.42} h={0.3} color="#25252b" />
            <Cyl r={0.2} h={0.32} color="#c9c9cf" ink={0.01} />
          </group>
        )),
      )}
      {/* bed, hinged at the rear */}
      <group position={[-1.75, 0.72, 0]} rotation={[0, 0, tilt]}>
        <group position={[1.15, 0, 0]}>
          <Block size={[2.3, 0.1, 1.35]} color={color} position={[0, 0.05, 0]} />
          <Block size={[2.3, 0.6, 0.08]} color={color} position={[0, 0.35, 0.66]} />
          <Block size={[2.3, 0.6, 0.08]} color={color} position={[0, 0.35, -0.66]} />
          <Block size={[0.08, 0.75, 1.35]} color={color} position={[1.13, 0.42, 0]} />
          {/* ribbing */}
          {[-0.7, 0, 0.7].map((x) => (
            <Block key={x} size={[0.06, 0.6, 0.02]} color="#d96f12" position={[x, 0.35, 0.71]} ink={0} />
          ))}
          {tilt < 0.6 &&
            [-0.75, -0.35, 0.05, 0.45, 0.85].map((x, i) =>
              [-0.4, 0, 0.4].map((z, j) => <Ball key={`${i}${j}`} r={0.15} color={load} position={[x + (j % 2) * 0.15, 0.62 + ((i + j) % 2) * 0.1, z]} ink={0.012} />),
            )}
        </group>
      </group>
    </Pop>
  );
};

// ---- Signboard: road sign, warning diamond, billboard or sticky note with up to two lines ----
export const Signboard: React.FC<Common & { kind?: "highway" | "warning" | "billboard" | "note"; text: string; sub?: string; accent?: string }> = ({
  kind = "billboard",
  text,
  sub,
  accent = CLOTH.red,
  ...c
}) => {
  if (kind === "warning")
    return (
      <Pop {...c}>
        <Cyl r={0.04} h={1.4} color="#9aa0aa" position={[0, 0.7, -0.05]} ink={0.012} />
        <group position={[0, 1.75, 0]} rotation={[0, 0, Math.PI / 4]}>
          <Block size={[0.9, 0.9, 0.05]} color="#1d1a24" ink={0} />
          <Block size={[0.82, 0.82, 0.06]} color="#ffd23f" ink={0} />
        </group>
        <PropLabel text={text} w={0.85} h={0.26} color={INK} position={[0, 1.8, 0.05]} />
        {sub && <PropLabel text={sub} w={0.6} h={0.16} color={INK} position={[0, 1.58, 0.05]} />}
      </Pop>
    );
  if (kind === "highway")
    return (
      <Pop {...c}>
        {[-0.8, 0.8].map((x) => (
          <Cyl key={x} r={0.05} h={2.2} color="#9aa0aa" position={[x, 1.1, -0.06]} ink={0.012} />
        ))}
        <Block size={[2.2, 1.0, 0.06]} color="#1f7a46" position={[0, 2.4, 0]} />
        <Block size={[2.08, 0.88, 0.065]} color="#ffffff" position={[0, 2.4, 0]} ink={0} />
        <Block size={[2.02, 0.82, 0.07]} color="#1f7a46" position={[0, 2.4, 0]} ink={0} />
        <PropLabel text={text} w={1.9} h={sub ? 0.4 : 0.6} color="#ffffff" position={[0, sub ? 2.52 : 2.4, 0.04]} />
        {sub && <PropLabel text={sub} w={1.6} h={0.26} color="#ffffff" weight={700} position={[0, 2.18, 0.04]} />}
      </Pop>
    );
  if (kind === "note")
    return (
      <Pop {...c}>
        <Block size={[1.0, 1.0, 0.02]} color="#ffe873" rotation={[0, 0, 0.04]} ink={0.012} />
        <PropLabel text={text} w={0.9} h={0.32} color={INK} position={[0, sub ? 0.12 : 0, 0.02]} />
        {sub && <PropLabel text={sub} w={0.8} h={0.2} color={accent} position={[0, -0.2, 0.02]} />}
      </Pop>
    );
  return (
    <Pop {...c}>
      {[-1.1, 1.1].map((x) => (
        <Block key={x} size={[0.12, 2.0, 0.12]} color="#6b6f7a" position={[x, 1.0, -0.1]} ink={0.015} />
      ))}
      <Block size={[3.0, 1.5, 0.1]} color={accent} position={[0, 2.6, 0]} />
      <Block size={[2.8, 1.3, 0.11]} color="#fffdf5" position={[0, 2.6, 0]} ink={0} />
      <PropLabel text={text} w={2.6} h={sub ? 0.62 : 0.9} color={INK} position={[0, sub ? 2.8 : 2.6, 0.07]} />
      {sub && <PropLabel text={sub} w={2.3} h={0.36} color={accent} position={[0, 2.25, 0.07]} />}
    </Pop>
  );
};

// ---- Whiteboard on an easel: lines of text; line `strike` gets a red line drawn through on `strikeAt` ----
// Line `circle` gets a red ring around it instead, drawn on `circleAt`.
export const Whiteboard: React.FC<Common & { lines: string[]; strike?: number; strikeAt?: number; circle?: number; circleAt?: number; title?: string }> = ({
  lines,
  strike,
  strikeAt,
  circle,
  circleAt,
  title,
  ...c
}) => {
  const frame = useCurrentFrame();
  const top = title ? 2.05 : 2.15;
  const step = Math.min(0.32, (title ? 1.05 : 1.25) / Math.max(1, lines.length));
  const y = (i: number) => top - (title ? 0.32 : 0) - i * step;
  const sw = strikeAt === undefined ? 1 : interpolate(frame, [strikeAt - 6, strikeAt], [0, 1], clamp);
  const cr = circleAt === undefined ? 1 : interpolate(frame, [circleAt - 8, circleAt], [0, 1], clamp);
  const ring = useMemo(() => new THREE.RingGeometry(0.98, 1.0, 48, 1, 0, Math.PI * 2 * Math.max(0.001, cr)), [cr]);
  return (
    <Pop {...c}>
      {[-0.7, 0.7].map((x) => (
        <Block key={x} size={[0.07, 2.4, 0.07]} color="#8a8f9a" position={[x, 1.2, -0.12]} rotation={[0.08, 0, 0]} ink={0.012} />
      ))}
      <Block size={[2.0, 1.45, 0.08]} color="#8a8f9a" position={[0, 1.7, 0]} />
      <Block size={[1.9, 1.35, 0.085]} color="#ffffff" position={[0, 1.7, 0]} ink={0} />
      <Block size={[1.9, 0.06, 0.16]} color="#8a8f9a" position={[0, 0.98, 0.06]} ink={0.01} />
      {title && <PropLabel text={title} w={1.6} h={0.24} color={CLOTH.blue} position={[0, top, 0.05]} />}
      {lines.map((l, i) => (
        <PropLabel key={i} text={l} w={1.7} h={step * 0.78} color={INK} weight={800} position={[0, y(i), 0.05]} />
      ))}
      {strike !== undefined && (
        <Block size={[1.75 * sw, 0.05, 0.01]} color="#e2433a" position={[-0.875 + (1.75 * sw) / 2, y(strike), 0.06]} rotation={[0, 0, -0.04]} ink={0} />
      )}
      {circle !== undefined && (
        <mesh geometry={ring} position={[0, y(circle), 0.06]} scale={[0.9, step * 0.75, 1]}>
          <meshBasicMaterial color="#e2433a" toneMapped={false} />
        </mesh>
      )}
    </Pop>
  );
};

// ---- Bottle of water with a label; `level` 0..1 is how full it is ----
export const Bottle: React.FC<Common & { text?: string; level?: number; color?: string }> = ({ text = "WATER", level = 0.85, color = "#7cc6f2", ...c }) => (
  <Pop {...c}>
    <Cyl r={0.17} h={0.75} color="#d9f1ff" position={[0, 0.375, 0]} ink={0.015} />
    <Cyl r={0.165} h={0.72 * level} color={color} position={[0, (0.72 * level) / 2 + 0.01, 0]} ink={0} />
    <Cyl r={0.17} rTop={0.06} h={0.18} color="#d9f1ff" position={[0, 0.84, 0]} ink={0.015} />
    <Cyl r={0.065} h={0.09} color={CLOTH.blue} position={[0, 0.97, 0]} ink={0.012} />
    <Cyl r={0.175} h={0.24} color="#ffffff" position={[0, 0.42, 0]} ink={0.01} />
    <PropLabel text={text} w={0.3} h={0.1} color={CLOTH.blue} position={[0, 0.42, 0.18]} />
  </Pop>
);

// ---- Seagull: flaps its wings, glides along x at `speed` units per frame from its position ----
export const Seagull: React.FC<Common & { speed?: number }> = ({ speed = 0.03, at, position = [0, 3, -2], rotation, scale = 1 }) => {
  const frame = useCurrentFrame();
  const flap = Math.sin(frame * 0.5) * 0.6;
  const x = position[0] + frame * speed;
  const y = position[1] + Math.sin(frame * 0.08) * 0.15;
  return (
    <Pop at={at} position={[x, y, position[2]]} rotation={rotation} scale={scale}>
      <Ball r={0.14} color="#ffffff" scale={[1.8, 0.9, 0.9]} ink={0.015} />
      <Ball r={0.09} color="#ffffff" position={[0.24, 0.07, 0]} ink={0.015} />
      <Block size={[0.1, 0.03, 0.04]} color="#ffb020" position={[0.35, 0.06, 0]} ink={0.008} />
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0.04, 0.06 * s]} rotation={[s * flap, 0, 0]}>
          <Block size={[0.22, 0.02, 0.4]} color="#e9eef3" position={[0, 0, 0.2 * s]} ink={0.012} />
          <Block size={[0.1, 0.021, 0.12]} color="#2f3445" position={[-0.02, 0, 0.36 * s]} ink={0} />
        </group>
      ))}
    </Pop>
  );
};

// ---- Price tag: a big swinging tag with a price, for "it cost just $X" beats ----
export const PriceTag: React.FC<Common & { text: string; color?: string }> = ({ text, color = "#ffd23f", ...c }) => {
  const frame = useCurrentFrame();
  const swing = Math.sin(frame * 0.15) * 0.08;
  return (
    <Pop {...c}>
      <group rotation={[0, 0, swing]}>
        <Cyl r={0.012} h={0.5} color="#c9c9cf" position={[0, -0.25, 0]} ink={0.006} />
        <group position={[0, -0.85, 0]}>
          <Block size={[1.1, 0.7, 0.04]} color={color} />
          <Ball r={0.05} color="#ffffff" position={[0, 0.25, 0.03]} ink={0.008} />
          <PropLabel text={text} w={0.95} h={0.4} color={INK} position={[0, -0.06, 0.03]} />
        </group>
      </group>
    </Pop>
  );
};

// ---- kit/props/Tools.tsx ----
// Batch 4 of the general props: the world, fairness, systems, measuring, growth, chance,
// safety and access. Same contract: `at` is the word's frame, the prop pops in and its own
// moment ends on it, then it holds.

const toolBefore = (at: number | undefined, n: number) => (at === undefined ? undefined : at - n);

// ---- Globe: spins one and a half turns, then a red pin drops into it on `at` ----
const LAND: V3[] = [
  [0.35, 0.45, 0.82], [0.1, 0.55, 0.83], [0.45, 0.1, 0.89], [0.3, -0.25, 0.92],
  [-0.55, 0.3, 0.78], [-0.6, -0.1, 0.79], [-0.35, -0.5, 0.79], [0.75, 0.3, -0.6],
  [-0.2, 0.4, -0.89], [0.2, -0.6, -0.77], [-0.85, 0.1, -0.5], [0.9, -0.2, 0.38],
];
export const Globe: React.FC<Common & { pin?: string }> = ({ pin = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  const spin = span(frame, toolBefore(c.at, 20), toolBefore(c.at, 6), easeInOut);
  const drop = span(frame, toolBefore(c.at, 6), c.at);
  const b = burst(frame, c.at, 10);
  const R = 0.32;
  const tip: V3 = [0.12, 0.3, 0.95];
  const n = Math.hypot(...tip);
  const d: V3 = [tip[0] / n, tip[1] / n, tip[2] / n];
  return (
    <Pop {...c}>
      <Cyl r={0.17} h={0.05} color={DARK} position={[0, 0.025, 0]} ink={0.01} />
      <Cyl r={0.025} h={0.14} color={GOLD_DARK} position={[0, 0.12, 0]} ink={0.008} />
      <group position={[0, 0.54, 0]} rotation={[0, 0, -0.35]}>
        <Ring r={R + 0.05} tube={0.016} arc={Math.PI * 1.15} color={GOLD} rotation={[0, 0, -Math.PI * 0.575]} />
        <group rotation={[0, (spin - 1) * Math.PI * 3, 0]}>
          <Ball r={R} color={CLOTH.blue} ink={0.012} />
          {LAND.map((p, i) => {
            const k = Math.hypot(...p);
            return <Ball key={i} r={0.075 + (i % 3) * 0.015} scale={[1, 0.8, 1]} color={CLOTH.green} position={[(p[0] / k) * R * 0.9, (p[1] / k) * R * 0.9, (p[2] / k) * R * 0.9]} ink={0} />;
          })}
        </group>
      </group>
      {/* the pin falls straight down and stops on the surface on `at` */}
      {drop > 0.01 && (
        <group position={[d[0] * R, 0.54 + d[1] * R + (1 - drop) * 0.9, d[2] * R]}>
          <Cyl r={0.012} h={0.16} color="#9aa0aa" position={[0, 0.08, 0]} ink={0.004} />
          <Ball r={0.055} color={pin} position={[0, 0.17, 0]} ink={0.01} />
        </group>
      )}
      {b > 0 && <Ring r={0.08 + (1 - b) * 0.18} tube={0.012 * b + 0.002} color={pin} position={[d[0] * R, 0.54 + d[1] * R + 0.01, d[2] * R + 0.02]} rotation={[-Math.PI / 2 + 0.5, 0, 0]} ink={0} />}
    </Pop>
  );
};

// ---- BalanceScale: the beam swings and settles tipped toward the heavy side on `at` ----
export const BalanceScale: React.FC<Common & { heavy?: "left" | "right" }> = ({ heavy = "left", ...c }) => {
  const frame = useCurrentFrame();
  const u = span(frame, toolBefore(c.at, 16), c.at, (x) => x);
  const target = (heavy === "left" ? 1 : -1) * 0.28;
  const tilt = target * (1 - (1 - u) * (1 - u) * Math.cos(3 * Math.PI * u));
  const L = 0.42;
  const top = 0.72;
  // a positive tilt turns the beam anticlockwise, so the left end drops; pans hang level from the ends
  const ends = [-1, 1].map((s) => [s * L * Math.cos(tilt), top + s * L * Math.sin(tilt)] as [number, number]);
  return (
    <Pop {...c}>
      <Block size={[0.36, 0.06, 0.22]} color={DARK} position={[0, 0.03, 0]} ink={0.012} />
      <Cyl r={0.03} h={0.68} color={GOLD_DARK} position={[0, 0.4, 0]} ink={0.008} />
      <Ball r={0.05} color={GOLD} position={[0, top + 0.05, 0]} ink={0.008} />
      <Block size={[L * 2, 0.04, 0.05]} color={GOLD} position={[0, top, 0.02]} rotation={[0, 0, tilt]} ink={0.01} />
      {ends.map(([x, y], i) => (
        <group key={i} position={[x, y, 0.02]}>
          <Stroke p={[0, 0]} q={[-0.11, -0.24]} t={1} w={0.012} color={DARK} />
          <Stroke p={[0, 0]} q={[0.11, -0.24]} t={1} w={0.012} color={DARK} />
          <Cyl r={0.15} rTop={0.16} h={0.035} color={GOLD} position={[0, -0.255, 0]} seg={32} ink={0.01} />
          {i === (heavy === "left" ? 0 : 1) ? (
            <Block size={[0.14, 0.12, 0.12]} color={CLOTH.violet} position={[0, -0.175, 0]} ink={0.01} />
          ) : (
            <Ball r={0.045} color={CLOTH.green} position={[0, -0.195, 0]} ink={0.008} />
          )}
        </group>
      ))}
    </Pop>
  );
};

// ---- Gears: two meshed gears turn together and come to rest on `at` ----
const Gear: React.FC<{ r: number; teeth: number; color: string; angle: number; position: V3 }> = ({ r, teeth, color, angle, position }) => (
  <group position={position} rotation={[0, 0, angle]}>
    <Cyl r={r} h={0.08} color={color} rotation={[Math.PI / 2, 0, 0]} seg={36} ink={0.01} />
    {Array.from({ length: teeth }, (_, i) => {
      const a = (i / teeth) * Math.PI * 2;
      return <Block key={i} size={[0.07, 0.07, 0.08]} color={color} position={[Math.cos(a) * (r + 0.025), Math.sin(a) * (r + 0.025), 0]} rotation={[0, 0, a]} ink={0.008} />;
    })}
    <Cyl r={r * 0.32} h={0.1} color={DARK} rotation={[Math.PI / 2, 0, 0]} ink={0.006} />
    <Block size={[r * 0.9, 0.035, 0.02]} color={PAPER} position={[r * 0.55, 0, 0.045]} ink={0} />
  </group>
);
export const Gears: React.FC<Common> = (c) => {
  const frame = useCurrentFrame();
  const t = span(frame, toolBefore(c.at, 20), c.at, easeInOut);
  const a1 = (t - 1) * Math.PI * 1.2;
  const r1 = 0.24;
  const r2 = 0.16;
  const n1 = 12;
  const n2 = 8;
  const dist = r1 + r2 + 0.065;
  const dir = -0.3;
  const cy = 0.5;
  const p2: V3 = [-0.14 + Math.cos(dir) * dist, cy + Math.sin(dir) * dist, 0];
  // gear 2 turns the other way at the tooth ratio, offset half a tooth so the teeth interlace
  const a2 = -a1 * (n1 / n2) + Math.PI / n2 + dir * (1 + n1 / n2);
  return (
    <Pop {...c}>
      <Block size={[0.6, 0.06, 0.2]} color={DARK} position={[0.05, 0.03, -0.06]} ink={0.012} />
      <Block size={[0.05, cy, 0.05]} color="#4a5068" position={[-0.14, cy / 2 + 0.03, -0.08]} ink={0.008} />
      <Block size={[0.05, p2[1], 0.05]} color="#4a5068" position={[p2[0], p2[1] / 2 + 0.03, -0.08]} ink={0.008} />
      <Gear r={r1} teeth={n1} color={CLOTH.amber} angle={a1} position={[-0.14, cy, 0]} />
      <Gear r={r2} teeth={n2} color={CLOTH.violet} angle={a2} position={p2} />
    </Pop>
  );
};

// ---- Thermometer: the red line climbs to `level` (0–1) on `at` ----
export const Thermometer: React.FC<Common & { level?: number; color?: string }> = ({ level = 0.85, color = CLOTH.red, ...c }) => {
  const frame = useCurrentFrame();
  const rise = span(frame, toolBefore(c.at, 14), c.at);
  const H = 0.62;
  const fill = (0.08 + (level - 0.08) * rise) * H;
  return (
    <Pop {...c}>
      <Ball r={0.11} color={color} position={[0, 0.12, 0]} ink={0.012} />
      <Block size={[0.13, H, 0.08]} color={PAPER} position={[0, 0.2 + H / 2, 0]} ink={0.012} />
      <Ball r={0.065} scale={[1, 1, 0.62]} color={PAPER} position={[0, 0.2 + H, 0]} ink={0.012} />
      <Block size={[0.05, fill + 0.06, 0.02]} color={color} position={[0, 0.17 + (fill + 0.06) / 2, 0.045]} ink={0} />
      {Array.from({ length: 6 }, (_, i) => (
        <Block key={i} size={[i % 2 ? 0.035 : 0.055, 0.012, 0.01]} color={DARK} position={[0.05 - (i % 2 ? 0.01 : 0), 0.28 + i * 0.1, 0.045]} ink={0} />
      ))}
    </Pop>
  );
};

// ---- Plant: a sprout pushes up and its leaves open on `at` ----
const Leaf: React.FC<{ side: number; open: number; y: number; size?: number }> = ({ side, open, y, size = 1 }) => {
  if (open <= 0.02) return null;
  return (
    <group position={[0, y, 0]} rotation={[0, 0, side * (0.15 + open * 0.95)]} scale={open * size}>
      <Ball r={0.1} scale={[0.45, 1, 0.22]} color={CLOTH.green} position={[0, 0.1, 0]} ink={0.008} />
    </group>
  );
};
export const Plant: React.FC<Common & { pot?: string }> = ({ pot = "#c9744a", ...c }) => {
  const frame = useCurrentFrame();
  const grow = span(frame, toolBefore(c.at, 14), toolBefore(c.at, 5));
  const open1 = span(frame, toolBefore(c.at, 9), toolBefore(c.at, 2));
  const open2 = span(frame, toolBefore(c.at, 6), c.at);
  const h = 0.06 + grow * 0.32;
  return (
    <Pop {...c}>
      <Cyl r={0.12} rTop={0.16} h={0.24} color={pot} position={[0, 0.12, 0]} seg={28} ink={0.012} />
      <Cyl r={0.17} h={0.05} color={pot} position={[0, 0.25, 0]} seg={28} ink={0.012} />
      <Cyl r={0.145} h={0.02} color="#5a3d2b" position={[0, 0.27, 0]} seg={28} ink={0} />
      <Cyl r={0.018} h={h} color="#2f9a63" position={[0, 0.27 + h / 2, 0]} ink={0.006} />
      <Leaf side={1} open={open1} y={0.27 + h * 0.45} />
      <Leaf side={-1} open={open1} y={0.27 + h * 0.6} />
      <Leaf side={1} open={open2} y={0.27 + h} size={0.8} />
      <Leaf side={-1} open={open2} y={0.27 + h} size={0.8} />
    </Pop>
  );
};

// ---- Dice: rolls in from the left and lands showing `value` to the camera on `at` ----
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, 1], [1, -1]],
  3: [[-1, 1], [0, 0], [1, -1]],
  4: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]],
};
// which number sits on each face, and the turn of each face's frame so its +z points out
const DICE_FACES: { n: number; rot: V3 }[] = [
  { n: 1, rot: [0, 0, 0] },
  { n: 6, rot: [0, Math.PI, 0] },
  { n: 3, rot: [0, Math.PI / 2, 0] },
  { n: 4, rot: [0, -Math.PI / 2, 0] },
  { n: 2, rot: [-Math.PI / 2, 0, 0] },
  { n: 5, rot: [Math.PI / 2, 0, 0] },
];
// the turn that brings face `value` round to the front
const SHOW: Record<number, V3> = { 1: [0, 0, 0], 6: [0, Math.PI, 0], 3: [0, -Math.PI / 2, 0], 4: [0, Math.PI / 2, 0], 2: [Math.PI / 2, 0, 0], 5: [-Math.PI / 2, 0, 0] };
export const Dice: React.FC<Common & { value?: 1 | 2 | 3 | 4 | 5 | 6; color?: string }> = ({ value = 6, color = PAPER, ...c }) => {
  const frame = useCurrentFrame();
  const u = span(frame, toolBefore(c.at, 16), c.at);
  const S = 0.32;
  const x = (u - 1) * 0.55;
  const hop = Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) * 0.22;
  const roll = (1 - u) * Math.PI * 2;
  const show = SHOW[value];
  return (
    <Pop {...c}>
      <group position={[x, S * 0.68 + hop, 0]} rotation={[-0.2, -0.3, 0]}>
        <group rotation={[0, 0, roll]}>
          <group rotation={show}>
            <Block size={[S, S, S]} color={color} ink={0.014} />
            {DICE_FACES.map((f) => (
              <group key={f.n} rotation={f.rot}>
                {PIPS[f.n].map(([px, py], i) => (
                  <Cyl key={i} r={f.n === 1 ? 0.045 : 0.03} h={0.01} color={f.n === 1 ? CLOTH.red : DARK} position={[px * 0.085, py * 0.085, S / 2 + 0.004]} rotation={[Math.PI / 2, 0, 0]} ink={0} />
                ))}
              </group>
            ))}
          </group>
        </group>
      </group>
    </Pop>
  );
};

// ---- Shield: turns to face you as a check draws across it on `at`; a ring pings out ----
export const Shield: React.FC<Common & { color?: string }> = ({ color = CLOTH.blue, ...c }) => {
  const frame = useCurrentFrame();
  const turn = span(frame, toolBefore(c.at, 12), toolBefore(c.at, 4), easeInOut);
  const tick = span(frame, toolBefore(c.at, 6), c.at);
  const b = burst(frame, c.at, 12);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.3);
    s.quadraticCurveTo(0.14, 0.24, 0.27, 0.27);
    s.lineTo(0.26, 0.02);
    s.quadraticCurveTo(0.22, -0.24, 0, -0.36);
    s.quadraticCurveTo(-0.22, -0.24, -0.26, 0.02);
    s.lineTo(-0.27, 0.27);
    s.quadraticCurveTo(-0.14, 0.24, 0, 0.3);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
    g.center();
    return g;
  }, []);
  const inner = useMemo(() => geo.clone().scale(0.8, 0.8, 1.15), [geo]);
  return (
    <Pop {...c}>
      <group position={[0, 0.42, 0]} rotation={[0, (1 - turn) * -0.9, 0]}>
        <Inked geometry={geo} color={color} ink={0.014} />
        <Inked geometry={inner} color="#2f6fd6" ink={0} position={[0, 0.005, 0.006]} />
        <Stroke p={[-0.12, 0.0]} q={[-0.035, -0.09]} t={Math.min(1, tick * 2.2)} w={0.06} color={PAPER} z={0.065} />
        <Stroke p={[-0.035, -0.09]} q={[0.14, 0.12]} t={Math.max(0, tick * 1.8 - 0.8)} w={0.06} color={PAPER} z={0.066} />
      </group>
      {b > 0 && <Ring r={0.34 + (1 - b) * 0.25} tube={0.016 * b + 0.002} color={CLOTH.green} position={[0, 0.42, -0.02]} ink={0} />}
    </Pop>
  );
};

// ---- Key: slides into a lock plate and turns a quarter on `at`; the plate glows ----
export const Key: React.FC<Common & { color?: string }> = ({ color = GOLD, ...c }) => {
  const frame = useCurrentFrame();
  const slide = span(frame, toolBefore(c.at, 16), toolBefore(c.at, 6));
  const turn = span(frame, toolBefore(c.at, 6), c.at, easeInOut);
  const b = burst(frame, c.at, 12);
  const x = -0.16 + (1 - slide) * 0.4;
  return (
    <Pop {...c}>
      <group rotation={[0, -0.45, 0]}>
        {/* lock plate faces +x; the key comes in from the right along -x */}
        <Block size={[0.08, 0.56, 0.32]} color="#4a5068" position={[-0.32, 0.36, 0]} ink={0.012} />
        <Block size={[0.02, 0.44, 0.22]} color={b > 0 ? "#ffe9a8" : CLOTH.cream} position={[-0.275, 0.36, 0]} ink={0} />
        <Ball r={0.035} scale={[0.4, 1, 1]} color={DARK} position={[-0.264, 0.39, 0]} ink={0} />
        <Block size={[0.012, 0.07, 0.03]} color={DARK} position={[-0.264, 0.345, 0]} ink={0} />
        <group position={[x, 0.39, 0]} rotation={[(1 - turn) * (-Math.PI / 2), 0, 0]}>
          <Cyl r={0.022} h={0.3} color={color} rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} ink={0.008} />
          <Block size={[0.04, 0.06, 0.02]} color={color} position={[-0.09, -0.04, 0]} ink={0.006} />
          <Block size={[0.035, 0.045, 0.02]} color={color} position={[-0.03, -0.035, 0]} ink={0.006} />
          <Ring r={0.075} tube={0.03} color={color} position={[0.22, 0, 0]} ink={0.008} />
        </group>
      </group>
      {b > 0 && <Ring r={0.14 + (1 - b) * 0.22} tube={0.014 * b + 0.002} color={GOLD} position={[-0.29, 0.39, 0.05]} ink={0} />}
    </Pop>
  );
};
