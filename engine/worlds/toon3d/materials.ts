// Unified toon3d material system: deterministic Canvas-2D painterly textures, soft 3-tone toon shader,
// SkyDome (gradient + painted cloud atlas + sun/moon/stars), GlowSprite, thick liquids, and ToonMesh.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { hashStr, mulberry } from "../../core/random.ts";
import type { V3 } from "../../core/types.ts";

export type TexKind =
  | "plaster" | "planks" | "wood" | "stone" | "brick" | "roofTiles"
  | "shingles" | "rock" | "sand" | "grass" | "fabric" | "metal" | "paper" | "none";

export const TEX_KINDS: TexKind[] = [
  "plaster", "planks", "wood", "stone", "brick", "roofTiles",
  "shingles", "rock", "sand", "grass", "fabric", "metal", "paper", "none",
];

export const TILE_METERS: Record<TexKind, number> = {
  plaster: 3, planks: 1.8, wood: 1.4, stone: 2.2, brick: 1.15, roofTiles: 2,
  shingles: 2, rock: 5, sand: 3, grass: 1.6, fabric: 0.4, metal: 1.5, paper: 0.5, none: 1,
};

type Rng = () => number;
type C2 = CanvasRenderingContext2D;
type Painter = (g: C2, S: number, r: Rng) => void;

const rgb = (r: number, g: number, b: number, a = 1) =>
  `rgba(${Math.round(Math.min(1, Math.max(0, r)) * 255)},${Math.round(Math.min(1, Math.max(0, g)) * 255)},${Math.round(Math.min(1, Math.max(0, b)) * 255)},${a})`;
const tone = (v: number, h = 0, a = 1) => rgb(v * (1 + 0.035 * h), v * (1 + 0.005 * h), v * (1 - 0.05 * h), a);
const INK_LINE = (a: number) => rgb(0.3, 0.22, 0.27, a);
const wrap = (S: number, fn: (dx: number, dy: number) => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
const wrapX = (S: number, fn: (dx: number) => void) => { for (const dx of [-S, 0, S]) fn(dx); };
const fillBase = (g: C2, S: number, v: number, h = 0) => { g.fillStyle = tone(v, h); g.fillRect(0, 0, S, S); };

const blob = (g: C2, S: number, x: number, y: number, rx: number, ry: number, col: string, colEdge: string) => {
  wrap(S, (dx, dy) => {
    const cx = x + dx, cy = y + dy;
    if (cx + rx < 0 || cx - rx > S || cy + ry < 0 || cy - ry > S) return;
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, col); gr.addColorStop(1, colEdge);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  });
};
const mottle = (g: C2, S: number, r: Rng, n: number, rMin: number, rMax: number, amp: number) => {
  for (let i = 0; i < n; i++) {
    const light = r() < 0.5, rad = rMin + r() * (rMax - rMin), a = amp * (0.4 + 0.6 * r());
    blob(g, S, r() * S, r() * S, rad, rad * (0.5 + r() * 0.6), light ? tone(1, 1, a) : tone(0.55, -1, a), light ? tone(1, 1, 0) : tone(0.55, -1, 0));
  }
};
const strokes = (g: C2, S: number, r: Rng, n: number, len: number, width: number, amp: number, angle?: number) => {
  g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, a = angle ?? r() * Math.PI, l = len * (0.5 + r());
    g.strokeStyle = r() < 0.5 ? tone(1, 0.6, amp * r()) : tone(0.6, -0.6, amp * r());
    g.lineWidth = width * (0.5 + r());
    const bend = (r() - 0.5) * l * 0.3;
    wrap(S, (dx, dy) => {
      const x0 = x + dx - (Math.cos(a) * l) / 2, y0 = y + dy - (Math.sin(a) * l) / 2;
      const x1 = x + dx + (Math.cos(a) * l) / 2, y1 = y + dy + (Math.sin(a) * l) / 2;
      if (Math.max(x0, x1) < -width || Math.min(x0, x1) > S + width || Math.max(y0, y1) < -width || Math.min(y0, y1) > S + width) return;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x + dx - Math.sin(a) * bend, y + dy + Math.cos(a) * bend, x1, y1); g.stroke();
    });
  }
};
const speckle = (g: C2, S: number, r: Rng, n: number, size: number, amp: number) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? tone(1, 1, amp * r()) : tone(0.45, -1, amp * r());
    g.beginPath(); g.arc(r() * S, r() * S, size * (0.4 + r()), 0, Math.PI * 2); g.fill();
  }
};
const wavyRow = (S: number, y: number, r: Rng, amp: number) => {
  const k1 = 1 + Math.floor(r() * 3), k2 = 3 + Math.floor(r() * 4), p1 = r() * 6.28, p2 = r() * 6.28;
  return (x: number) => y + amp * Math.sin((x / S) * Math.PI * 2 * k1 + p1) + amp * 0.35 * Math.sin((x / S) * Math.PI * 2 * k2 + p2);
};
const grainLines = (g: C2, S: number, r: Rng, x0: number, x1: number, y0: number, y1: number, n: number, amp: number) => {
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const y = y0 + r() * (y1 - y0), w = (y1 - y0) * 0.12 * r(), f = ((1 + Math.floor(r() * 4)) * Math.PI * 2) / S, ph = r() * 6.28;
    g.strokeStyle = r() < 0.75 ? tone(0.55, 1, amp * (0.4 + r() * 0.6)) : tone(1, 1, amp * 0.8);
    g.lineWidth = 0.8 + r() * 1.8;
    g.beginPath();
    for (let x = x0 - 4; x <= x1 + 4; x += 8) {
      const yy = y + Math.sin(x * f + ph) * w;
      if (x === x0 - 4) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
  g.restore();
};

const blocks = (g: C2, S: number, r: Rng, courses: number, wMin: number, wMax: number, mortar: number, bevel: number, vMin: number, vMax: number, running: boolean, irregular: number) => {
  const H = S / courses;
  fillBase(g, S, 0.42, -1);
  for (let i = 0; i < courses; i++) {
    const y0 = i * H;
    const ws: number[] = [];
    let sum = 0;
    while (sum < S - wMin) { const w = running ? (wMin + wMax) / 2 : wMin + r() * (wMax - wMin); ws.push(w); sum += w; }
    const k = S / sum;
    let x = running ? (i % 2 ? -ws[0] * k * 0.5 : 0) : -r() * ws[0] * k;
    for (const w0 of ws) {
      const w = w0 * k, v = vMin + r() * (vMax - vMin), h = r() * 2 - 1;
      const jit = () => (r() - 0.5) * irregular;
      const pts: [number, number][] = [
        [x + mortar / 2 + jit(), y0 + mortar / 2 + jit()], [x + w - mortar / 2 + jit(), y0 + mortar / 2 + jit()],
        [x + w - mortar / 2 + jit(), y0 + H - mortar / 2 + jit()], [x + mortar / 2 + jit(), y0 + H - mortar / 2 + jit()],
      ];
      const rad = Math.min(6, mortar);
      wrapX(S, (dx) => {
        if (x + w + dx < 0 || x + dx > S) return;
        const P = pts.map(([px, py]) => [px + dx, py] as [number, number]);
        const path = () => {
          g.beginPath();
          for (let q = 0; q < 4; q++) {
            const a = P[q], b = P[(q + 1) % 4], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
            if (q === 0) g.moveTo(mx, my);
            g.arcTo(b[0], b[1], (b[0] + P[(q + 2) % 4][0]) / 2, (b[1] + P[(q + 2) % 4][1]) / 2, rad);
          }
          g.closePath();
        };
        path(); g.fillStyle = tone(v, h); g.fill();
        g.save(); path(); g.clip();
        const gr = g.createLinearGradient(0, P[0][1], 0, P[3][1]);
        gr.addColorStop(0, tone(1, 1, bevel)); gr.addColorStop(0.25, tone(1, 1, 0)); gr.addColorStop(0.7, tone(0.4, -1, 0)); gr.addColorStop(1, tone(0.4, -1, bevel * 1.2));
        g.fillStyle = gr; g.fillRect(P[0][0] - 4, P[0][1] - 4, w + 8, H + 8);
        g.restore();
        path(); g.strokeStyle = INK_LINE(0.55); g.lineWidth = 1.6; g.stroke();
      });
      x += w;
    }
  }
};

const rowsOverlap = (g: C2, S: number, r: Rng, rows: number, wMin: number, wMax: number, rounded: boolean) => {
  const H = S / rows;
  fillBase(g, S, 0.35, -1);
  for (let i = rows; i >= -1; i--) {
    const y0 = i * H, ws: number[] = [];
    let sum = 0;
    while (sum < S - wMin) { const w = wMin + r() * (wMax - wMin); ws.push(w); sum += w; }
    const k = S / sum;
    let x = -r() * ws[0] * k;
    for (const w0 of ws) {
      const w = w0 * k, v = 0.78 + r() * 0.2, h = r() * 2 - 1, bot = y0 + H + (rounded ? 0 : (r() - 0.5) * 5);
      for (const dx of [-S, 0, S]) {
        const x0 = x + dx + 1.5, x1 = x + dx + w - 1.5;
        if (x1 < 0 || x0 > S) continue;
        g.beginPath(); g.moveTo(x0, y0 - H * 0.6); g.lineTo(x1, y0 - H * 0.6);
        if (rounded) { g.lineTo(x1, bot - w * 0.25); g.quadraticCurveTo((x0 + x1) / 2, bot + w * 0.22, x0, bot - w * 0.25); }
        else { g.lineTo(x1, bot); g.lineTo(x0, bot + (r() - 0.5) * 3); }
        g.closePath();
        const gr = g.createLinearGradient(0, y0, 0, bot);
        gr.addColorStop(0, tone(v * 0.62, h)); gr.addColorStop(0.35, tone(v * 0.95, h)); gr.addColorStop(1, tone(v * 1.03, h));
        g.fillStyle = gr; g.fill();
        g.strokeStyle = INK_LINE(0.6); g.lineWidth = 1.8; g.stroke();
      }
      x += w;
    }
  }
};

const PAINTERS: Record<string, Painter> = {
  plaster: (g, S, r) => { fillBase(g, S, 0.9, 0.3); mottle(g, S, r, 60, S * 0.08, S * 0.28, 0.2); strokes(g, S, r, 240, S * 0.1, S * 0.035, 0.13); speckle(g, S, r, 700, 1.2, 0.18); },
  planks: (g, S, r) => {
    const rows = 8, H = S / rows; fillBase(g, S, 0.9);
    for (let i = 0; i < rows; i++) {
      const y0 = i * H, seed = Math.floor(r() * 1e9);
      const gr = g.createLinearGradient(0, y0, 0, y0 + H);
      gr.addColorStop(0, tone(0.45, -1, 0.24)); gr.addColorStop(0.3, tone(0.45, -1, 0)); gr.addColorStop(1, tone(1, 1, 0.16));
      g.fillStyle = tone(0.85 + r() * 0.1, (r() * 2 - 1) * 0.5); g.fillRect(0, y0, S, H);
      g.fillStyle = gr; g.fillRect(0, y0, S, H);
      grainLines(g, S, mulberry(seed), 0, S, y0 + 3, y0 + H - 3, 9, 0.22);
      g.fillStyle = INK_LINE(0.8); g.fillRect(0, y0, S, 3);
    }
    mottle(g, S, r, 40, S * 0.05, S * 0.2, 0.06);
  },
  wood: (g, S, r) => {
    fillBase(g, S, 0.88, 0.5);
    const gs = Math.floor(r() * 1e9);
    for (const dy of [-S, 0, S]) grainLines(g, S, mulberry(gs), 0, S, dy, S + dy, 55, 0.28);
    speckle(g, S, r, 260, 1, 0.1);
  },
  stone: (g, S, r) => { blocks(g, S, r, 6, S * 0.18, S * 0.34, 7, 0.22, 0.74, 0.95, false, 5); speckle(g, S, r, 600, 1.2, 0.15); },
  brick: (g, S, r) => { blocks(g, S, r, 16, S / 4.2, S / 4.2, 5, 0.2, 0.72, 0.97, true, 1.5); speckle(g, S, r, 700, 1, 0.16); },
  roofTiles: (g, S, r) => { rowsOverlap(g, S, r, 8, S / 9, S / 7, true); mottle(g, S, r, 32, S * 0.05, S * 0.15, 0.06); },
  shingles: (g, S, r) => { rowsOverlap(g, S, r, 10, S / 14, S / 7, false); strokes(g, S, r, 160, S * 0.04, 1.5, 0.12, Math.PI / 2); },
  rock: (g, S, r) => {
    fillBase(g, S, 0.86);
    const bands = 7, lines = Array.from({ length: bands }, (_, i) => wavyRow(S, (i / bands) * S, r, S * 0.02));
    for (let i = 0; i < bands; i++) {
      const top = lines[i], bot = i + 1 < bands ? lines[i + 1] : (x: number) => lines[0](x) + S;
      g.fillStyle = tone(0.74 + r() * 0.22, r() * 2 - 1);
      g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, top(x)); for (let x = S; x >= 0; x -= 8) g.lineTo(x, bot(x)); g.closePath(); g.fill();
      g.strokeStyle = INK_LINE(0.5); g.lineWidth = 2; g.stroke();
    }
    speckle(g, S, r, 600, 1.3, 0.16);
  },
  sand: (g, S, r) => {
    fillBase(g, S, 0.92, 0.5); mottle(g, S, r, 60, S * 0.06, S * 0.2, 0.14);
    for (let i = 0; i < 12; i++) {
      const l = wavyRow(S, r() * S, r, S * 0.015);
      g.strokeStyle = tone(0.6, -1, 0.12); g.lineWidth = 2;
      g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, l(x)); g.stroke();
    }
    speckle(g, S, r, 2400, 1.3, 0.3);
  },
  grass: (g, S, r) => {
    fillBase(g, S, 0.78, -0.3); mottle(g, S, r, 50, S * 0.06, S * 0.22, 0.22); g.lineCap = "round";
    for (let i = 0; i < 1600; i++) {
      const x = r() * S, y = r() * S, l = 18 + r() * 38, lean = (r() - 0.5) * 10, v = 0.62 + r() * 0.42;
      g.strokeStyle = tone(v, v > 0.9 ? 1.2 : -0.8, 0.72); g.lineWidth = 2 + r() * 2;
      wrap(S, (dx, dy) => {
        const bx = x + dx, by = y + dy;
        if (bx < -30 || bx > S + 30 || by < -30 || by > S + 30) return;
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + lean * 0.3, by - l * 0.6, bx + lean, by - l); g.stroke();
      });
    }
  },
  fabric: (g, S, r) => {
    fillBase(g, S, 0.9, 0.2);
    for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) {
      const odd = (x / 8 + y / 8) % 2;
      g.fillStyle = odd ? tone(1, 0.5, 0.16) : tone(0.5, -0.5, 0.16);
      g.fillRect(x, y, odd ? 8 : 6, odd ? 6 : 8);
    }
    mottle(g, S, r, 45, S * 0.05, S * 0.18, 0.16);
  },
  metal: (g, S, r) => { fillBase(g, S, 0.86, -0.4); mottle(g, S, r, 50, S * 0.05, S * 0.24, 0.18); strokes(g, S, r, 450, S * 0.15, 1.2, 0.2, 0); speckle(g, S, r, 300, 1.2, 0.14); },
  paper: (g, S, r) => { fillBase(g, S, 0.94, 0.6); mottle(g, S, r, 60, S * 0.04, S * 0.2, 0.11); strokes(g, S, r, 400, 10, 0.8, 0.12); speckle(g, S, r, 400, 0.9, 0.12); },
};

const TEX_SIZE: Partial<Record<TexKind, number>> = { fabric: 512, paper: 512 };
const baseCache = new Map<string, THREE.Texture>();
const texCache = new Map<string, THREE.Texture>();

const finish = (tex: THREE.Texture) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
};

export function texture(kind: TexKind, opts: { color?: string; scale?: number; seed?: number } = {}): THREE.Texture {
  const seed = opts.seed ?? 0, scale = opts.scale ?? 1;
  const key = `${kind}|${opts.color ?? ""}|${seed}|${scale}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const bKey = `${kind}|${opts.color ?? ""}|${seed}`;
  let base = baseCache.get(bKey);
  if (!base) {
    const S = kind === "none" ? 4 : TEX_SIZE[kind] ?? 512;
    const cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const g = cv.getContext("2d")!;
    if (kind === "none") { g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, S); }
    else PAINTERS[kind](g, S, mulberry(hashStr(kind) ^ (seed * 7919 + 13)));
    if (opts.color) { g.globalCompositeOperation = "multiply"; g.fillStyle = opts.color; g.fillRect(0, 0, S, S); g.globalCompositeOperation = "source-over"; }
    base = finish(new THREE.CanvasTexture(cv));
    base.name = `toon:${kind}`;
    baseCache.set(bKey, base);
  }
  let tex = base;
  if (scale !== 1) { tex = base.clone(); tex.repeat.set(scale, scale); tex.needsUpdate = true; }
  texCache.set(key, tex);
  return tex;
}

export const toonLook = {
  uShadowTint: { value: new THREE.Color(1.03, 0.86, 1.09) },
  uShadowAmt: { value: 0.75 },
  uHiTint: { value: new THREE.Color(1.08, 1.0, 0.86) },
  uHiAmt: { value: 0.7 },
  uRimColor: { value: new THREE.Color("#ffd9b0") },
  uRimAmt: { value: 0.22 },
  uPaint: { value: 0.07 },
};

export const setToonLook = (o: { shadowTint?: V3; shadowAmt?: number; hiTint?: V3; hiAmt?: number; rimColor?: string; rimAmt?: number; paint?: number }) => {
  if (o.paint !== undefined) toonLook.uPaint.value = o.paint;
  if (o.shadowTint) toonLook.uShadowTint.value.setRGB(...o.shadowTint);
  if (o.shadowAmt !== undefined) toonLook.uShadowAmt.value = o.shadowAmt;
  if (o.hiTint) toonLook.uHiTint.value.setRGB(...o.hiTint);
  if (o.hiAmt !== undefined) toonLook.uHiAmt.value = o.hiAmt;
  if (o.rimColor) toonLook.uRimColor.value.set(o.rimColor);
  if (o.rimAmt !== undefined) toonLook.uRimAmt.value = o.rimAmt;
};

let rampTex: THREE.DataTexture | null = null;
export const toonRamp = () => {
  if (rampTex) return rampTex;
  const N = 256, d = new Uint8Array(N * 4);
  const ss = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const shadow = [0.13, 0.08, 0.17], mid = [0.6, 0.52, 0.62], lit = [1.0, 0.97, 0.92];
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1), k1 = ss(0.47, 0.55, x), k2 = ss(0.56, 0.7, x), lift = 0.74 + 0.26 * ss(0.58, 1, x);
    for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(Math.min(1, (shadow[c] * (1 - k1) + mid[c] * k1) * (1 - k2) + lit[c] * lift * k2) * 255);
    d[i * 4 + 3] = 255;
  }
  rampTex = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
  rampTex.minFilter = THREE.LinearFilter; rampTex.magFilter = THREE.LinearFilter;
  rampTex.colorSpace = THREE.NoColorSpace; rampTex.needsUpdate = true;
  return rampTex;
};

let simpleGrad: THREE.DataTexture | null = null;
export const toonGradient = () => {
  if (simpleGrad) return simpleGrad;
  simpleGrad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  simpleGrad.minFilter = THREE.NearestFilter; simpleGrad.magFilter = THREE.NearestFilter; simpleGrad.needsUpdate = true;
  return simpleGrad;
};
export const useToon = (color: string) => useMemo(() => new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() }), [color]);
export const useInk = () => useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1a24", side: THREE.BackSide }), []);

const VERT_PARS = /* glsl */ `varying vec3 vTriP; varying vec3 vTriN;`;
const VERT_MAIN = /* glsl */ `
  vTriP = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  vTriN = normal;`;
const FRAG_PARS = /* glsl */ `
uniform vec3 uShadowTint; uniform float uShadowAmt; uniform vec3 uHiTint; uniform float uHiAmt;
uniform vec3 uRimColor; uniform float uRimAmt; uniform float uPaint; uniform float uTriScale;
varying vec3 vTriP; varying vec3 vTriN;
float tn_h(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float tn_n(vec3 p){
  vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(tn_h(i), tn_h(i+vec3(1,0,0)), f.x), mix(tn_h(i+vec3(0,1,0)), tn_h(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(tn_h(i+vec3(0,0,1)), tn_h(i+vec3(1,0,1)), f.x), mix(tn_h(i+vec3(0,1,1)), tn_h(i+vec3(1,1,1)), f.x), f.y), f.z);
}`;
const FRAG_MAP = /* glsl */ `
#ifdef USE_MAP
  #ifdef TOON_TRI
    vec3 tw = pow(abs(normalize(vTriN)), vec3(6.0)); tw /= (tw.x + tw.y + tw.z + 1e-5);
    vec3 tp = vTriP * uTriScale;
    vec4 sampledDiffuseColor = texture2D(map, vec2(tp.z, tp.y)) * tw.x + texture2D(map, vec2(tp.x, tp.z)) * tw.y + texture2D(map, vec2(tp.x, tp.y)) * tw.z;
  #else
    vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  #endif
  diffuseColor *= sampledDiffuseColor;
#endif
  { float pn = tn_n(vTriP * 1.3) * 0.6 + tn_n(vTriP * 0.35 + 11.0) * 0.4 - 0.5;
    diffuseColor.rgb *= (1.0 + pn * uPaint * 2.0) * vec3(1.0 + pn * uPaint * 0.6, 1.0, 1.0 - pn * uPaint * 0.8); }`;
const GRAD = /* glsl */ `
#ifdef USE_GRADIENTMAP
  uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  vec2 coord = vec2( dot( normal, lightDirection ) * 0.5 + 0.5, 0.5 );
  #ifdef USE_GRADIENTMAP
    return texture2D( gradientMap, coord ).rgb;
  #else
    return vec3( smoothstep( 0.4, 0.6, coord.x ) );
  #endif
}`;
const FRAG_OUT = /* glsl */ `
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  { float dL = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722));
    float iL = dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722));
    float litK = dL / (dL + iL * 0.8 + 1e-5);
    float shadeK = (1.0 - smoothstep(0.15, 0.7, litK)) * uShadowAmt;
    vec3 keyCol = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.03));
    float warmth = clamp((keyCol.r - keyCol.b) / (dot(keyCol, vec3(0.333)) + 1e-4) * 2.5, 0.0, 1.0);
    outgoingLight *= mix(vec3(1.0), uShadowTint, shadeK) * mix(vec3(1.0), uHiTint, smoothstep(0.55, 0.9, litK) * uHiAmt * warmth);
    vec3 wN = inverseTransformDirection(normal, viewMatrix);
    float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
    outgoingLight += uRimColor * diffuseColor.rgb * (fres * (1.0 - abs(wN.y) * 0.85) * uRimAmt) * (0.35 + 0.65 * iL / (iL + 0.15)); }
  outgoingLight += totalEmissiveRadiance;`;

const matCache = new Map<string, THREE.MeshToonMaterial>();
export type ToonOpts = {
  color: string; tex?: TexKind; texScale?: number; emissive?: string; emissiveIntensity?: number;
  side?: THREE.Side; transparent?: boolean; opacity?: number; mapping?: "box" | "uv"; seed?: number; vertexColors?: boolean; depthWrite?: boolean;
};

export function toonMaterial(o: ToonOpts): THREE.Material {
  const key = JSON.stringify([o.color, o.tex, o.texScale, o.emissive, o.emissiveIntensity, o.side, o.transparent, o.opacity, o.mapping, o.seed, o.vertexColors, o.depthWrite]);
  const hit = matCache.get(key);
  if (hit) return hit;
  const tex = o.tex && o.tex !== "none" ? o.tex : undefined;
  const mapping = o.mapping ?? "box";
  const mat = new THREE.MeshToonMaterial({
    color: o.color, gradientMap: toonRamp(), emissive: o.emissive ?? "#000000",
    emissiveIntensity: o.emissiveIntensity ?? (o.emissive ? 1 : 0), side: o.side ?? THREE.FrontSide,
    transparent: o.transparent ?? false, opacity: o.opacity ?? 1, vertexColors: o.vertexColors ?? false, depthWrite: o.depthWrite ?? true,
  });
  mat.userData.triScale = { value: 1 };
  if (tex) {
    if (mapping === "box") { mat.map = texture(tex, { seed: o.seed }); mat.defines = { TOON_TRI: "" }; mat.userData.triScale.value = (o.texScale ?? 1) / TILE_METERS[tex]; }
    else mat.map = texture(tex, { seed: o.seed, scale: o.texScale ?? 1 });
  }
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, toonLook);
    shader.uniforms.uTriScale = mat.userData.triScale;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n" + VERT_PARS).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT_MAIN);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + FRAG_PARS)
      .replace("#include <map_fragment>", FRAG_MAP)
      .replace("#include <gradientmap_pars_fragment>", GRAD)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", FRAG_OUT);
  };
  mat.customProgramCacheKey = () => "toon-mat";
  matCache.set(key, mat);
  return mat;
}

export const ToonMesh: React.FC<{
  p?: V3; r?: V3; s?: V3 | number; color: string; tex?: TexKind; texScale?: number;
  castShadow?: boolean; receiveShadow?: boolean; children: React.ReactElement;
  mapping?: "box" | "uv"; emissive?: string; emissiveIntensity?: number;
  side?: THREE.Side; opacity?: number; seed?: number; renderOrder?: number; name?: string;
}> = ({ p, r, s, color, tex, texScale, castShadow = true, receiveShadow = true, children, mapping, emissive, emissiveIntensity, side, opacity, seed, renderOrder, name }) =>
  React.createElement(
    "mesh",
    {
      position: p, rotation: r, scale: s as never, castShadow, receiveShadow, renderOrder, name,
      material: toonMaterial({ color, tex, texScale, mapping, emissive, emissiveIntensity, side, opacity, transparent: opacity !== undefined && opacity < 1, seed }),
    },
    children,
  );

let glowTex: THREE.DataTexture | null = null;
export const glowTexture = () => {
  if (glowTex) return glowTex;
  const N = 128, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot((x + 0.5) / N - 0.5, (y + 0.5) / N - 0.5) * 2;
    const edge = 1 - Math.min(1, Math.max(0, (r - 0.75) / 0.25));
    const a = Math.min(1, (Math.exp(-(r * r) / 0.004) * 0.6 + Math.exp(-(r * r) / 0.05) * 0.55 + Math.exp(-r / 0.22) * 0.35) * edge * edge);
    const i = (y * N + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * 255);
  }
  glowTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  glowTex.minFilter = THREE.LinearMipmapLinearFilter; glowTex.magFilter = THREE.LinearFilter;
  glowTex.generateMipmaps = true; glowTex.needsUpdate = true;
  return glowTex;
};

export const GlowSprite: React.FC<{ p: V3; size: number; color: string; opacity?: number; depthTest?: boolean; renderOrder?: number }> = ({ p, size, color, opacity = 1, depthTest = true, renderOrder = 10 }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), []);
  mat.color.set(color); mat.opacity = Math.min(1, Math.max(0, opacity)); mat.depthTest = depthTest;
  if (opacity <= 0.005 || size <= 0) return null;
  return React.createElement("sprite", { position: p, scale: [size, size, 1], material: mat, renderOrder });
};

const SKY_NOISE = /* glsl */ `
float h13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p){
  vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i), h13(i+vec3(1,0,0)), f.x), mix(h13(i+vec3(0,1,0)), h13(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i+vec3(0,0,1)), h13(i+vec3(1,0,1)), f.x), mix(h13(i+vec3(0,1,1)), h13(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }`;

const SKY_V = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = normalize(position); vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + vDir * 100.0, 1.0); p.z = p.w * 0.99999; gl_Position = p; }`;

const SKY_F = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSunSize; uniform float uSunOn; uniform float uRays;
uniform vec3 uMoonDir; uniform vec3 uMoonCol; uniform float uMoonSize; uniform float uMoonOn;
uniform vec3 uCloudCol; uniform vec3 uCloudLit; uniform float uClouds;
uniform float uStars; uniform float uT; uniform float uHorizon; uniform float uBrush;
varying vec3 vDir;
${SKY_NOISE}
void main(){
  vec3 d = normalize(vDir); float e = d.y;
  vec3 c = e > uHorizon ? mix(uMid, uTop, smoothstep(uHorizon, 0.8, e)) : mix(uBot, uMid, smoothstep(-0.02, uHorizon, e));
  c *= 1.0 + (fbm(vec3(d.x * 2.2, d.y * 7.0, d.z * 2.2)) - 0.5) * uBrush;
  if (uClouds > 0.0 && e > 0.02) {
    vec2 cp = d.xz / max(0.18, e + 0.12) * 1.4 + vec2(uT * 0.008, 0.0);
    float cn = fbm(vec3(cp, 1.7));
    float mask = smoothstep(0.68 - uClouds * 0.3, 0.82 - uClouds * 0.25, cn) * smoothstep(0.02, 0.18, e);
    float lit = smoothstep(0.42, 0.72, fbm(vec3(cp + vec2(0.08, 0.06), 1.7)));
    c = mix(c, mix(uCloudCol, uCloudLit, lit), mask * 0.88);
  }
  if (uSunOn > 0.0) {
    float ang = acos(clamp(dot(d, uSunDir), -1.0, 1.0));
    float halo = exp(-ang / (uSunSize * 1.6)) * 0.85 + exp(-ang / (uSunSize * 6.0)) * 0.45;
    c = mix(c, uSunCol, clamp(halo * uSunOn, 0.0, 1.0));
    if (uRays > 0.0) {
      vec3 ux = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0)) + 1e-5);
      float th = atan(dot(d, cross(ux, uSunDir)), dot(d, ux));
      float r = smoothstep(0.45, 0.85, 0.5 + 0.5 * sin(th * 13.0 + uT * 0.15)) * exp(-ang / 0.55);
      c += uSunCol * r * uRays * 0.35 * uSunOn;
    }
    c = mix(c, mix(uSunCol, vec3(1.0, 0.98, 0.9), 0.65), (1.0 - smoothstep(uSunSize * 0.9, uSunSize * 1.1, ang)) * uSunOn);
  }
  if (uMoonOn > 0.0) {
    float ang = acos(clamp(dot(d, uMoonDir), -1.0, 1.0));
    c = mix(c, uMoonCol, clamp(exp(-ang / (uMoonSize * 1.5)) * 0.5 * uMoonOn, 0.0, 1.0));
    c = mix(c, mix(vec3(1.0, 0.98, 0.95), uMoonCol, 0.35), (1.0 - smoothstep(uMoonSize * 0.9, uMoonSize * 1.1, ang)) * uMoonOn);
  }
  if (uStars > 0.0 && e > 0.0) {
    float az = atan(d.x, -d.z), el = asin(clamp(e, -1.0, 1.0));
    vec2 g = vec2(az * cos(el), el) / 0.016, cell = floor(g);
    float h = h13(vec3(cell, 7.0));
    if (h < 0.2) {
      float dist = length(g - cell - vec2(h13(vec3(cell, 1.0)), h13(vec3(cell, 2.0))) * 0.7 - 0.15) * 0.016;
      float tw = 0.65 + 0.35 * sin(uT * 2.5 + h * 60.0);
      c += vec3(1.0, 0.96, 0.9) * exp(-dist / 0.0014) * tw * uStars * smoothstep(0.02, 0.25, e);
    }
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h13(vec3(gl_FragCoord.xy, 3.0)) - 0.5) / 255.0;
}`;

export type SkyDomeProps = {
  top: string; mid: string; bottom: string; cloudColor: string; cloudLit: string; t: number;
  sun?: { dir: V3; color: string; size: number }; moon?: { dir: V3; color: string; size: number };
  stars?: number; rays?: number; clouds?: number; cloudStyle?: "mixed" | "puffy" | "streak";
  cloudSeed?: number; horizon?: number; brush?: number;
};

export const SkyDome: React.FC<SkyDomeProps> = ({ top, mid, bottom, cloudColor, cloudLit, t, sun, moon, stars = 0, rays = 0, clouds = 0.35, horizon = 0.2, brush = 0.06 }) => {
  const skyMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 0.1, -1) }, uSunCol: { value: new THREE.Color() }, uSunSize: { value: 0.05 }, uSunOn: { value: 0 }, uRays: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0, 0.3, -1) }, uMoonCol: { value: new THREE.Color() }, uMoonSize: { value: 0.03 }, uMoonOn: { value: 0 },
      uCloudCol: { value: new THREE.Color() }, uCloudLit: { value: new THREE.Color() }, uClouds: { value: 0.35 },
      uStars: { value: 0 }, uT: { value: 0 }, uHorizon: { value: 0.2 }, uBrush: { value: 0.06 },
    },
  }), []);
  const u = skyMat.uniforms;
  u.uTop.value.set(top); u.uMid.value.set(mid); u.uBot.value.set(bottom);
  u.uCloudCol.value.set(cloudColor); u.uCloudLit.value.set(cloudLit); u.uClouds.value = clouds;
  u.uT.value = t; u.uHorizon.value = horizon; u.uBrush.value = brush; u.uStars.value = stars; u.uRays.value = rays;
  if (sun) { u.uSunDir.value.set(...sun.dir).normalize(); u.uSunCol.value.set(sun.color); u.uSunSize.value = (sun.size * Math.PI) / 360; u.uSunOn.value = 1; } else u.uSunOn.value = 0;
  if (moon) { u.uMoonDir.value.set(...moon.dir).normalize(); u.uMoonCol.value.set(moon.color); u.uMoonSize.value = (moon.size * Math.PI) / 360; u.uMoonOn.value = 1; } else u.uMoonOn.value = 0;
  return React.createElement(
    "mesh",
    { material: skyMat, renderOrder: -100, frustumCulled: false },
    React.createElement("sphereGeometry", { args: [1, 48, 24] }),
  );
};

// Thick liquid system (marks scene alpha 0.4 so PostFX skips mood lift on dark tar/mud/lava/oil)
let streakTex: THREE.CanvasTexture | null = null;
const streaks = () => {
  if (streakTex) return streakTex;
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 512);
  const r = mulberry(7);
  for (let i = 0; i < 9; i++) {
    const x0 = r() * 256, grd = g.createLinearGradient(0, 0, 0, 512), y0 = r(), a = 0.2 + r() * 0.45;
    grd.addColorStop(0, "rgba(255,236,200,0)"); grd.addColorStop(Math.min(0.95, y0 * 0.5 + 0.1), `rgba(255,236,200,${a})`); grd.addColorStop(1, "rgba(255,236,200,0)");
    g.strokeStyle = grd; g.lineWidth = 1.5 + r() * 3; g.lineCap = "round"; g.beginPath();
    for (let y = 0; y <= 512; y += 16) { const x = x0 + Math.sin(y * 0.02 + i) * 6; if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  }
  streakTex = new THREE.CanvasTexture(c); streakTex.wrapS = streakTex.wrapT = THREE.RepeatWrapping; streakTex.colorSpace = THREE.SRGBColorSpace;
  return streakTex;
};

const liqCache = new Map<string, THREE.MeshPhongMaterial>();
export const thickLiquidMaterial = (o: { color?: string; glint?: string; edge?: string; edgeK?: number; specK?: number; streak?: number; flow?: number; spec?: boolean } = {}) => {
  const color = o.color ?? "#3a2a3a", glint = o.glint ?? "#ffd8b0", spec = o.spec ?? true;
  const edge = o.edge ?? "#" + new THREE.Color(color).offsetHSL(0, 0.15, 0.22).getHexString();
  const edgeK = o.edgeK ?? 0.9, specK = o.specK ?? 1;
  const key = `${color}|${glint}|${edge}|${edgeK}|${specK}|${o.streak ?? 0.32}|${spec}`;
  let m = liqCache.get(key);
  if (!m) {
    m = new THREE.MeshPhongMaterial({ color, specular: spec ? new THREE.Color(glint).multiplyScalar(specK) : "#000000", shininess: 22, emissive: glint, emissiveMap: streaks(), emissiveIntensity: o.streak ?? 0.32 });
    const uFlow = { value: 0 }, uEdge = { value: new THREE.Color(edge).multiplyScalar(edgeK) };
    m.userData.uFlow = uFlow;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFlow = uFlow; sh.uniforms.uEdge = uEdge;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uFlow;\nuniform vec3 uEdge;")
        .replace("#include <emissivemap_fragment>", "#ifdef USE_EMISSIVEMAP\n vec4 emissiveColor = texture2D(emissiveMap, vEmissiveMapUv + vec2(0.0, uFlow));\n totalEmissiveRadiance *= emissiveColor.rgb;\n#endif")
        .replace("#include <aomap_fragment>", "{ float sl = max(max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.g), reflectedLight.directSpecular.b);\n reflectedLight.directSpecular = specular * smoothstep(0.05, 0.9, sl) * 0.75;\n float rimF = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);\n totalEmissiveRadiance += uEdge * smoothstep(0.45, 0.85, rimF);\n reflectedLight.directSpecular += specular * smoothstep(0.86, 0.9, rimF) * 0.6; }\n#include <aomap_fragment>")
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n gl_FragColor.a = 0.4;");
    };
    m.customProgramCacheKey = () => "thick-liquid-2";
    liqCache.set(key, m);
  }
  (m.userData.uFlow as { value: number }).value = o.flow ?? 0;
  return m;
};

const dropGeo = new THREE.SphereGeometry(1, 14, 10);
const useGeo = (make: () => THREE.BufferGeometry, deps: unknown[]) => {
  const g = useMemo(make, deps);
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

export const LiquidPool: React.FC<{ p: V3; r: number; d?: number; t: number; seed?: number; settle?: number; sx?: number; sz?: number; color?: string; glint?: string; edge?: string }> = ({
  p, r, d = 0.12, t, seed = 1, settle = 0, sx = 1, sz = 1, color, glint, edge,
}) => {
  const tq = Math.round(t * 30) / 30;
  const geo = useGeo(() => {
    const R = r * (1 + 0.5 * settle), D = d * (1 - 0.5 * settle);
    const prof = [
      new THREE.Vector2(0.0001, D), new THREE.Vector2(R * 0.6, D), new THREE.Vector2(R * 0.82, D * 1.15),
      new THREE.Vector2(R * 0.93, D * 1.55), new THREE.Vector2(R * 0.99, D * 1.2), new THREE.Vector2(R, D * 0.5), new THREE.Vector2(R * 0.97, 0),
    ];
    const g = new THREE.LatheGeometry(prof.reverse(), 56);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), a = Math.atan2(z, x);
      const f = 1 + 0.12 * Math.sin(3 * a + seed) + 0.07 * Math.sin(7 * a - seed * 1.7 + tq * 0.4);
      const rr = Math.hypot(x, z);
      pos.setXYZ(i, x * f * sx, pos.getY(i) + (rr < R * 0.7 ? Math.sin(rr * 5 - tq * 1.5) * D * 0.08 : 0), z * f * sz);
    }
    g.computeVertexNormals();
    return g;
  }, [r, d, seed, settle, sx, sz, tq]);
  return React.createElement("mesh", { geometry: geo, material: thickLiquidMaterial({ color, glint, edge, edgeK: 0.18, specK: 0.7, flow: -t * 0.03 }), position: p, receiveShadow: true, castShadow: true });
};

export const LiquidPour: React.FC<{ from: V3; to: V3; r0: number; r1: number; t: number; arch?: number; out?: V3; color?: string; glint?: string; edge?: string }> = ({
  from, to, r0, r1, t, arch = 1, out, color, glint, edge,
}) => {
  const tq = Math.round(t * 60) / 60;
  const geo = useGeo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const c = out ? new THREE.Vector3(...out) : a.clone().lerp(b, 0.35).add(new THREE.Vector3(0, arch, 0));
    const curve = new THREE.QuadraticBezierCurve3(a, c, b);
    const g = new THREE.TubeGeometry(curve, 64, 1, 16, false);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const P = new THREE.Vector3();
    for (let i = 0; i <= 64; i++) {
      const u = i / 64; curve.getPointAt(u, P);
      const rad = (r0 + (r1 - r0) * u * u) * (1 + 0.06 * Math.sin(u * 22 - tq * 3.2));
      for (let j = 0; j <= 16; j++) {
        const k = i * 17 + j;
        const v = new THREE.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).sub(P).multiplyScalar(rad).add(P);
        pos.setXYZ(k, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  }, [from.join(), to.join(), r0, r1, arch, out?.join(), tq]);
  const m = thickLiquidMaterial({ color, glint, edge, edgeK: 0.3, specK: 0.3, streak: 0.12, flow: -t * 0.35 });
  return React.createElement(
    "group",
    null,
    React.createElement("mesh", { geometry: geo, material: m, castShadow: true, receiveShadow: true }),
    React.createElement("mesh", { geometry: dropGeo, material: m, position: from, scale: r0 * 1.05 }),
  );
};
