// Unified Character3D parts: family constants, outfit textures, face decal, geometry, skeleton, wrap-lit toon material, and inverted-hull ink.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Eyes, Mouth } from "../../core/types.ts";

// ==================== FAMILY ====================
// The character family: every design number in one place. Change these to design your own family; change the
// per-character overrides (Build, Look, FaceStyle) to design one character inside it.
//
// Units: a character is built at height h = 1 (soles to the top of the skull, without a hat) and scaled to its
// `height` in world units. Head and face numbers are in head half-widths ("hw") where noted.
//
// The default family:
//   - an egg head, a little taller than wide, with a rounded crown, a defined chin, fuller cheeks and small ears;
//   - a short skin neck and a torso as wide as the head or wider (block, barrel or pear);
//   - thick two-tone limbs: sleeves in the top color, pants in the bottom color, skin hands with a thumb,
//     small shoes with a sole;
//   - warm, real skin tones; painted outfits with seams, stitching, pockets and buttons;
//   - a drawn face: oval eyes with a highlight and an upper lid line, thick arched brows in the hair color,
//     a small nose, a mouth with a lip line, cheek blush;
//   - a deep indigo-brown ink, heavier on the character than on the set.

// ------------------------------------------------------------------ head (h = 1)
/** head half-width: the head is 0.27 h wide at the default head scale */
export const HEAD_HW = 0.135;
/** crown radius / hw (rounded top) */
export const HEAD_TOP = 1.06;
/** jaw radius / hw: a longer lower half gives the egg shape and the chin */
export const HEAD_BOT = 1.2;
/** depth radius / hw */
export const HEAD_DEPTH = 0.94;
/** superellipse exponent at the crown (a touch boxier than a sphere) */
export const HEAD_EXP_TOP = 2.35;
/** superellipse exponent at the chin (below 2: a defined, slightly pointed chin) */
export const HEAD_EXP_CHIN = 1.82;
/** jaw narrowing toward the chin (fraction of the width) */
export const JAW_TAPER = 0.22;
/** cheek fullness just below the eyes (fraction of the width) */
export const CHEEK_FULL = 0.045;
/** seeded hand-made wobble: amplitude ranges of the 2nd and 4th harmonics around the face outline */
export const HEAD_WOBBLE: [number, number, number, number] = [0.009, 0.008, 0.005, 0.005];
/** seeded hand-made head roll, degrees (never quite straight) */
export const HEAD_ROLL = [2, 5] as const;
/** ear: size in hw (height, width, depth) and its height on the head (hw, + = up) */
export const EAR = { h: 0.33, w: 0.2, d: 0.13, y: -0.1 };

// ------------------------------------------------------------------ neck and torso (h = 1)
/** visible neck length and radius */
export const NECK_LEN = 0.035;
export const NECK_R = 0.044;
/** the torso's rounded top tucks this far above the chin line (hidden inside the neck) */
export const TORSO_TUCK = 0.012;
/** torso height and half-width (width 0.28 h: never narrower than the head) */
export const TORSO_H = 0.29;
export const TORSO_R = 0.14;
/** torso depth / width */
export const TORSO_DEPTH = 0.72;
export type TorsoKind = "block" | "barrel" | "pear";
/** torso profiles: [t (0 = bottom, 1 = top), radius / TORSO_R] and the cross-section exponent (2 = round,
 *  higher = squarer). block = broad shoulders tapering down, barrel = widest at the middle, pear = widest low. */
export const TORSO_SHAPES: Record<TorsoKind, { profile: [number, number][]; cross: number }> = {
  block: {
    profile: [[0, 0], [0.035, 0.66], [0.11, 0.86], [0.3, 0.88], [0.55, 0.93], [0.76, 1.0], [0.88, 0.97], [0.95, 0.74], [1, 0]],
    cross: 2.9,
  },
  barrel: {
    profile: [[0, 0], [0.045, 0.6], [0.15, 0.87], [0.36, 0.99], [0.56, 1.0], [0.75, 0.93], [0.88, 0.8], [0.95, 0.6], [1, 0]],
    cross: 2.15,
  },
  pear: {
    profile: [[0, 0], [0.04, 0.64], [0.13, 0.93], [0.3, 1.0], [0.5, 0.94], [0.7, 0.83], [0.85, 0.76], [0.94, 0.6], [1, 0]],
    cross: 2.0,
  },
};
/** shoulder joint: height as a fraction of the torso height, and inset from the torso surface */
export const SHOULDER_T = 0.83;
export const SHOULDER_IN = 0.78;
/** hip joints: height above the torso bottom (fraction of the torso height) and spread (fraction of TORSO_R) */
export const HIP_T = 0.11;
export const HIP_X = 0.4;

// ------------------------------------------------------------------ limbs (h = 1)
export const UPPER_ARM = 0.125;
export const FOREARM = 0.112;
/** the arm plane is turned this far toward the front so arms read in 3/4 views (degrees) */
export const ARM_PLANE_DEG = 9;
/** sleeve radius at the shoulder and at the wrist */
export const ARM_R: [number, number] = [0.026, 0.021];
/** pant-leg radius at the hip and at the ankle */
export const LEG_R: [number, number] = [0.034, 0.027];
/** hand ball radius; the thumb is THUMB × that */
export const HAND_R = 0.031;
export const THUMB = 0.44;
/** stick-limb dimensions for the stick hybrid build (h = 1) */
export const STICK_ARM_R = 0.0125;
export const STICK_LEG_R = 0.0145;
export const STICK_HAND_R = 0.022;
export const STICK_FOOT = { w: 0.024, h: 0.018, l: 0.042 };

/** ankle height (the shoe sits below it) and the leg spread at the ankle (fraction of TORSO_R) */
export const ANKLE_Y = 0.05;
export const FOOT_X = 0.44;
/** shoe: half-width, height, half-length, toe offset forward; sole thickness */
export const SHOE = { w: 0.03, h: 0.042, l: 0.058, fwd: 0.022, sole: 0.011 };
/** walk: stride (forward swing at the ankle), foot lift, arm swing at the hand */
export const WALK = { stride: 0.085, lift: 0.035, arm: 0.05 };

// ------------------------------------------------------------------ face layout (hw, canvas y down)
/** the face decal covers x, y in [-FACE_SPAN, FACE_SPAN] hw around the head center */
export const FACE_SPAN = 1.3;
export const EYE_X = 0.36;
export const EYE_Y = -0.03;
/** open eye: iris half-size (hw) */
export const IRIS = { rx: 0.092, ry: 0.124 };
export const BROW_UP = 0.3;
export const NOSE_Y = 0.3;
export const MOUTH_Y = 0.62;
export const CHEEK = { x: 0.55, y: 0.36, rx: 0.19, ry: 0.11 };

// ------------------------------------------------------------------ palette
/** a warm, real skin range */
export const SKIN = {
  fair: "#f2cfb6",
  light: "#e9b994",
  medium: "#d39a72",
  tan: "#b77a52",
  brown: "#8e5a3c",
  deep: "#5f3a28",
} as const;
export const HAIR = {
  espresso: "#3d2a22",
  black: "#26232b",
  auburn: "#a04e2c",
  honey: "#c99a52",
  silver: "#b9bbc0",
  snow: "#e2e0dc",
} as const;
export const CLOTH = {
  teal: "#2e8a86",
  mustard: "#d6a137",
  brick: "#b0503c",
  sage: "#7c9868",
  cobalt: "#3d5fbf",
  cream: "#efe6d2",
  rose: "#c46a78",
  denim: "#3c5280",
  charcoal: "#3b3d46",
  khaki: "#a88e63",
  cocoa: "#6b4b3b",
  chestnut: "#5a3a2b",
  graphite: "#2b2d35",
  oxblood: "#6e2e2a",
  horn: "#e8d6a8",
  brass: "#c99f4b",
} as const;
/** default hat colors */
export const HAT_COLORS: Record<string, string> = { cap: "#c94a3a", flat: "#7d6a55", beanie: "#3f8f6e", sunhat: "#e3c98e" };
/** face colors */
export const FACE_COLORS = {
  eye: "#3a2a24",
  sclera: "#fbfbf7",
  glint: "#fdfdfb",
  mouth: "#5b1e2e",
  tongue: "#e2727c",
  teeth: "#f7f8f2",
  blush: "#ec7a7f",
  sweat: "#9ed3f2",
};
/** contact shadow under the feet (rgb) and its opacity */
export const CONTACT = { rgb: [28, 34, 52] as [number, number, number], opacity: 0.45, size: 1.65 };

// ------------------------------------------------------------------ ink and light
/** ink color for every character hull and the face lines (a deep indigo-brown) */
export const INK = "#1b1a2a";
/** ink hull width as a fraction of the head width (about 3.4%), never under MIN px, capped at MAX px */
export const INK_K = 0.034;
export const INK_PX = { min: 2.4, max: 6.5 };
/** hull width multipliers per part, and how much heavier the hull gets on the underside */
export const INK_PARTS = {
  head: [1, 0.75],
  hair: [0.72, 0.35],
  hat: [0.82, 0.35],
  torso: [0.95, 0.5],
  limb: [0.55, 0.4],
  hand: [0.55, 0.4],
  shoe: [0.78, 0.3],
  ear: [0.55, 0.3],
} as const;
/** the character material: soft wrap light, warm skin shade, cool cloth shade, a back rim */
export const LIGHT = {
  shadowTint: [0.9, 0.92, 1.08] as [number, number, number], // ambient multiplier on cloth / hair / hats (cool)
  skinShade: [1.07, 0.93, 0.9] as [number, number, number], // extra warmth in the skin's shadow side
  rim: 0.68,
  edge: 0.13,
  fillRim: 0.05,
  skinKeep: 0.45, // how much a warm key is desaturated on skin (skin keeps its own color under lamps)
  skinLift: 1.4, // gentle lift of mid / shadow skin (1 = off)
  skinWhite: 0.03, // pull of lit skin toward neutral (keep low: real skin tones)
  skinMax: 0.94, // skin and face whites never clip
  inkDeep: 0.05,
  clothSpec: 0.3, // restrained fabric sheen
};

export type LimbStyle = "stick" | "sleeved";

// ------------------------------------------------------------------ per-character overrides
export type Build = {
  /** limb style: "stick" (default) or "sleeved" (full 3D sleeves/pants) */
  limbStyle: LimbStyle;
  /** head size multiplier (stick hybrid ~1.24, kids 1.25–1.35, adults 0.95–1.05) */
  headScale: number;
  torso: TorsoKind;
  /** torso width and depth multipliers (keep width ≥ 0.95 so the torso is as wide as the head) */
  torsoWidth: number;
  torsoDepth: number;
  /** torso height multiplier (legs take what is left) */
  torsoHeight: number;
  /** limb thickness multiplier */
  limb: number;
  /** arm length multiplier (kids ~0.82) */
  armLength: number;
  /** hand size multiplier */
  hand: number;
  /** forward bend of the upper body at the hips, degrees (elders 6–12) */
  stoop: number;
  /** neck length multiplier */
  neck: number;
};
export const DEFAULT_BUILD: Build = {
  limbStyle: "stick",
  headScale: 1.24,
  torso: "block",
  torsoWidth: 1,
  torsoDepth: 1,
  torsoHeight: 1,
  limb: 1,
  armLength: 1,
  hand: 1,
  stoop: 0,
  neck: 1,
};
export const buildOf = (b?: Partial<Build>): Build => ({ ...DEFAULT_BUILD, ...(b ?? {}) });

/** presets to start from */
export const STICK_HYBRID: Partial<Build> = { limbStyle: "stick", headScale: 1.26, torso: "block", torsoWidth: 1.0, limb: 1 };
export const SLEEVED_BUILD: Partial<Build> = { limbStyle: "sleeved", headScale: 1 };
export const KID_BUILD: Partial<Build> = { headScale: 1.32, torso: "barrel", torsoWidth: 0.96, torsoHeight: 0.9, limb: 0.9, armLength: 0.8, hand: 0.92, neck: 0.6 };
export const ELDER_BUILD: Partial<Build> = { torso: "pear", torsoWidth: 1.06, torsoDepth: 1.06, armLength: 0.97, stoop: 9, neck: 0.8 };

export type FaceStyle = {
  eyeColor: string;
  /** brow color; default: the hair color, darkened */
  browColor?: string;
  /** brow thickness multiplier */
  brow: number;
  nose: "hook" | "button" | "none";
  /** cheek blush 0..1 */
  blush: number;
  /** a lash flick at the outer end of the lid line */
  lash: boolean;
  /** smile lines at the mouth corners and under the eyes (elders) */
  lines: boolean;
};
export const DEFAULT_FACE_STYLE: FaceStyle = { eyeColor: FACE_COLORS.eye, brow: 1, nose: "hook", blush: 0.35, lash: false, lines: false };

// ==================== CLOTHES ====================
// Painted clothing for the torso, plus the hair and hat textures. The torso canvas wraps the lathe:
// canvas x = angle (front at x = 512, the visible front half spans x 256…768), canvas y = height (top row = torso
// top, bottom row = torso bottom). Base colors are flat; the light does the shading. Every outfit has seams,
// stitching, pockets and buttons; outfitColors() tells the limbs which colors continue the outfit.


export type Outfit = "shirt" | "vest" | "jacket" | "sweater" | "apron" | "overalls";
export const OUTFITS: Outfit[] = ["shirt", "vest", "jacket", "sweater", "apron", "overalls"];

/** outfit colors: top = the main garment, inner = the shirt under it, bottom = pants / skirt, accent = buttons */
export type OutfitColors = { top: string; inner: string; bottom: string; shoes: string; accent: string };

const S = 1024;
const hex = (c: string) => {
  const h = c.replace("#", "");
  const f = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
};
const toHex = (v: number[]) => `#${v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("")}`;
/** multiply a color (optionally per channel) */
export const shade = (c: string, k: number, tint: [number, number, number] = [1, 1, 1]) => toHex(hex(c).map((x, i) => x * k * tint[i]));
export const mixc = (a: string, b: string, u: number) => {
  const A = hex(a);
  const B = hex(b);
  return toHex(A.map((x, i) => x + (B[i] - x) * u));
};
const rgba = (c: string, a: number) => {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
};

/** which colors the sleeves, cuffs and pant legs take for an outfit */
export const outfitColors = (o: Outfit, c: OutfitColors) => {
  switch (o) {
    case "vest":
      return { sleeve: c.inner, cuff: shade(c.inner, 0.9), leg: c.bottom, hem: shade(c.bottom, 0.82) };
    case "jacket":
      return { sleeve: c.top, cuff: c.inner, leg: c.bottom, hem: shade(c.bottom, 0.82) };
    case "sweater":
      return { sleeve: c.top, cuff: shade(c.top, 0.8), leg: c.bottom, hem: shade(c.bottom, 0.82) };
    case "apron":
      return { sleeve: c.inner, cuff: shade(c.inner, 0.86), leg: c.bottom, hem: shade(c.bottom, 0.82) };
    case "overalls":
      return { sleeve: c.inner, cuff: shade(c.inner, 0.86), leg: c.top, hem: mixc(c.top, "#ffffff", 0.18) };
    default:
      return { sleeve: c.top, cuff: shade(c.top, 0.84), leg: c.bottom, hem: shade(c.bottom, 0.82) };
  }
};

// t = height fraction on the torso (0 bottom … 1 top); u = around (0.5 front)
const Y = (t: number) => (1 - t) * S;
const X = (u: number) => u * S;
/** front-half unit: -1 … 1 spans the visible front (u 0.25 … 0.75) */
const FX = (f: number) => X(0.5 + f * 0.25);

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];

const line = (ctx: Ctx, pts: Pt[]) => {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
};
/** dashed thread stitching */
const stitch = (ctx: Ctx, pts: Pt[], color: string, w = 4) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.setLineDash([11, 9]);
  line(ctx, pts);
  ctx.stroke();
  ctx.restore();
};
/** a seam: a dark fold line with a faint light edge beside it */
const seam = (ctx: Ctx, pts: Pt[], color: string, w = 7) => {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(255,252,246,0.12)";
  ctx.lineWidth = w * 0.6;
  ctx.translate(w * 0.55, 0);
  line(ctx, pts);
  ctx.stroke();
  ctx.translate(-w * 0.55, 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  line(ctx, pts);
  ctx.stroke();
  ctx.restore();
};
/** a four-hole button with an ink rim and a soft highlight */
const button = (ctx: Ctx, x: number, y: number, r: number, col: string) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = r * 0.26;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = shade(col, 0.72);
  ctx.lineWidth = r * 0.12;
  ctx.stroke();
  ctx.fillStyle = shade(col, 0.45);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r * 0.24, y + dy * r * 0.24, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x + r * 0.32, y - r * 0.38, r * 0.3, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,253,246,0.7)";
  ctx.fill();
};
const rrect = (ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke?: string, lw = 6, r = 8) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
};
/** a patch pocket with stitching on three sides, an optional flap and button */
const pocket = (ctx: Ctx, cx: number, top: number, w: number, h: number, fill: string, dark: string, thread: string, flap = false, btn?: string) => {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top);
  ctx.lineTo(cx + w / 2, top);
  ctx.lineTo(cx + w / 2, top + h * 0.82);
  ctx.lineTo(cx, top + h);
  ctx.lineTo(cx - w / 2, top + h * 0.82);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.stroke();
  stitch(ctx, [[cx - w / 2 + 9, top + 6], [cx - w / 2 + 9, top + h * 0.8 - 2], [cx, top + h - 10], [cx + w / 2 - 9, top + h * 0.8 - 2], [cx + w / 2 - 9, top + 6]], thread, 3);
  if (flap) {
    rrect(ctx, cx - w / 2 - 4, top - 6, w + 8, h * 0.3, mixc(fill, "#000000", 0.06), dark, 6, 6);
    stitch(ctx, [[cx - w / 2 + 6, top + h * 0.3 - 16], [cx + w / 2 - 6, top + h * 0.3 - 16]], thread, 3);
    if (btn) button(ctx, cx, top + h * 0.2, 10, btn);
  }
};
/** pants below a line: side seams, a fly, a light weave */
const pants = (ctx: Ctx, t: number, col: string) => {
  ctx.fillStyle = col;
  ctx.fillRect(0, Y(t), S, S - Y(t));
  const dk = shade(col, 0.62);
  seam(ctx, [[X(0.5), Y(t)], [X(0.5), Y(0.0)]], dk, 6);
  stitch(ctx, [[X(0.5) + 18, Y(t) + 6], [X(0.5) + 18, Y(0.04)], [X(0.5) + 4, Y(0.0)]], rgba(shade(col, 1.45), 0.7), 3);
  for (const u of [0.25, 0.75]) seam(ctx, [[X(u), Y(t)], [X(u), S]], dk, 6);
};
/** a belt with loops and a prong buckle */
const belt = (ctx: Ctx, t0: number, t1: number, col: string, metal: string) => {
  ctx.fillStyle = col;
  ctx.fillRect(0, Y(t1), S, Y(t0) - Y(t1));
  ctx.fillStyle = "rgba(255,250,240,0.1)";
  ctx.fillRect(0, Y(t1), S, 4);
  stitch(ctx, [[0, Y(t1) + 8], [S, Y(t1) + 8]], rgba(shade(col, 1.8), 0.55), 2);
  stitch(ctx, [[0, Y(t0) - 8], [S, Y(t0) - 8]], rgba(shade(col, 1.8), 0.55), 2);
  const h = Y(t0) - Y(t1);
  for (const f of [-0.7, -0.35, 0.35, 0.7]) rrect(ctx, FX(f) - 6, Y(t1) - 4, 12, h + 8, shade(col, 1.15), shade(col, 0.6), 3, 3);
  const bx = FX(0.06);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(bx - h * 0.55, Y(t1) - h * 0.1, h * 1.1, h * 1.2, 6);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  seam(ctx, [[bx, Y(t1) + h * 0.1], [bx, Y(t0) - h * 0.1]], metal, 6);
};
/** soft painterly drift and a fine diagonal twill so large fabric areas are not dead flat */
const fabric = (ctx: Ctx, col: string, seed: number) => {
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 22; i++) {
    const a = Math.sin(seed * 11.7 + i * 5.3) * 0.5 + 0.5;
    const b = Math.sin(seed * 2.9 + i * 9.1) * 0.5 + 0.5;
    const r = 70 + 150 * (Math.sin(i * 4.3 + seed) * 0.5 + 0.5);
    const g = ctx.createRadialGradient(a * S, b * S, 0, a * S, b * S, r);
    g.addColorStop(0, i % 2 ? "rgba(20,24,40,0.05)" : "rgba(255,248,236,0.05)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1.5;
  for (let k = -S; k < S; k += 7) {
    ctx.beginPath();
    ctx.moveTo(k, 0);
    ctx.lineTo(k + S, S);
    ctx.stroke();
  }
  ctx.restore();
};
/** the head and neck shade the top of the torso */
const neckShade = (ctx: Ctx) => {
  const g = ctx.createLinearGradient(0, Y(0.97), 0, Y(0.74));
  g.addColorStop(0, "rgba(22,26,46,0.4)");
  g.addColorStop(1, "rgba(22,26,46,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, Y(1), S, Y(0.74) - Y(1));
};
/** shirt collar points around the neck */
const collar = (ctx: Ctx, col: string, dark: string, spread = 0.3) => {
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(FX(s * 0.03), Y(0.86));
    ctx.quadraticCurveTo(FX(s * spread * 0.6), Y(0.93), FX(s * spread * 1.15), Y(0.955));
    ctx.lineTo(FX(s * spread * 0.95), Y(0.79));
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.stroke();
    stitch(ctx, [[FX(s * 0.07), Y(0.855)], [FX(s * spread * 0.88), Y(0.81)]], rgba(shade(col, 0.6), 0.8), 2.5);
  }
};
/** a knit rib band between two heights */
const rib = (ctx: Ctx, t0: number, t1: number, col: string) => {
  ctx.fillStyle = shade(col, 0.92);
  ctx.fillRect(0, Y(t1), S, Y(t0) - Y(t1));
  ctx.strokeStyle = rgba(shade(col, 0.66), 0.7);
  ctx.lineWidth = 4;
  for (let x = 0; x < S; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, Y(t1));
    ctx.lineTo(x, Y(t0));
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(20,24,40,0.18)";
  ctx.fillRect(0, Y(t0) - 5, S, 5);
};

const clothCache = new Map<string, THREE.CanvasTexture>();
export const clothTexture = (outfit: Outfit, c: OutfitColors, seed = 1) => {
  const key = [outfit, c.top, c.inner, c.bottom, c.accent, seed].join("|");
  const hit = clothCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext("2d")!;
  const top = c.top;
  const dark = shade(top, 0.6, [0.96, 0.96, 1.06]);
  const thread = rgba(mixc(top, "#fff8ea", 0.72), 0.85);
  const innerDark = shade(c.inner, 0.62);

  switch (outfit) {
    case "vest": {
      // a shirt under a buttoned waistcoat with welt pockets
      fabric(ctx, c.inner, seed);
      pants(ctx, 0.16, c.bottom);
      collar(ctx, mixc(c.inner, "#ffffff", 0.2), innerDark, 0.26);
      ctx.beginPath();
      ctx.moveTo(0, Y(0.9));
      ctx.lineTo(FX(-0.3), Y(0.9));
      ctx.lineTo(FX(-0.02), Y(0.5));
      ctx.lineTo(FX(-0.02), Y(0.16));
      ctx.lineTo(FX(-0.12), Y(0.08));
      ctx.lineTo(FX(-0.5), Y(0.14));
      ctx.lineTo(FX(-1.6), Y(0.14));
      ctx.lineTo(FX(-1.6), Y(0.9));
      ctx.closePath();
      ctx.moveTo(S, Y(0.9));
      ctx.lineTo(FX(0.3), Y(0.9));
      ctx.lineTo(FX(0.02), Y(0.5));
      ctx.lineTo(FX(0.02), Y(0.16));
      ctx.lineTo(FX(0.12), Y(0.08));
      ctx.lineTo(FX(0.5), Y(0.14));
      ctx.lineTo(FX(1.6), Y(0.14));
      ctx.lineTo(FX(1.6), Y(0.9));
      ctx.closePath();
      ctx.save();
      ctx.clip();
      fabric(ctx, top, seed + 3);
      ctx.restore();
      for (const s of [-1, 1]) {
        seam(ctx, [[FX(s * 0.3), Y(0.9)], [FX(s * 0.02), Y(0.5)], [FX(s * 0.02), Y(0.16)], [FX(s * 0.12), Y(0.08)], [FX(s * 0.5), Y(0.14)], [FX(s * 1.6), Y(0.14)]], dark, 7);
        stitch(ctx, [[FX(s * 0.26), Y(0.88)], [FX(s * 0.05), Y(0.52)], [FX(s * 0.05), Y(0.18)]], thread, 3);
        // welt pockets
        ctx.save();
        ctx.translate(FX(s * 0.48), Y(0.32));
        ctx.rotate(s * -0.12);
        rrect(ctx, -46, -7, 92, 14, dark, undefined, 0, 4);
        stitch(ctx, [[-46, -16], [46, -16]], thread, 2.5);
        ctx.restore();
        // a back seam
        seam(ctx, [[X(s > 0 ? 0.02 : 0.98), Y(0.9)], [X(s > 0 ? 0.02 : 0.98), Y(0.14)]], dark, 5);
      }
      for (const t of [0.46, 0.36, 0.26, 0.17]) button(ctx, FX(0.05), Y(t), 12, c.accent);
      break;
    }
    case "jacket": {
      // an open jacket over a shirt: lapels, a two-button front, flap pockets, a chest welt
      fabric(ctx, top, seed);
      pants(ctx, 0.07, c.bottom);
      ctx.fillStyle = c.inner;
      ctx.beginPath();
      ctx.moveTo(FX(-0.3), Y(0.93));
      ctx.lineTo(FX(0.3), Y(0.93));
      ctx.lineTo(FX(0.12), Y(0.42));
      ctx.lineTo(FX(0.14), Y(0.07));
      ctx.lineTo(FX(-0.14), Y(0.07));
      ctx.lineTo(FX(-0.12), Y(0.42));
      ctx.closePath();
      ctx.fill();
      seam(ctx, [[X(0.5), Y(0.86)], [X(0.5), Y(0.07)]], innerDark, 5);
      for (const t of [0.74, 0.6, 0.46, 0.32, 0.18]) button(ctx, X(0.5) + 13, Y(t), 7, mixc(c.inner, "#ffffff", 0.4));
      collar(ctx, mixc(c.inner, "#ffffff", 0.2), innerDark, 0.24);
      for (const s of [-1, 1]) {
        // lapel
        ctx.beginPath();
        ctx.moveTo(FX(s * 0.3), Y(0.95));
        ctx.lineTo(FX(s * 0.5), Y(0.87));
        ctx.lineTo(FX(s * 0.4), Y(0.76));
        ctx.lineTo(FX(s * 0.44), Y(0.7));
        ctx.lineTo(FX(s * 0.13), Y(0.44));
        ctx.closePath();
        ctx.fillStyle = mixc(top, dark, 0.3);
        ctx.fill();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 7;
        ctx.lineJoin = "round";
        ctx.stroke();
        stitch(ctx, [[FX(s * 0.46), Y(0.865)], [FX(s * 0.37), Y(0.76)], [FX(s * 0.39), Y(0.7)], [FX(s * 0.16), Y(0.49)]], thread, 3);
        seam(ctx, [[FX(s * 0.13), Y(0.44)], [FX(s * 0.15), Y(0.03)]], dark, 7);
        stitch(ctx, [[FX(s * 0.2), Y(0.42)], [FX(s * 0.21), Y(0.06)]], thread, 3);
        pocket(ctx, FX(s * 0.55), Y(0.3), 104, 70, top, dark, thread, true);
        seam(ctx, [[X(s > 0 ? 0.76 : 0.24), Y(0.94)], [X(s > 0 ? 0.76 : 0.24), Y(0.03)]], dark, 5);
      }
      ctx.save();
      ctx.translate(FX(-0.5), Y(0.62));
      ctx.rotate(0.06);
      rrect(ctx, -40, -8, 80, 16, dark, undefined, 0, 4);
      ctx.restore();
      for (const t of [0.36, 0.22]) button(ctx, FX(-0.21), Y(t), 13, c.accent);
      seam(ctx, [[0, Y(0.05)], [S, Y(0.05)]], dark, 6);
      break;
    }
    case "sweater": {
      // a knit crew-neck: rib collar and waistband, a cable down the front, two chest stripes
      fabric(ctx, top, seed);
      ctx.strokeStyle = rgba(shade(top, 0.75), 0.35);
      ctx.lineWidth = 3;
      for (let x = 0; x < S; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, S);
        ctx.stroke();
      }
      for (const [t, h] of [[0.6, 0.045], [0.52, 0.025]]) {
        ctx.fillStyle = c.accent;
        ctx.fillRect(0, Y(t + h), S, Y(t) - Y(t + h));
        ctx.fillStyle = "rgba(20,24,40,0.15)";
        ctx.fillRect(0, Y(t) - 3, S, 3);
      }
      // the cable: two strands crossing down the center front
      for (const s of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const t = 0.86 - (i / 60) * 0.66;
          const x = X(0.5) + s * 18 * Math.sin(i * 0.62);
          if (i) ctx.lineTo(x, Y(t));
          else ctx.moveTo(x, Y(t));
        }
        ctx.strokeStyle = shade(top, 1.18);
        ctx.lineWidth = 15;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.strokeStyle = rgba(shade(top, 0.6), 0.6);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      for (const s of [-1, 1]) seam(ctx, [[X(0.5) + s * 44, Y(0.88)], [X(0.5) + s * 44, Y(0.2)]], rgba(shade(top, 0.7), 0.6), 4);
      rib(ctx, 0.12, 0.2, top);
      pants(ctx, 0.12, c.bottom);
      rib(ctx, 0.86, 0.96, top);
      break;
    }
    case "apron": {
      // a print dress under a bib apron: straps, a waist tie, a big stitched pocket
      fabric(ctx, c.inner, seed);
      ctx.fillStyle = rgba(mixc(c.inner, "#ffffff", 0.55), 0.55);
      for (let i = 0; i < 40; i++)
        for (let j = 0; j < 24; j++) {
          const x = i * 26 + (j % 2) * 13;
          const y = j * 44 + 10;
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            ctx.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.2, 2.2, a, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      ctx.fillStyle = c.bottom;
      ctx.fillRect(0, Y(0.1), S, S - Y(0.1));
      collar(ctx, mixc(c.inner, "#ffffff", 0.35), innerDark, 0.22);
      const apron = c.top;
      const aDark = shade(apron, 0.66);
      const aThread = rgba(mixc(apron, INK, 0.45), 0.8);
      ctx.beginPath();
      ctx.moveTo(FX(-0.4), Y(0.8));
      ctx.lineTo(FX(0.4), Y(0.8));
      ctx.lineTo(FX(0.46), Y(0.46));
      ctx.lineTo(FX(0.68), Y(0.42));
      ctx.lineTo(FX(0.66), Y(0.02));
      ctx.lineTo(FX(-0.66), Y(0.02));
      ctx.lineTo(FX(-0.68), Y(0.42));
      ctx.lineTo(FX(-0.46), Y(0.46));
      ctx.closePath();
      ctx.save();
      ctx.clip();
      fabric(ctx, apron, seed + 5);
      ctx.restore();
      ctx.strokeStyle = aDark;
      ctx.lineWidth = 7;
      ctx.lineJoin = "round";
      ctx.stroke();
      stitch(ctx, [[FX(-0.36), Y(0.785)], [FX(0.36), Y(0.785)], [FX(0.42), Y(0.47)]], aThread, 3);
      stitch(ctx, [[FX(-0.36), Y(0.785)], [FX(-0.42), Y(0.47)]], aThread, 3);
      stitch(ctx, [[FX(-0.62), Y(0.05)], [FX(0.62), Y(0.05)]], aThread, 3);
      for (const s of [-1, 1]) {
        seam(ctx, [[FX(s * 0.38), Y(0.8)], [FX(s * 0.6), Y(1.0)]], apron, 22);
        stitch(ctx, [[FX(s * 0.38), Y(0.8)], [FX(s * 0.6), Y(1.0)]], aThread, 2.5);
        button(ctx, FX(s * 0.37), Y(0.76), 11, c.accent);
      }
      // the waist tie runs around the back to a bow
      ctx.fillStyle = apron;
      ctx.fillRect(0, Y(0.45), S, Y(0.4) - Y(0.45));
      stitch(ctx, [[0, Y(0.44)], [S, Y(0.44)]], aThread, 2);
      stitch(ctx, [[0, Y(0.41)], [S, Y(0.41)]], aThread, 2);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(X(0) + s * 40, Y(0.425), 40, 22, s * 0.3, 0, Math.PI * 2);
        ctx.ellipse(X(1) + s * 40, Y(0.425), 40, 22, s * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = shade(apron, 0.92);
        ctx.fill();
        ctx.strokeStyle = aDark;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      pocket(ctx, X(0.5), Y(0.3), 190, 108, mixc(apron, "#ffffff", 0.08), aDark, aThread);
      seam(ctx, [[X(0.5), Y(0.3) + 8], [X(0.5), Y(0.3) + 96]], aDark, 4);
      break;
    }
    case "overalls": {
      // a shirt under denim overalls: bib, straps with brass buttons, a bib pocket, contrast stitching
      fabric(ctx, c.inner, seed);
      ctx.strokeStyle = rgba(shade(c.inner, 0.72), 0.45);
      ctx.lineWidth = 6;
      for (let x = 0; x < S; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, S);
        ctx.stroke();
      }
      collar(ctx, mixc(c.inner, "#ffffff", 0.2), innerDark, 0.26);
      const den = top;
      const dDark = shade(den, 0.62);
      const orange = rgba(c.accent, 0.95);
      ctx.beginPath();
      ctx.moveTo(FX(-0.46), Y(0.7));
      ctx.lineTo(FX(0.46), Y(0.7));
      ctx.lineTo(FX(0.52), Y(0.38));
      ctx.lineTo(FX(1.6), Y(0.38));
      ctx.lineTo(FX(1.6), 0 + S);
      ctx.lineTo(FX(-1.6), S);
      ctx.lineTo(FX(-1.6), Y(0.38));
      ctx.lineTo(FX(-0.52), Y(0.38));
      ctx.closePath();
      ctx.save();
      ctx.clip();
      fabric(ctx, den, seed + 7);
      ctx.restore();
      ctx.strokeStyle = dDark;
      ctx.lineWidth = 7;
      ctx.lineJoin = "round";
      ctx.stroke();
      stitch(ctx, [[FX(-0.5), Y(0.4)], [FX(-0.43), Y(0.685)], [FX(0.43), Y(0.685)], [FX(0.5), Y(0.4)]], orange, 3);
      stitch(ctx, [[0, Y(0.36)], [S, Y(0.36)]], orange, 3);
      for (const s of [-1, 1]) {
        seam(ctx, [[FX(s * 0.38), Y(0.7)], [FX(s * 0.42), Y(1.0)]], den, 30);
        stitch(ctx, [[FX(s * 0.38) - 10, Y(0.7)], [FX(s * 0.42) - 10, Y(1.0)]], orange, 2.5);
        stitch(ctx, [[FX(s * 0.38) + 10, Y(0.7)], [FX(s * 0.42) + 10, Y(1.0)]], orange, 2.5);
        button(ctx, FX(s * 0.38), Y(0.66), 15, c.accent);
        button(ctx, FX(s * 0.6), Y(0.3), 10, c.accent);
        seam(ctx, [[X(s > 0 ? 0.76 : 0.24), Y(0.36)], [X(s > 0 ? 0.76 : 0.24), S]], dDark, 5);
      }
      pocket(ctx, X(0.5), Y(0.62), 120, 92, den, dDark, orange);
      seam(ctx, [[X(0.5), Y(0.36)], [X(0.5), S]], dDark, 6);
      stitch(ctx, [[X(0.5) + 16, Y(0.34)], [X(0.5) + 16, Y(0.05)]], orange, 3);
      break;
    }
    default: {
      // a shirt: collar, placket and buttons, a chest pocket, side seams, tucked into belted pants
      fabric(ctx, top, seed);
      pants(ctx, 0.15, c.bottom);
      collar(ctx, mixc(top, "#ffffff", 0.16), dark, 0.3);
      seam(ctx, [[X(0.5) - 14, Y(0.86)], [X(0.5) - 14, Y(0.15)]], dark, 6);
      seam(ctx, [[X(0.5) + 14, Y(0.86)], [X(0.5) + 14, Y(0.15)]], rgba(dark, 0.6), 4);
      for (const t of [0.76, 0.62, 0.48, 0.34]) button(ctx, X(0.5), Y(t), 10, c.accent);
      pocket(ctx, FX(0.48), Y(0.7), 96, 84, top, dark, thread, true, c.accent);
      for (const u of [0.24, 0.76]) seam(ctx, [[X(u), Y(0.92)], [X(u), Y(0.2)]], dark, 5);
      belt(ctx, 0.15, 0.21, shade(CLOTH.chestnut, 0.85), CLOTH.brass);
    }
  }
  neckShade(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  if (clothCache.size > 64) {
    const first = clothCache.keys().next().value as string;
    clothCache.get(first)?.dispose();
    clothCache.delete(first);
  }
  clothCache.set(key, tex);
  return tex;
};

/** hair locks for the hair shells (multiplies the hair color). capGeo uv: u = around, v = 1 at the crown → 0 at the
 *  hem (canvas top = crown). Combed darker clumps, a few lighter strands, a darker hem. */
let hairTex: THREE.CanvasTexture | null = null;
export const hairTexture = () => {
  if (hairTex) return hairTex;
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 256;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(24,20,40,0)");
  g.addColorStop(0.55, "rgba(24,20,40,0.05)");
  g.addColorStop(1, "rgba(24,20,40,0.26)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.lineCap = "round";
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * 1024 + Math.sin(i * 7.3) * 10;
    const y0 = 20 + 50 * (Math.sin(i * 2.9) * 0.5 + 0.5);
    const len = 110 + 70 * (Math.sin(i * 1.3) * 0.5 + 0.5);
    const light = i % 5 === 0;
    ctx.strokeStyle = light ? "rgba(255,250,240,0.35)" : i % 2 ? "rgba(30,22,40,0.3)" : "rgba(30,22,40,0.17)";
    ctx.lineWidth = light ? 3 : i % 2 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.quadraticCurveTo(x + 18 * Math.sin(i * 1.7), y0 + len * 0.5, x + 8 * Math.sin(i * 0.9), Math.min(252, y0 + len));
    ctx.stroke();
  }
  hairTex = new THREE.CanvasTexture(cv);
  hairTex.colorSpace = THREE.SRGBColorSpace;
  hairTex.wrapS = THREE.RepeatWrapping;
  hairTex.anisotropy = 8;
  return hairTex;
};

/** hat cloth textures (white base, multiplied by the hat color): six panels with stitched seams, a knit rib,
 *  a straw weave, a fine tweed */
const hatTexCache = new Map<string, THREE.CanvasTexture>();
export const hatTexture = (kind: "panels" | "rib" | "weave" | "tweed") => {
  const hit = hatTexCache.get(kind);
  if (hit) return hit;
  const W = 1024;
  const H = 256;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  if (kind === "panels") {
    for (let i = 0; i < 6; i++) {
      const x = (i / 6) * W;
      ctx.fillStyle = "rgba(24,22,40,0.32)";
      ctx.fillRect(x - 3, 0, 6, H);
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 7]);
      for (const d of [-11, 11]) {
        ctx.beginPath();
        ctx.moveTo(x + d, 10);
        ctx.lineTo(x + d, H);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = "rgba(24,22,40,0.35)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([9, 7]);
    for (const y of [H - 14, H - 30]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === "rib") {
    for (let x = 0; x < W; x += 14) {
      ctx.fillStyle = "rgba(24,22,40,0.2)";
      ctx.fillRect(x, 0, 5, H);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(x + 8, 0, 2, H);
    }
    ctx.fillStyle = "rgba(24,22,40,0.06)";
    for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 2);
  } else if (kind === "weave") {
    for (let y = 0; y < H; y += 12)
      for (let x = 0; x < W; x += 24) {
        const o = (y / 12) % 2 ? 12 : 0;
        ctx.fillStyle = "rgba(90,60,20,0.16)";
        ctx.beginPath();
        ctx.ellipse(x + o + 12, y + 6, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(x + o + 6, y + 3, 10, 2);
      }
  } else {
    for (let y = 0; y < H; y += 6)
      for (let x = 0; x < W; x += 12) {
        const up = Math.floor(x / 24) % 2 ? 1 : -1;
        ctx.strokeStyle = (x + y) % 18 ? "rgba(24,22,40,0.14)" : "rgba(255,250,240,0.3)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 10, y + up * 5);
        ctx.stroke();
      }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  hatTexCache.set(kind, tex);
  return tex;
};

// ==================== FACE ====================
// Face decal: features drawn with Canvas2D as filled, tapered shapes and cached by expression. The canvas covers
// head-local x, y in [-FACE_SPAN, FACE_SPAN] head half-widths (y down on the canvas) and is transparent elsewhere;
// material.ts projects it onto the front of the head and lights it with the head.
// Style: oval eyes with a highlight and an upper lid line, thick arched brows, a small nose, a mouth with a lip line,
// cheek blush. Expressions: eyes, mouth, brows, look, blink, sweat (and flush in the material).





const FACE_SIZE = 1024;
const PX = FACE_SIZE / (2 * FACE_SPAN); // px per hw

export type Brows = "none" | "angry" | "worried" | "raised" | "neutral";
export type FaceSpec = {
  eyes?: Eyes;
  mouth?: Mouth;
  brows?: Brows;
  look?: number; // -1..1, the eyes look sideways
  blink?: boolean;
  sweat?: boolean; // a drop on the temple
  style: FaceStyle;
  skin: string;
  browColor: string;
  mustache?: string | false;
  beard?: string | false;
};

type P = [number, number];
const FACE_X = (x: number) => FACE_SIZE / 2 + x * PX;
const FACE_Y = (y: number) => FACE_SIZE / 2 + y * PX;
type FaceCtx = CanvasRenderingContext2D;

const qpt = (a: P, c: P, b: P, t: number): P => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};

/** a filled tapered stroke along a quadratic curve: thick middle, round thin ends; bias > 0 = thicker at a */
const taper = (ctx: FaceCtx, a: P, c: P, b: P, wMid: number, wEnd = wMid * 0.4, color = INK, bias = 0) => {
  const N = 30;
  const L: P[] = [];
  const R: P[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = qpt(a, c, b, t);
    const p2 = qpt(a, c, b, Math.min(1, t + 0.01));
    const p1 = qpt(a, c, b, Math.max(0, t - 0.01));
    let dx = p2[0] - p1[0];
    let dy = p2[1] - p1[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    const prof = Math.pow(Math.sin(Math.PI * t), 0.6);
    const w = (wEnd + (wMid - wEnd) * prof) * (1 + bias * (0.5 - t)) * 0.5;
    L.push([p[0] - dy * w, p[1] + dx * w]);
    R.push([p[0] + dy * w, p[1] - dx * w]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(FACE_X(L[0][0]), FACE_Y(L[0][1]));
  for (const p of L) ctx.lineTo(FACE_X(p[0]), FACE_Y(p[1]));
  for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(FACE_X(R[i][0]), FACE_Y(R[i][1]));
  ctx.closePath();
  ctx.fill();
  for (const [p, k] of [
    [a, 1 + bias * 0.5],
    [b, 1 - bias * 0.5],
  ] as [P, number][]) {
    ctx.beginPath();
    ctx.arc(FACE_X(p[0]), FACE_Y(p[1]), Math.max(1, wEnd * 0.5 * k * PX), 0, Math.PI * 2);
    ctx.fill();
  }
};

const ellipse = (ctx: FaceCtx, cx: number, cy: number, rx: number, ry: number, fill?: string, stroke?: string, lw = 0.03, rot = 0) => {
  ctx.beginPath();
  ctx.ellipse(FACE_X(cx), FACE_Y(cy), rx * PX, ry * PX, rot, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw * PX;
    ctx.stroke();
  }
};

// ------------------------------------------------------------------ eyes
/** iris + highlight (clipped to an optional top line) */
const iris = (ctx: FaceCtx, cx: number, cy: number, rx: number, ry: number, color: string, clipTop?: number) => {
  ctx.save();
  if (clipTop !== undefined) {
    ctx.beginPath();
    ctx.rect(FACE_X(cx - 0.4), FACE_Y(clipTop), 0.8 * PX, 0.6 * PX);
    ctx.clip();
  }
  ellipse(ctx, cx, cy, rx, ry, color);
  // a darker pupil and the glint
  ellipse(ctx, cx, cy + ry * 0.08, rx * 0.55, ry * 0.55, shade(color, 0.55));
  ellipse(ctx, cx + rx * 0.36, cy - ry * 0.36, rx * 0.34, ry * 0.27, FACE_COLORS.glint);
  ellipse(ctx, cx - rx * 0.3, cy + ry * 0.42, rx * 0.13, ry * 0.1, "rgba(253,253,251,0.8)");
  ctx.restore();
};

/** the upper lid line; s = side (+1 viewer's right), lift moves it up, drop flattens it onto the eye */
const lid = (ctx: FaceCtx, cx: number, s: number, y: number, style: FaceStyle, tilt = 0, w = 0.056) => {
  const ix = cx - s * 0.13;
  const ox = cx + s * 0.14;
  taper(ctx, [ix, y + 0.055 + tilt * -0.5], [cx + s * 0.01, y - 0.04], [ox, y + 0.045 + tilt * 0.5], w, w * 0.4, INK, -0.35);
  if (style.lash) taper(ctx, [ox - s * 0.01, y + 0.045 + tilt * 0.5], [ox + s * 0.03, y + 0.02], [ox + s * 0.05, y - 0.02], 0.032, 0.012);
};

const drawEye = (ctx: FaceCtx, s: -1 | 1, eyes: Eyes, look: number, blink: boolean, style: FaceStyle) => {
  const cx = s * EYE_X;
  const lx = look * 0.055;
  const top = EYE_Y - IRIS.ry - 0.035; // lid line height over an open eye
  if (blink) {
    taper(ctx, [cx - 0.13, EYE_Y + 0.0], [cx, EYE_Y + 0.045], [cx + 0.13, EYE_Y - 0.0], 0.05, 0.02);
    if (style.lash) taper(ctx, [cx + s * 0.12, EYE_Y], [cx + s * 0.15, EYE_Y - 0.005], [cx + s * 0.17, EYE_Y - 0.035], 0.03, 0.01);
    return;
  }
  switch (eyes) {
    case "wide": {
      ellipse(ctx, cx, EYE_Y - 0.01, 0.135, 0.158, FACE_COLORS.sclera, INK, 0.026);
      iris(ctx, cx + lx * 1.3, EYE_Y + 0.005, IRIS.rx * 0.88, IRIS.ry * 0.82, style.eyeColor);
      lid(ctx, cx, s, EYE_Y - 0.205, style, 0, 0.042);
      return;
    }
    case "half": {
      const cut = EYE_Y - 0.02;
      iris(ctx, cx + lx, EYE_Y + 0.02, IRIS.rx, IRIS.ry, style.eyeColor, cut);
      taper(ctx, [cx - 0.13, cut + 0.012], [cx, cut - 0.02], [cx + 0.135, cut + 0.012], 0.058, 0.026);
      if (style.lash) taper(ctx, [cx + s * 0.125, cut + 0.01], [cx + s * 0.155, cut - 0.0], [cx + s * 0.175, cut - 0.03], 0.03, 0.01);
      return;
    }
    case "angry": {
      const cut = EYE_Y - 0.01;
      ctx.save();
      ctx.translate(FACE_X(cx), FACE_Y(cut));
      ctx.rotate(s * -0.32);
      ctx.translate(-FACE_X(cx), -FACE_Y(cut));
      iris(ctx, cx + lx, EYE_Y + 0.025, IRIS.rx, IRIS.ry * 0.95, style.eyeColor, cut);
      taper(ctx, [cx - 0.135, cut + 0.008], [cx, cut - 0.012], [cx + 0.135, cut + 0.008], 0.062, 0.03);
      ctx.restore();
      return;
    }
    case "closed": {
      // asleep / content: a soft downward arc with lashes
      taper(ctx, [cx - 0.125, EYE_Y - 0.01], [cx, EYE_Y + 0.075], [cx + 0.125, EYE_Y - 0.01], 0.05, 0.022);
      for (const k of [0.35, 0.7]) {
        const bx = cx + s * 0.11 * k;
        taper(ctx, [bx, EYE_Y + 0.03 + 0.012 * (1 - k)], [bx + s * 0.012, EYE_Y + 0.06], [bx + s * 0.02, EYE_Y + 0.085], 0.022, 0.008);
      }
      return;
    }
    case "squint": {
      // happy squint: an upward arc with a lower lid crease
      taper(ctx, [cx - 0.125, EYE_Y + 0.045], [cx, EYE_Y - 0.085], [cx + 0.125, EYE_Y + 0.045], 0.056, 0.024);
      taper(ctx, [cx - 0.08, EYE_Y + 0.105], [cx, EYE_Y + 0.085], [cx + 0.08, EYE_Y + 0.105], 0.022, 0.008, shade(INK, 1.0));
      return;
    }
    default: {
      // open: an oval iris with a highlight under a curved upper lid line
      iris(ctx, cx + lx, EYE_Y, IRIS.rx, IRIS.ry, style.eyeColor);
      lid(ctx, cx, s, top, style);
    }
  }
};

const drawBrow = (ctx: FaceCtx, s: -1 | 1, brows: Brows, eyes: Eyes, style: FaceStyle, color: string) => {
  if (brows === "none") return;
  const cx = s * (EYE_X + 0.015);
  const by = EYE_Y - BROW_UP - (eyes === "wide" ? 0.06 : 0);
  const inner = cx - s * 0.13;
  const outer = cx + s * 0.17;
  let yi = by + 0.01;
  let yo = by + 0.03;
  let arch = -0.07;
  if (brows === "angry") {
    yi = by + 0.085;
    yo = by - 0.03;
    arch = -0.02;
  } else if (brows === "worried") {
    yi = by - 0.07;
    yo = by + 0.06;
    arch = -0.025;
  } else if (brows === "raised") {
    yi = by - 0.06;
    yo = by - 0.03;
    arch = -0.11;
  }
  const w = 0.072 * style.brow;
  // blunt, full inner end, pointed outer end; a thin darker edge underneath gives the brow volume
  taper(ctx, [inner, yi], [cx + s * 0.01, (yi + yo) / 2 + arch], [outer, yo], w, w * 0.32, color, 0.7);
  taper(ctx, [inner + s * 0.02, yi + w * 0.38], [cx + s * 0.01, (yi + yo) / 2 + arch + w * 0.42], [outer - s * 0.03, yo + w * 0.15], w * 0.22, w * 0.06, shade(color, 0.7), 0.4);
};

// ------------------------------------------------------------------ nose, cheeks, lines
const drawNose = (ctx: FaceCtx, style: FaceStyle, skin: string) => {
  const sh = shade(skin, 0.68, [1.02, 0.94, 0.92]);
  if (style.nose === "hook") {
    taper(ctx, [0.035, NOSE_Y - 0.13], [0.115, NOSE_Y + 0.02], [-0.015, NOSE_Y + 0.045], 0.038, 0.012, INK, -0.4);
    ellipse(ctx, -0.045, NOSE_Y + 0.04, 0.022, 0.014, sh);
  } else if (style.nose === "button") {
    ellipse(ctx, 0, NOSE_Y, 0.085, 0.068, shade(skin, 0.9, [1.02, 0.96, 0.96]));
    taper(ctx, [-0.075, NOSE_Y + 0.02], [0, NOSE_Y + 0.085], [0.075, NOSE_Y + 0.02], 0.03, 0.01, INK);
    ellipse(ctx, 0.025, NOSE_Y - 0.03, 0.022, 0.016, "rgba(255,250,244,0.55)");
  }
};

const drawBlush = (ctx: FaceCtx, amt: number) => {
  if (amt <= 0) return;
  for (const s of [-1, 1]) {
    const g = ctx.createRadialGradient(FACE_X(s * CHEEK.x), FACE_Y(CHEEK.y), 0, FACE_X(s * CHEEK.x), FACE_Y(CHEEK.y), CHEEK.rx * PX);
    g.addColorStop(0, `rgba(236,122,127,${(0.55 * amt).toFixed(3)})`);
    g.addColorStop(1, "rgba(236,122,127,0)");
    ctx.save();
    ctx.translate(FACE_X(s * CHEEK.x), FACE_Y(CHEEK.y));
    ctx.scale(1, CHEEK.ry / CHEEK.rx);
    ctx.translate(-FACE_X(s * CHEEK.x), -FACE_Y(CHEEK.y));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(FACE_X(s * CHEEK.x), FACE_Y(CHEEK.y), CHEEK.rx * PX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

const drawLines = (ctx: FaceCtx, skin: string) => {
  const c = shade(skin, 0.62, [1.02, 0.93, 0.92]);
  for (const s of [-1, 1]) {
    // a crease under the eye and a smile line beside the nose
    taper(ctx, [s * (EYE_X - 0.08), EYE_Y + 0.17], [s * EYE_X, EYE_Y + 0.2], [s * (EYE_X + 0.1), EYE_Y + 0.16], 0.02, 0.006, c);
    taper(ctx, [s * 0.17, NOSE_Y + 0.06], [s * 0.27, MOUTH_Y - 0.08], [s * 0.24, MOUTH_Y + 0.06], 0.024, 0.006, c);
  }
};

// ------------------------------------------------------------------ mouths
const MY = MOUTH_Y;

const mouthPath = (ctx: FaceCtx, pts: (ctx: FaceCtx) => void, inner: (ctx: FaceCtx) => void, lw = 0.03) => {
  ctx.beginPath();
  pts(ctx);
  ctx.closePath();
  ctx.fillStyle = FACE_COLORS.mouth;
  ctx.fill();
  ctx.save();
  ctx.clip();
  inner(ctx);
  ctx.restore();
  ctx.beginPath();
  pts(ctx);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * PX;
  ctx.lineJoin = "round";
  ctx.stroke();
};

const teeth = (ctx: FaceCtx, x0: number, x1: number, yTop: number, hgt: number) => {
  ctx.fillStyle = FACE_COLORS.teeth;
  ctx.fillRect(FACE_X(x0), FACE_Y(yTop - 0.1), (x1 - x0) * PX, (hgt + 0.1) * PX);
  ctx.fillStyle = "rgba(91,30,46,0.35)";
  ctx.fillRect(FACE_X(x0), FACE_Y(yTop + hgt - 0.012), (x1 - x0) * PX, 0.012 * PX);
};

const tongue = (ctx: FaceCtx, cx: number, cy: number, rx: number, ry: number) => {
  ellipse(ctx, cx, cy, rx, ry, FACE_COLORS.tongue);
  ellipse(ctx, cx - rx * 0.25, cy - ry * 0.35, rx * 0.35, ry * 0.25, "rgba(255,230,232,0.35)");
};

/** the lower lip: a short soft arc under the mouth in a darker skin tone */
const lowerLip = (ctx: FaceCtx, skin: string, y: number, w = 0.075) => {
  taper(ctx, [-w, y], [0, y + 0.03], [w, y], 0.03, 0.008, shade(skin, 0.74, [1.04, 0.9, 0.9]));
};

const drawMouth = (ctx: FaceCtx, m: Mouth, skin: string) => {
  switch (m) {
    case "smile":
      taper(ctx, [-0.17, MY - 0.045], [0, MY + 0.1], [0.17, MY - 0.045], 0.044, 0.018);
      for (const s of [-1, 1]) taper(ctx, [s * 0.195, MY - 0.075], [s * 0.18, MY - 0.045], [s * 0.155, MY - 0.02], 0.022, 0.01);
      lowerLip(ctx, skin, MY + 0.105);
      return;
    case "frown":
      taper(ctx, [-0.14, MY + 0.05], [0, MY - 0.055], [0.14, MY + 0.05], 0.042, 0.018);
      lowerLip(ctx, skin, MY + 0.07, 0.06);
      return;
    case "smirk":
      taper(ctx, [-0.12, MY + 0.015], [0.05, MY + 0.06], [0.18, MY - 0.055], 0.042, 0.016, INK, 0.4);
      taper(ctx, [0.2, MY - 0.08], [0.185, MY - 0.05], [0.16, MY - 0.03], 0.02, 0.008);
      lowerLip(ctx, skin, MY + 0.085, 0.06);
      return;
    case "o":
      mouthPath(
        ctx,
        (c) => c.ellipse(FACE_X(0), FACE_Y(MY + 0.01), 0.062 * PX, 0.082 * PX, 0, 0, Math.PI * 2),
        (c) => tongue(c, 0, MY + 0.08, 0.05, 0.035),
        0.028,
      );
      lowerLip(ctx, skin, MY + 0.125, 0.055);
      return;
    case "open":
      mouthPath(
        ctx,
        (c) => {
          c.moveTo(FACE_X(-0.16), FACE_Y(MY - 0.04));
          c.quadraticCurveTo(FACE_X(0), FACE_Y(MY - 0.07), FACE_X(0.16), FACE_Y(MY - 0.04));
          c.bezierCurveTo(FACE_X(0.17), FACE_Y(MY + 0.09), FACE_X(0.07), FACE_Y(MY + 0.15), FACE_X(0), FACE_Y(MY + 0.15));
          c.bezierCurveTo(FACE_X(-0.07), FACE_Y(MY + 0.15), FACE_X(-0.17), FACE_Y(MY + 0.09), FACE_X(-0.16), FACE_Y(MY - 0.04));
        },
        (c) => {
          teeth(c, -0.14, 0.14, MY - 0.08, 0.075);
          tongue(c, 0.01, MY + 0.145, 0.1, 0.055);
        },
        0.03,
      );
      lowerLip(ctx, skin, MY + 0.19, 0.07);
      return;
    case "grin":
      mouthPath(
        ctx,
        (c) => {
          c.moveTo(FACE_X(-0.27), FACE_Y(MY - 0.07));
          c.quadraticCurveTo(FACE_X(0), FACE_Y(MY - 0.02), FACE_X(0.27), FACE_Y(MY - 0.07));
          c.bezierCurveTo(FACE_X(0.23), FACE_Y(MY + 0.12), FACE_X(0.11), FACE_Y(MY + 0.18), FACE_X(0), FACE_Y(MY + 0.18));
          c.bezierCurveTo(FACE_X(-0.11), FACE_Y(MY + 0.18), FACE_X(-0.23), FACE_Y(MY + 0.12), FACE_X(-0.27), FACE_Y(MY - 0.07));
        },
        (c) => {
          tongue(c, 0, MY + 0.18, 0.12, 0.05);
          c.save();
          c.beginPath();
          c.moveTo(FACE_X(-0.4), FACE_Y(MY - 0.2));
          c.lineTo(FACE_X(0.4), FACE_Y(MY - 0.2));
          c.lineTo(FACE_X(0.4), FACE_Y(MY + 0.0));
          c.quadraticCurveTo(FACE_X(0), FACE_Y(MY + 0.07), FACE_X(-0.4), FACE_Y(MY + 0.0));
          c.closePath();
          c.clip();
          teeth(c, -0.3, 0.3, MY - 0.2, 0.26);
          c.restore();
        },
        0.032,
      );
      for (const s of [-1, 1]) taper(ctx, [s * 0.3, MY - 0.11], [s * 0.285, MY - 0.07], [s * 0.255, MY - 0.045], 0.022, 0.01);
      lowerLip(ctx, skin, MY + 0.225, 0.09);
      return;
    case "yell":
      mouthPath(
        ctx,
        (c) => {
          c.moveTo(FACE_X(-0.23), FACE_Y(MY - 0.1));
          c.quadraticCurveTo(FACE_X(0), FACE_Y(MY - 0.15), FACE_X(0.23), FACE_Y(MY - 0.1));
          c.bezierCurveTo(FACE_X(0.24), FACE_Y(MY + 0.1), FACE_X(0.13), FACE_Y(MY + 0.25), FACE_X(0), FACE_Y(MY + 0.25));
          c.bezierCurveTo(FACE_X(-0.13), FACE_Y(MY + 0.25), FACE_X(-0.24), FACE_Y(MY + 0.1), FACE_X(-0.23), FACE_Y(MY - 0.1));
        },
        (c) => {
          tongue(c, 0.02, MY + 0.24, 0.14, 0.08);
          teeth(c, -0.2, 0.2, MY - 0.18, 0.105);
        },
        0.034,
      );
      lowerLip(ctx, skin, MY + 0.3, 0.09);
      return;
    default:
      // flat: a calm line, a slight dip at the center
      taper(ctx, [-0.13, MY], [0, MY + 0.018], [0.13, MY - 0.004], 0.04, 0.018);
      lowerLip(ctx, skin, MY + 0.06, 0.065);
  }
};

// ------------------------------------------------------------------ facial hair
/** a brush mustache: a rounded bar with turned-down ends, an ink outline and hair ticks */
const drawMustache = (ctx: FaceCtx, color: string) => {
  const y = MY - 0.12;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(FACE_X(0), FACE_Y(y - 0.06));
    ctx.bezierCurveTo(FACE_X(0.12), FACE_Y(y - 0.1), FACE_X(0.25), FACE_Y(y - 0.06), FACE_X(0.27), FACE_Y(y + 0.05));
    ctx.bezierCurveTo(FACE_X(0.27), FACE_Y(y + 0.1), FACE_X(0.22), FACE_Y(y + 0.11), FACE_X(0.19), FACE_Y(y + 0.07));
    ctx.bezierCurveTo(FACE_X(0.13), FACE_Y(y + 0.04), FACE_X(0.06), FACE_Y(y + 0.045), FACE_X(0), FACE_Y(y + 0.05));
    ctx.bezierCurveTo(FACE_X(-0.06), FACE_Y(y + 0.045), FACE_X(-0.13), FACE_Y(y + 0.04), FACE_X(-0.19), FACE_Y(y + 0.07));
    ctx.bezierCurveTo(FACE_X(-0.22), FACE_Y(y + 0.11), FACE_X(-0.27), FACE_Y(y + 0.1), FACE_X(-0.27), FACE_Y(y + 0.05));
    ctx.bezierCurveTo(FACE_X(-0.25), FACE_Y(y - 0.06), FACE_X(-0.12), FACE_Y(y - 0.1), FACE_X(0), FACE_Y(y - 0.06));
    ctx.closePath();
  };
  path();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(FACE_X(-0.3), FACE_Y(y - 0.11), 0.6 * PX, 0.05 * PX);
  ctx.strokeStyle = shade(color, 0.72);
  ctx.lineWidth = 0.014 * PX;
  ctx.lineCap = "round";
  for (let i = -5; i <= 5; i++) {
    const xv = i * 0.045;
    ctx.beginPath();
    ctx.moveTo(FACE_X(xv), FACE_Y(y + 0.04));
    ctx.lineTo(FACE_X(xv + i * 0.004), FACE_Y(y - 0.03));
    ctx.stroke();
  }
  ctx.restore();
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.03 * PX;
  ctx.lineJoin = "round";
  ctx.stroke();
};

/** a short jaw beard: everything below a wavy edge, so the head's own ink hull is the beard's lower outline */
const BEARD_EDGE: P[] = [
  [-1.05, 0.22],
  [-0.9, 0.48],
  [-0.62, 0.62],
  [-0.32, 0.72],
  [0, 0.76],
];
const drawBeard = (ctx: FaceCtx, col: string) => {
  const e: P[] = [...BEARD_EDGE, ...BEARD_EDGE.slice(0, -1).reverse().map(([x, y]) => [-x, y] as P)];
  const edge = () => {
    ctx.moveTo(FACE_X(-1.6), FACE_Y(e[0][1]));
    ctx.lineTo(FACE_X(e[0][0]), FACE_Y(e[0][1]));
    for (let i = 1; i < e.length; i++) {
      const [ax, ay] = e[i - 1];
      const [bx, by] = e[i];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const k = 0.05;
      ctx.quadraticCurveTo(FACE_X((ax + bx) / 2 + ((by - ay) / l) * k), FACE_Y((ay + by) / 2 - ((bx - ax) / l) * k), FACE_X(bx), FACE_Y(by));
    }
    ctx.lineTo(FACE_X(1.6), FACE_Y(e[0][1]));
  };
  ctx.beginPath();
  edge();
  ctx.lineTo(FACE_X(1.6), FACE_Y(1.7));
  ctx.lineTo(FACE_X(-1.6), FACE_Y(1.7));
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  edge();
  ctx.strokeStyle = shade(col, 0.75);
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 0.12 * PX;
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = -3; i <= 3; i++) taper(ctx, [i * 0.15, 0.86], [i * 0.17, 0.95], [i * 0.16, 1.05], 0.022, 0.008, shade(col, i % 2 ? 0.8 : 1.12));
  ctx.restore();
  ctx.beginPath();
  edge();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.045 * PX;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
};

/** a sweat drop on the temple: light blue, ink outline, a glint */
const drawSweat = (ctx: FaceCtx) => {
  const cx = 0.66;
  const cy = -0.4;
  const r = 0.075;
  ctx.beginPath();
  ctx.moveTo(FACE_X(cx), FACE_Y(cy - r * 2.4));
  ctx.bezierCurveTo(FACE_X(cx + r * 0.3), FACE_Y(cy - r * 1.4), FACE_X(cx + r), FACE_Y(cy - r * 0.7), FACE_X(cx + r), FACE_Y(cy));
  ctx.arc(FACE_X(cx), FACE_Y(cy), r * PX, 0, Math.PI);
  ctx.bezierCurveTo(FACE_X(cx - r), FACE_Y(cy - r * 0.7), FACE_X(cx - r * 0.3), FACE_Y(cy - r * 1.4), FACE_X(cx), FACE_Y(cy - r * 2.4));
  ctx.closePath();
  ctx.fillStyle = FACE_COLORS.sweat;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.024 * PX;
  ctx.lineJoin = "round";
  ctx.stroke();
  ellipse(ctx, cx - r * 0.35, cy - r * 0.15, r * 0.2, r * 0.32, FACE_COLORS.glint, undefined, 0, 0.3);
};

// ------------------------------------------------------------------ cache
const faceCache = new Map<string, THREE.CanvasTexture>();
export const faceKey = (f: FaceSpec) => {
  const look = Math.round((f.look ?? 0) * 10) / 10;
  return [f.eyes ?? "open", f.mouth ?? "flat", f.brows ?? "neutral", look, f.blink ? 1 : 0, f.sweat ? 1 : 0, JSON.stringify(f.style), f.skin, f.browColor, f.mustache || 0, f.beard || 0].join("|");
};

export const faceTexture = (f: FaceSpec) => {
  const key = faceKey(f);
  const hit = faceCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = FACE_SIZE;
  cv.height = FACE_SIZE;
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, FACE_SIZE, FACE_SIZE);
  const eyes: Eyes = f.eyes ?? "open";
  const look = Math.round((f.look ?? 0) * 10) / 10;
  const brows: Brows = f.brows ?? (eyes === "angry" ? "angry" : "neutral");
  drawBlush(ctx, f.style.blush);
  if (f.style.lines) drawLines(ctx, f.skin);
  if (f.beard) drawBeard(ctx, f.beard);
  drawEye(ctx, -1, eyes, look, !!f.blink, f.style);
  drawEye(ctx, 1, eyes, look, !!f.blink, f.style);
  drawBrow(ctx, -1, brows, eyes, f.style, f.browColor);
  drawBrow(ctx, 1, brows, eyes, f.style, f.browColor);
  drawNose(ctx, f.style, f.skin);
  ctx.save();
  if (f.beard && f.mustache) ctx.translate(0, 0.04 * PX);
  drawMouth(ctx, f.mouth ?? "flat", f.skin);
  ctx.restore();
  if (f.mustache) drawMustache(ctx, f.mustache);
  if (f.sweat) drawSweat(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  if (faceCache.size > 96) {
    const first = faceCache.keys().next().value as string;
    faceCache.get(first)?.dispose();
    faceCache.delete(first);
  }
  faceCache.set(key, tex);
  return tex;
};

// ==================== GEOMETRY ====================
// Character geometry. Everything is built for a character of height h = 1 (soles to the top of the skull) from the
// numbers in family.ts; Character3D scales the root group by `height`. Head parts (head, ears, hair, hats, glasses)
// are head-local: origin at the head's widest row, before the per-character head scale. All builders are cached.




const D2R = Math.PI / 180;
export const sstep = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const hash = (n: number) => {
  const s = Math.sin(n * 91.7 + 47.3) * 24634.6345;
  return s - Math.floor(s);
};

// ------------------------------------------------------------------ helpers
/** Average normals across duplicated seam vertices (sphere / lathe seams, cap edges). */
export const smoothSeams = (g: THREE.BufferGeometry) => {
  g.computeVertexNormals();
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const map = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
    const a = map.get(k);
    if (a) a.push(i);
    else map.set(k, [i]);
  }
  const v = new THREE.Vector3();
  for (const ids of map.values()) {
    if (ids.length < 2) continue;
    v.set(0, 0, 0);
    for (const i of ids) v.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)));
    v.normalize();
    for (const i of ids) n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
  return g;
};

/** Geometry for an inverted hull: welded, smooth normals (hard edges get averaged normals). */
const hullCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export const hullGeo = (g: THREE.BufferGeometry) => {
  const hit = hullCache.get(g);
  if (hit) return hit;
  const c = new THREE.BufferGeometry();
  c.setAttribute("position", (g.attributes.position as THREE.BufferAttribute).clone());
  if (g.index) c.setIndex(g.index.clone());
  const m = mergeVertices(c, 1e-4);
  m.computeVertexNormals();
  hullCache.set(g, m);
  return m;
};

// ------------------------------------------------------------------ head shape
export type HeadVariant = { seed: number; p1: number; p2: number; a1: number; a2: number };
export const headVariant = (seed: number): HeadVariant => ({
  seed,
  p1: hash(seed * 2.3 + 0.4) * Math.PI * 2,
  p2: hash(seed * 4.1 + 1.7) * Math.PI * 2,
  a1: HEAD_WOBBLE[0] + HEAD_WOBBLE[1] * hash(seed * 6.7 + 2.2),
  a2: HEAD_WOBBLE[2] + HEAD_WOBBLE[3] * hash(seed * 1.3 + 3.9),
});

/** Head surface point for a unit direction (head-local, origin at the widest row, +z = face). */
export const headPoint = (dx: number, dy: number, dz: number, hv: HeadVariant, out = new THREE.Vector3()) => {
  // superellipsoid: a rounded-square crown easing into a defined chin
  const n = HEAD_EXP_TOP + (HEAD_EXP_CHIN - HEAD_EXP_TOP) * sstep(0.05, -0.85, dy);
  const s = Math.pow(Math.pow(Math.abs(dx), n) + Math.pow(Math.abs(dy), n) + Math.pow(Math.abs(dz), n), -1 / n);
  let x = dx * s;
  let y = dy * s;
  let z = dz * s;
  const k = y > 0 ? HEAD_TOP : HEAD_BOT;
  const th = Math.atan2(y, x);
  const wob = 1 + hv.a1 * Math.sin(2 * th + hv.p1) + hv.a2 * Math.sin(4 * th + hv.p2);
  const low = sstep(0, -1, y); // 0 at the widest row, 1 at the chin
  const jaw = 1 - JAW_TAPER * low * low;
  const cheek = 1 + CHEEK_FULL * Math.exp(-Math.pow((y + 0.3) / 0.24, 2)) * Math.max(0, dz + 0.2);
  x *= HEAD_HW * wob * jaw * cheek;
  y *= HEAD_HW * k * wob;
  // the chin and jaw come forward a little; the back of the skull is fuller
  z *= HEAD_HW * HEAD_DEPTH * (1 + (wob - 1) * 0.4) * (1 - 0.1 * low * low) * (z < 0 ? 1.04 : 1);
  if (z > 0) z += HEAD_HW * 0.06 * low * sstep(0.3, 0.9, dz);
  return out.set(x, y, z);
};

const headCache = new Map<number, THREE.BufferGeometry>();
export const headGeo = (seed: number) => {
  const hit = headCache.get(seed);
  if (hit) return hit;
  const hv = headVariant(seed);
  const g = new THREE.SphereGeometry(1, 80, 60);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    // rotate the sphere seam (phi = 0 at -x) to the back of the head (-z)
    const x0 = p.getX(i);
    const z0 = p.getZ(i);
    headPoint(-z0, p.getY(i), x0, hv, v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute("uv");
  smoothSeams(g);
  headCache.set(seed, g);
  return g;
};

/** the head surface point in front of a face-plane point (x, y in hw, y up), found by a few fixed-point steps */
export const facePoint = (x: number, y: number, hv: HeadVariant) => {
  const tx = x * HEAD_HW;
  const ty = y * HEAD_HW;
  let dx = x;
  let dy = y;
  const v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    const dz = Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy));
    headPoint(dx, dy, dz, hv, v);
    dx *= v.x !== 0 ? Math.min(1.5, Math.max(0.5, tx / v.x)) : 1;
    dy *= v.y !== 0 ? Math.min(1.5, Math.max(0.5, ty / v.y)) : 1;
  }
  const dz = Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy));
  return headPoint(dx, dy, dz, hv, new THREE.Vector3());
};

/** an ear: a flattened ellipsoid with a shallow bowl, placed on the side of the head */
const earCache = new Map<string, THREE.BufferGeometry>();
export const earGeo = (side: 1 | -1, seed: number) => {
  const key = side + "|" + seed;
  const hit = earCache.get(key);
  if (hit) return hit;
  const hv = headVariant(seed);
  const g = new THREE.SphereGeometry(1, 24, 18);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    // a shallow bowl on the outer face
    if (x > 0) x *= 0.5 + 0.5 * Math.min(1, (y * y + z * z) * 1.6);
    p.setXYZ(i, x * EAR.d * HEAD_HW, y * EAR.h * HEAD_HW * 0.5, z * EAR.w * HEAD_HW * 0.5);
  }
  g.deleteAttribute("uv");
  // built for the +x side: the top leans out, the outer face turns a little forward
  g.rotateZ(-0.12);
  g.rotateY(-0.25);
  if (side < 0) {
    g.scale(-1, 1, 1);
    const idx = g.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, a);
    }
  }
  const base = headPoint(side, EAR.y, -0.08, hv, new THREE.Vector3());
  g.translate(base.x + side * EAR.d * HEAD_HW * 0.1, base.y, base.z);
  smoothSeams(g);
  earCache.set(key, g);
  return g;
};

// ------------------------------------------------------------------ shells hugging the head (hair, beanie)
/** A shell between polar angles a0(th)..a1(th) (0 = top), th in [t0, t1] (0 = front, + toward +x).
 *  thick(s, th) = radial puff (fraction of the head radius) for s in 0..1 across the band. uv: u around, v 1 → 0. */
export const capGeo = (o: {
  seed: number;
  t0?: number;
  t1?: number;
  a0: (th: number) => number;
  a1: (th: number) => number;
  thick: (s: number, th: number) => number;
  nt?: number;
  na?: number;
}) => {
  const hv = headVariant(o.seed);
  const t0 = o.t0 ?? -Math.PI;
  const t1 = o.t1 ?? Math.PI;
  const nt = o.nt ?? 80;
  const na = o.na ?? 30;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= nt; i++) {
    const th = t0 + ((t1 - t0) * i) / nt;
    const a0 = o.a0(th);
    const a1 = o.a1(th);
    for (let j = 0; j <= na; j++) {
      const s = j / na;
      const a = a0 + (a1 - a0) * s;
      headPoint(Math.sin(a) * Math.sin(th), Math.cos(a), Math.sin(a) * Math.cos(th), hv, v);
      const f = 1 + o.thick(s, th);
      pos.push(v.x * f, v.y * f, v.z * f);
      uv.push(i / nt, 1 - s);
    }
  }
  for (let i = 0; i < nt; i++)
    for (let j = 0; j < na; j++) {
      const a = i * (na + 1) + j;
      const b = (i + 1) * (na + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return smoothSeams(g);
};

export type HairKind = "none" | "crop" | "swoop" | "curly" | "bob" | "bun" | "sides";
const fromFront = (th: number) => Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
const hairCache = new Map<string, THREE.BufferGeometry>();

/** Hair shell for a bare head. Tufts on the band give the silhouette (and its ink) a drawn, lumpy outline. */
export const hairGeo = (kind: HairKind, seed: number) => {
  const key = kind + "|" + seed;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const ph = seed * 1.31;
  let g: THREE.BufferGeometry;
  if (kind === "sides") {
    // bald crown: a ring over the ears and around the back
    g = capGeo({
      seed,
      t0: Math.PI * 0.3,
      t1: Math.PI * 1.7,
      a0: (th) => (52 - 6 * sstep(1.6, 3.0, fromFront(th))) * D2R,
      a1: (th) => (96 + 18 * sstep(1.3, 2.8, fromFront(th)) + 2.5 * Math.sin(th * 7 + ph)) * D2R,
      thick: (s, th) => (0.05 + 0.018 * Math.pow(0.5 + 0.5 * Math.cos(th * 9 + ph), 2)) * Math.pow(Math.sin(Math.PI * s), 0.5) * sstep(1.0, 1.35, fromFront(th)) + 0.003,
      nt: 96,
      na: 26,
    });
  } else {
    const P = {
      crop: { front: 50, side: 92, back: 116, puff: 0.05, tuft: 0.02, freq: 6, bangs: 5 },
      swoop: { front: 46, side: 94, back: 118, puff: 0.07, tuft: 0.022, freq: 5, bangs: 0 },
      curly: { front: 44, side: 98, back: 120, puff: 0.085, tuft: 0.05, freq: 11, bangs: 7 },
      bob: { front: 46, side: 128, back: 134, puff: 0.08, tuft: 0.016, freq: 7, bangs: 3 },
      bun: { front: 40, side: 98, back: 112, puff: 0.05, tuft: 0.022, freq: 9, bangs: 0 },
      none: { front: 0, side: 0, back: 0, puff: 0, tuft: 0, freq: 1, bangs: 0 },
    }[kind];
    g = capGeo({
      seed,
      a0: () => 0,
      a1: (th) => {
        const f = fromFront(th);
        let a = P.front + (P.side - P.front) * sstep(0.35, 1.45, f) + (P.back - P.side) * sstep(1.9, 3.0, f);
        // bangs scallops across the forehead; the swoop dips on one side
        a += P.bangs * Math.abs(Math.sin(th * 5 + ph)) * (1 - sstep(0.6, 1.2, f));
        if (kind === "swoop") a += 13 * sstep(0.9, -0.1, th) * (1 - sstep(0.9, 1.4, f)) - 4 * sstep(0.0, 0.8, th) * (1 - sstep(0.8, 1.2, f));
        if (kind === "bob") a -= 10 * (1 - sstep(0.5, 1.0, f)); // bangs stay above the brows
        return (a + 2 * Math.sin(th * 3 + ph)) * D2R;
      },
      thick: (s, th) => {
        const f = fromFront(th);
        const body = P.puff * Math.pow(Math.sin(Math.PI * 0.5 + Math.PI * 0.5 * s), 0.6) * sstep(0, 0.12, 1 - s);
        const tuft = P.tuft * Math.pow(0.5 + 0.5 * Math.cos(s * Math.PI * (kind === "curly" ? 7 : 4) + th * P.freq + ph), 2.5) * sstep(0.03, 0.2, s) * (1 - sstep(0.7, 0.95, s));
        const sweep = kind === "swoop" ? 0.035 * sstep(0.2, -0.6, th) * (1 - sstep(1.0, 1.5, f)) * Math.sin(Math.PI * Math.min(1, s * 1.3)) : 0;
        const waves = kind === "bun" ? 0.028 * sstep(0.25, 1.0, f) * (1 - sstep(1.7, 2.5, f)) * Math.sin(Math.PI * Math.min(1, s * 1.15)) : 0;
        const part = kind === "bun" || kind === "bob" ? 1 - 0.75 * Math.exp(-Math.pow(th / 0.1, 2)) * (1 - sstep(0.25, 0.7, s)) * sstep(0.02, 0.12, s) : 1;
        return (body + tuft + sweep + waves) * part + 0.004;
      },
      nt: 128,
      na: 42,
    });
  }
  hairCache.set(key, g);
  return g;
};

/** the bun on top of a "bun" hairdo (head-local), a slightly squashed ball at the back of the crown */
export const bunGeo = (seed: number) => {
  const key = "bunball|" + seed;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const hv = headVariant(seed);
  const at = headPoint(0, 0.72, -0.7, hv, new THREE.Vector3());
  const g = new THREE.SphereGeometry(HEAD_HW * 0.36, 28, 20);
  g.scale(1, 0.86, 0.9);
  g.translate(at.x, at.y + HEAD_HW * 0.1, at.z - HEAD_HW * 0.12);
  smoothSeams(g);
  hairCache.set(key, g);
  return g;
};

/** polar angle (deg from the top) where hair starts under each hat, just above the band's lower edge */
const HAT_HAIR_A0: Record<string, number> = { cap: 66, flat: 54, beanie: 74, sunhat: 60 };
/** hair under a hat: temples, over the ears, around the back to a soft nape; an ink line along its front edge and hem */
export const hattedHairGeo = (hat: string, kind: HairKind, seed: number) => {
  const key = "hatted|" + hat + "|" + kind + "|" + seed;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const a0d = HAT_HAIR_A0[hat] ?? 62;
  const long = kind === "bob";
  const start = kind === "sides" ? 1.15 : 0.92;
  const a0 = () => a0d * D2R;
  const a1 = (th: number) => {
    const f = fromFront(th);
    const base = (long ? 122 : 86) + (long ? 12 : 32) * sstep(1.55, 2.8, f) + 4 * sstep(start, start + 0.4, f) * (1 - sstep(1.3, 1.9, f));
    return (base + 2.8 * Math.abs(Math.sin(th * 5 + seed * 1.3)) + 1.2 * Math.sin(th * 2 + seed)) * D2R;
  };
  const thick = (s: number, th: number) => {
    const f = fromFront(th);
    const puff = (kind === "curly" ? 0.058 : 0.05) + 0.014 * sstep(1.1, 1.6, f) * (1 - sstep(2.0, 2.6, f));
    const front = 0.5 + 0.5 * sstep(start, start + 0.2, f);
    return puff * sstep(0, 0.35, s) * (1 - 0.5 * sstep(0.7, 1, s)) * front + 0.003;
  };
  const t0 = start;
  const t1 = Math.PI * 2 - start;
  const g = capGeo({ seed, a0, a1, t0, t1, nt: 100, na: 24, thick });
  const hv = headVariant(seed);
  const v = new THREE.Vector3();
  const at = (th: number, s: number) => {
    const a = a0() + (a1(th) - a0()) * s;
    headPoint(Math.sin(a) * Math.sin(th), Math.cos(a), Math.sin(a) * Math.cos(th), hv, v);
    const k = 1 + thick(s, th) + 0.002;
    return new THREE.Vector3(v.x * k, v.y * k, v.z * k);
  };
  const line: THREE.Vector3[] = [];
  for (let j = 3; j <= 10; j++) line.push(at(t0 + 0.004, j / 10));
  for (let i = 1; i < 80; i++) line.push(at(t0 + ((t1 - t0) * i) / 80, 1));
  for (let j = 10; j >= 3; j--) line.push(at(t1 - 0.004, j / 10));
  g.userData.hem = line;
  hairCache.set(key, g);
  return g;
};
const hemCache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
/** ink tube along a hatted hair shell's front edges and hem (head-local units) */
export const hairHemGeo = (hair: THREE.BufferGeometry, r = 0.0036) => {
  const hit = hemCache.get(hair);
  if (hit) return hit;
  const pts = hair.userData.hem as THREE.Vector3[] | undefined;
  if (!pts) return null;
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 260, r, 6, false);
  hemCache.set(hair, g);
  return g;
};

// ------------------------------------------------------------------ torso (lathe with a shaped cross-section)
export const torsoProfileAt = (t: number, kind: TorsoKind) => {
  if (t <= 0 || t >= 1) return 0;
  const P = TORSO_SHAPES[kind].profile;
  for (let i = 1; i < P.length; i++) {
    if (t <= P[i][0]) {
      const [t0, r0] = P[i - 1];
      const [t1, r1] = P[i];
      const u = (t - t0) / (t1 - t0);
      const k = (1 - Math.cos(u * Math.PI)) / 2; // cosine interpolation keeps the silhouette round
      return r0 + (r1 - r0) * k;
    }
  }
  return 0;
};

/** torso geometry for a kind and size; origin at the torso bottom (y = 0 … height) */
const torsoCache = new Map<string, THREE.BufferGeometry>();
export const torsoGeo = (kind: TorsoKind, width: number, depth: number, height: number) => {
  const key = [kind, width.toFixed(3), depth.toFixed(3), height.toFixed(3)].join("|");
  const hit = torsoCache.get(key);
  if (hit) return hit;
  const H = TORSO_H * height;
  const pts: THREE.Vector2[] = [];
  const N = 56;
  for (let i = 0; i <= N; i++) {
    const t = (1 - Math.cos((i / N) * Math.PI)) / 2; // denser near the round ends
    let r = torsoProfileAt(t, kind);
    if (i === 0 || i === N) r = 0.0001;
    pts.push(new THREE.Vector2(r * TORSO_R * width, t * H));
  }
  const g = new THREE.LatheGeometry(pts, 72, Math.PI, Math.PI * 2);
  // shaped cross-section: superellipse of the given exponent (2 = round)
  const ex = TORSO_SHAPES[kind].cross;
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-6) continue;
    const c = Math.abs(x / r);
    const s = Math.abs(z / r);
    const k = Math.pow(Math.pow(c, ex) + Math.pow(s, ex), -1 / ex);
    // squarer only through the middle; the rounded top and bottom stay round
    const t = p.getY(i) / H;
    const blend = sstep(0.02, 0.2, t) * (1 - sstep(0.86, 0.98, t));
    const f = 1 + (k - 1) * blend * 0.82;
    p.setX(i, x * f);
    p.setZ(i, z * f * TORSO_DEPTH * depth);
  }
  // uv.y = height fraction, so painted rows are true heights
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / H);
  smoothSeams(g);
  torsoCache.set(key, g);
  return g;
};

// ------------------------------------------------------------------ limbs, hands, shoes
/** a tube along points whose radius eases from r0 to r1; uv: u along, v around */
export const taperTube = (pts: THREE.Vector3[], r0: number, r1: number, seg = 32, radial = 14) => {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const frames = curve.computeFrenetFrames(seg, false);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const c = curve.getPointAt(u);
    const r = r0 + (r1 - r0) * sstep(0, 1, u);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      pos.push(c.x + r * (ca * n.x + sa * b.x), c.y + r * (ca * n.y + sa * b.y), c.z + r * (ca * n.z + sa * b.z));
      uv.push(u, j / radial);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = (i + 1) * (radial + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return smoothSeams(g);
};

export const sphere = (() => {
  let g: THREE.SphereGeometry | null = null;
  return () => (g ??= new THREE.SphereGeometry(1, 28, 20));
})();

/** a mitten hand: a slightly flattened ball (radius 1, scaled by the hand radius) */
export const handGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.SphereGeometry(1, 28, 20);
    s.scale(0.92, 1.08, 0.82);
    g = smoothSeams(s);
    return g;
  };
})();

/** a cuff ring (sleeve end / pant hem): a short flared band around +y, radius 1 */
export const cuffGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const l = new THREE.LatheGeometry(
      [
        [0.82, -0.6],
        [1.0, -0.5],
        [1.06, 0],
        [1.0, 0.5],
        [0.82, 0.6],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      28,
    );
    g = smoothSeams(l);
    return g;
  };
})();

/** a small shoe (toe toward +z), origin under the ankle on the ground; the upper and the sole */
let shoeGeos: { upper: THREE.BufferGeometry; sole: THREE.BufferGeometry } | null = null;
export const shoeGeo = () => {
  if (shoeGeos) return shoeGeos;
  const u = new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const p = u.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i);
    const z = p.getZ(i);
    // a rounder, higher toe box and a lower heel
    const toe = sstep(-0.2, 0.9, z);
    y = Math.max(0, y) * (0.85 + 0.25 * (1 - toe)) + 0.0;
    p.setXYZ(i, x * SHOE.w * (1 + 0.12 * toe), y * SHOE.h + SHOE.sole * 0.6, z * SHOE.l + SHOE.fwd);
  }
  const upper = smoothSeams(u);
  const sh = new THREE.Shape();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const toe = Math.sin(a) > 0 ? 1.1 : 1;
    const x = Math.cos(a) * SHOE.w * 1.06 * toe;
    const z = Math.sin(a) * SHOE.l * 1.04 + SHOE.fwd;
    if (i === 0) sh.moveTo(x, z);
    else sh.lineTo(x, z);
  }
  const sole = new THREE.ExtrudeGeometry(sh, { depth: SHOE.sole, bevelEnabled: true, bevelThickness: SHOE.sole * 0.25, bevelSize: SHOE.sole * 0.3, bevelSegments: 2, curveSegments: 8 });
  // shape y -> +z (toe forward), extrude depth -> -y; lift it onto the ground
  sole.rotateX(Math.PI / 2);
  sole.translate(0, SHOE.sole * 1.25, 0);
  sole.computeVertexNormals();
  shoeGeos = { upper, sole };
  return shoeGeos;
};

// ------------------------------------------------------------------ hats (head-local, before the head scale)
const lathe = (pts: [number, number][], seg = 64, zs = HEAD_DEPTH * 1.03) => {
  const g = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
    Math.PI,
    Math.PI * 2,
  );
  g.scale(1, 1, zs);
  return smoothSeams(g);
};

/** a curved bill in front; y = height of its root, len = how far it sticks out, droop = downward tilt (rad) */
export const billGeo = (y: number, len: number, rx: number, rz: number, droop: number, thick = 0.008, span = 70) => {
  const shape = new THREE.Shape();
  const n = 28;
  const A = span * D2R;
  for (let i = 0; i <= n; i++) {
    const a = -A + (2 * A * i) / n;
    const x = Math.sin(a) * rx * 1.03;
    const z = Math.cos(a) * (rz + len * Math.pow(Math.cos(a), 1.2));
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = n; i >= 0; i--) {
    const a = -A + (2 * A * i) / n;
    shape.lineTo(Math.sin(a) * rx * 0.95, Math.cos(a) * rz * 0.9);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.4, bevelSize: thick * 0.5, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(Math.PI / 2);
  g.translate(0, thick * 0.5, -rz * 0.9);
  // a slight side-to-side curve, like a worn cap bill
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.35 * Math.pow(p.getX(i) / (rx * 1.1), 2) * len * 0.35);
  g.rotateX(droop);
  g.translate(0, y, rz * 0.9);
  g.computeVertexNormals();
  return g;
};

export type HatPart = { geo: THREE.BufferGeometry; color: string; spec?: number; hull?: boolean; inkK?: number; cast?: boolean; rim?: number; tex?: "panels" | "rib" | "weave" | "tweed" | null };

const hatCache = new Map<string, HatPart[]>();
/** hat parts (geometry + color role). Color "hat" = the hat color, "band" = the band / accent color. */
export const hatParts = (hat: string, seed: number): HatPart[] => {
  const key = hat + "|" + seed;
  const hit = hatCache.get(key);
  if (hit) return hit;
  const parts: HatPart[] = [];
  const top = HEAD_TOP * HEAD_HW; // crown height above the widest row
  const R = HEAD_HW;
  switch (hat) {
    case "cap": {
      // a six-panel cap: a rounded crown, a top button, a long curved bill
      const c = new THREE.SphereGeometry(1, 64, 28, 0, Math.PI * 2, 0, Math.PI / 2);
      c.scale(R * 1.07, top * 0.98, R * 1.07 * HEAD_DEPTH * 1.04);
      c.translate(0, R * 0.36, -R * 0.02);
      parts.push({ geo: smoothSeams(c), color: "hat", spec: 0.25, hull: true, cast: true, tex: "panels" });
      parts.push({ geo: lathe([[R * 1.07, R * 0.3], [R * 1.09, R * 0.34], [R * 1.085, R * 0.44], [R * 1.06, R * 0.47]], 64, HEAD_DEPTH * 1.04 * 1.0), color: "band", spec: 0.15, hull: true });
      parts.push({ geo: billGeo(R * 0.34, R * 0.78, R * 1.06, R * 1.0, 0.16, 0.0075, 66), color: "hat", spec: 0.2, hull: true, cast: true });
      const b = new THREE.SphereGeometry(R * 0.085, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      b.translate(0, R * 0.36 + top * 0.98 - R * 0.01, -R * 0.02);
      parts.push({ geo: b, color: "hat", spec: 0.2, hull: true, inkK: 0.6 });
      break;
    }
    case "flat": {
      // a flat cap: a low, wide crown pulled forward over a short stiff bill, a cloth button on top
      const c = new THREE.SphereGeometry(1, 48, 22, 0, Math.PI * 2, 0, Math.PI / 2);
      c.scale(R * 1.16, R * 0.5, R * 1.2);
      c.translate(0, R * 0.62, R * 0.04);
      c.rotateX(0.2);
      parts.push({ geo: smoothSeams(c), color: "hat", spec: 0.1, hull: true, cast: true, tex: "tweed" });
      parts.push({ geo: billGeo(R * 0.6, R * 0.42, R * 1.02, R * 1.02, 0.3, 0.0068, 54), color: "hat", spec: 0.1, hull: true, cast: true });
      const b = new THREE.SphereGeometry(R * 0.07, 12, 8);
      b.scale(1, 0.6, 1);
      b.translate(0, R * 1.12, R * 0.12);
      parts.push({ geo: b, color: "hat", hull: true, inkK: 0.6 });
      break;
    }
    case "beanie": {
      // a knit beanie hugging the head, a folded rib cuff, a pom-pom
      parts.push({
        geo: capGeo({ seed, a0: () => 0, a1: () => 74 * D2R, thick: (s) => 0.075 + 0.05 * (1 - s) * (1 - s), nt: 72, na: 24 }),
        color: "hat",
        spec: 0.05,
        hull: true,
        cast: true,
        tex: "rib",
      });
      parts.push({
        geo: capGeo({ seed, a0: () => 60 * D2R, a1: () => 80 * D2R, thick: (s) => 0.12 + 0.02 * Math.sin(Math.PI * s), nt: 72, na: 10 }),
        color: "hat",
        spec: 0.05,
        hull: true,
        cast: true,
        tex: "rib",
      });
      const pom = new THREE.IcosahedronGeometry(R * 0.26, 3);
      const pp = pom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        const v = new THREE.Vector3(pp.getX(i), pp.getY(i), pp.getZ(i));
        const k = 1 + 0.09 * Math.sin(v.x * 140) * Math.sin(v.y * 150) * Math.sin(v.z * 130);
        pp.setXYZ(i, v.x * k, v.y * k, v.z * k);
      }
      pom.translate(0, top * 1.12 + R * 0.26, 0);
      parts.push({ geo: smoothSeams(mergeVertices(pom)), color: "band", spec: 0, hull: true, inkK: 0.7, cast: true });
      break;
    }
    case "sunhat": {
      // a soft sun hat: a rounded crown, a ribbon band, a wide brim that dips a little
      parts.push({
        geo: lathe([[R * 0.98, R * 0.36], [R * 1.0, R * 0.6], [R * 0.96, R * 0.92], [R * 0.82, R * 1.18], [R * 0.5, R * 1.3], [0, R * 1.33]]),
        color: "hat",
        spec: 0.08,
        hull: true,
        cast: true,
        tex: "weave",
      });
      parts.push({ geo: lathe([[R * 1.005, R * 0.37], [R * 1.02, R * 0.4], [R * 1.02, R * 0.56], [R * 1.0, R * 0.6]]), color: "band", spec: 0.25, hull: true });
      const brim: [number, number][] = [];
      for (let i = 0; i <= 10; i++) {
        const s = i / 10;
        brim.push([R * (0.97 + 0.95 * s), R * (0.4 - 0.2 * s * s)]);
      }
      for (let i = 10; i >= 0; i--) {
        const s = i / 10;
        brim.push([R * (0.97 + 0.95 * s), R * (0.4 - 0.2 * s * s) + R * 0.05]);
      }
      parts.push({ geo: lathe(brim, 72, HEAD_DEPTH * 1.08), color: "hat", spec: 0.05, hull: true, cast: true, tex: "weave", rim: 0 });
      break;
    }
    default:
      break;
  }
  hatCache.set(key, parts);
  return parts;
};

// ------------------------------------------------------------------ glasses (head-local)
/** round wire glasses: two rims, a bridge and temple arms, sitting just in front of the eyes */
export const glassesGeo = (seed: number, eyeX: number, eyeY: number) => {
  const key = "glasses|" + seed + "|" + eyeX + "|" + eyeY;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const hv = headVariant(seed);
  const geos: THREE.BufferGeometry[] = [];
  const rimR = HEAD_HW * 0.2;
  const wire = HEAD_HW * 0.014;
  const centers: THREE.Vector3[] = [];
  for (const s of [-1, 1]) {
    const p = facePoint(s * eyeX, -eyeY, hv);
    p.z += HEAD_HW * 0.1;
    centers.push(p);
    const t = new THREE.TorusGeometry(rimR, wire, 8, 36);
    t.scale(1, 0.86, 1);
    t.rotateY(s * 0.16);
    t.translate(p.x, p.y, p.z);
    geos.push(t);
  }
  const bridge = new THREE.CatmullRomCurve3([
    centers[0].clone().add(new THREE.Vector3(rimR * 0.98, rimR * 0.2, 0)),
    new THREE.Vector3(0, centers[0].y + rimR * 0.42, centers[0].z + HEAD_HW * 0.04),
    centers[1].clone().add(new THREE.Vector3(-rimR * 0.98, rimR * 0.2, 0)),
  ]);
  geos.push(new THREE.TubeGeometry(bridge, 16, wire * 0.9, 6, false));
  for (const [i, s] of [[0, -1], [1, 1]] as [number, number][]) {
    const c = centers[i];
    const ear = headPoint(s, EAR.y + 0.05, -0.1, hv, new THREE.Vector3());
    const arm = new THREE.CatmullRomCurve3([
      c.clone().add(new THREE.Vector3(s * rimR, rimR * 0.15, -wire)),
      new THREE.Vector3(c.x + s * rimR * 1.6, c.y + rimR * 0.2, c.z - HEAD_HW * 0.35),
      new THREE.Vector3(ear.x * 1.06, ear.y + HEAD_HW * 0.06, ear.z * 0.5 + c.z * 0.15),
      new THREE.Vector3(ear.x * 1.04, ear.y + HEAD_HW * 0.02, ear.z),
    ]);
    geos.push(new THREE.TubeGeometry(arm, 20, wire * 0.8, 6, false));
  }
  const merged = mergeGeos(geos);
  hairCache.set(key, merged);
  return merged;
};

/** dark comic sunglasses (thick frames + tinted lens plates) */
export const sunglassesGeo = (seed: number, eyeX: number, eyeY: number) => {
  const key = "sunglasses|" + seed + "|" + eyeX + "|" + eyeY;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const hv = headVariant(seed);
  const geos: THREE.BufferGeometry[] = [];
  const w = HEAD_HW * 0.42;
  const h = HEAD_HW * 0.28;
  const d = HEAD_HW * 0.05;
  for (const s of [-1, 1]) {
    const p = facePoint(s * eyeX, -eyeY, hv);
    p.z += HEAD_HW * 0.12;
    const lens = new THREE.BoxGeometry(w, h, d);
    lens.rotateY(s * 0.16);
    lens.translate(p.x, p.y, p.z);
    geos.push(lens);
  }
  const bridgeP = facePoint(0, -eyeY - 0.04, hv);
  const bridge = new THREE.BoxGeometry(HEAD_HW * 0.36, HEAD_HW * 0.06, d);
  bridge.translate(0, bridgeP.y, bridgeP.z + HEAD_HW * 0.12);
  geos.push(bridge);
  const merged = mergeGeos(geos);
  hairCache.set(key, merged);
  return merged;
};

/** concatenate non-indexed / indexed geometries (position + normal only) */
export const mergeGeos = (geos: THREE.BufferGeometry[]) => {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  let base = 0;
  for (const g0 of geos) {
    const g = g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
    else for (let i = 0; i < p.count; i++) idx.push(i + base);
    base += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
};

// ==================== SKELETON ====================
// The character's layout and arm chain, shared by Character3D (drawing) and core/ik.ts (props in the hand), so a hand
// placed by IK is exactly where the drawn hand is. All lengths are fractions of the character's height (h = 1).




export type ArmPose = {
  /** [shoulder, elbow] in degrees: 0 = hanging straight down, + = raised outward / forward in the arm plane */
  armL?: [number, number];
  armR?: [number, number];
  /** turns the arm plane forward (+, in front of the body), degrees */
  armLFwd?: number;
  armRFwd?: number;
  /** whole-body lean about the feet, degrees (+ = forward) */
  lean?: number;
  /** body bob in 1/430 h steps (small hops, nods of the body) */
  bob?: number;
};


const X_AXIS = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

export type Layout = {
  b: Build;
  headH: number; // head height
  chinY: number;
  headY: number; // head origin (widest row)
  torsoTop: number;
  torsoY0: number; // torso bottom
  torsoH: number;
  hipY: number;
  shoulderY: number;
  shoulderX: number;
  upper: number;
  fore: number;
  neckY0: number;
  neckY1: number;
};

const layoutCache = new Map<string, Layout>();
/** where everything sits for a build (cached) */
export const layoutOf = (build?: Partial<Build>): Layout => {
  const b = buildOf(build);
  const key = JSON.stringify(b);
  const hit = layoutCache.get(key);
  if (hit) return hit;
  const hs = b.headScale;
  const headH = (HEAD_TOP + HEAD_BOT) * HEAD_HW * hs;
  const chinY = 1 - headH;
  const headY = chinY + HEAD_BOT * HEAD_HW * hs;
  const torsoTop = chinY + TORSO_TUCK - (b.neck - 1) * NECK_LEN;
  const torsoH = TORSO_H * b.torsoHeight;
  const torsoY0 = torsoTop - torsoH;
  const shoulderY = torsoY0 + SHOULDER_T * torsoH;
  const l: Layout = {
    b,
    headH,
    chinY,
    headY,
    torsoTop,
    torsoY0,
    torsoH,
    hipY: torsoY0 + HIP_T * torsoH,
    shoulderY,
    shoulderX: torsoRadius(shoulderY, torsoY0, torsoH, b) * SHOULDER_IN,
    upper: UPPER_ARM * b.armLength,
    fore: FOREARM * b.armLength,
    neckY0: torsoTop - torsoH * 0.2,
    neckY1: chinY + HEAD_BOT * HEAD_HW * hs * 0.45,
  };
  if (layoutCache.size > 200) layoutCache.clear();
  layoutCache.set(key, l);
  return l;
};

const torsoRadius = (y: number, y0: number, h: number, b: Build) => TORSO_R * b.torsoWidth * torsoProfileAt((y - y0) / h, b.torso);
/** torso half-width (x) at height y above the soles */
export const torsoRadiusAt = (y: number, l: Layout) => torsoRadius(y, l.torsoY0, l.torsoH, l.b);

/** shoulder, elbow and hand center of one arm in the upper-body frame (before stoop, bob, lean and yaw) */
export const armChain = (pose: ArmPose, side: "L" | "R", l: Layout) => {
  const s = side === "L" ? -1 : 1;
  const ang = (side === "L" ? pose.armL : pose.armR) ?? [6, 6];
  const fw = (ARM_PLANE_DEG + ((side === "L" ? pose.armLFwd : pose.armRFwd) ?? 0)) * D2R;
  const out = new THREE.Vector3(s * Math.cos(fw), 0, Math.sin(fw));
  const r1 = ang[0] * D2R;
  const r2 = (ang[0] + ang[1]) * D2R;
  const S = new THREE.Vector3(s * l.shoulderX, l.shoulderY, 0.004);
  const E = S.clone().addScaledVector(out, l.upper * Math.sin(r1)).addScaledVector(UP, -l.upper * Math.cos(r1));
  const H = E.clone().addScaledVector(out, l.fore * Math.sin(r2)).addScaledVector(UP, -l.fore * Math.cos(r2));
  return { S, E, H };
};

/** upper-body frame → character frame (h = 1, before yaw): stoop about the hips, bob, then lean about the feet */
export const toCharacter = (p: THREE.Vector3, l: Layout, pose: ArmPose) => {
  const q = p.clone();
  if (l.b.stoop) {
    q.y -= l.hipY;
    q.applyAxisAngle(X_AXIS, l.b.stoop * D2R);
    q.y += l.hipY;
  }
  q.y += (pose.bob ?? 0) / 430;
  q.applyAxisAngle(X_AXIS, (pose.lean ?? 0) * D2R);
  return q;
};

/** the hand center in the character frame (h = 1, before yaw); the drawn hand sits exactly here when not walking */
export const handLocal = (pose: ArmPose, side: "L" | "R", build?: Partial<Build>) => {
  const l = layoutOf(build);
  return toCharacter(armChain(pose, side, l).H, l, pose);
};

// ==================== MATERIAL ====================
// Character materials: a smooth wrap-lit toon material for skin, cloth, hair and hats (form shade toward the
// silhouette and the underside, a warm skin shade, a cool cloth shade, a back-light rim, a restrained sheen), an
// object-space face decal with a flush, and the inverted-hull ink. The numbers live in family.ts (LIGHT, INK, INK_PX).
// Modifies three.js shader chunks (MIT licensed).



// ------------------------------------------------------------------ wrap ramp (smooth, never banded)
// x = dotNL * 0.5 + 0.5. A wide soft terminator: full key from dotNL ≈ 0.45, zero below dotNL ≈ -0.5.
let ramp: THREE.DataTexture | null = null;
export const charRamp = () => {
  if (ramp) return ramp;
  const N = 256;
  const d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const dot = (i / (N - 1)) * 2 - 1;
    let u = Math.min(1, Math.max(0, (dot + 0.5) / 0.95));
    u = u * u * (3 - 2 * u);
    // the lit side keeps a gentle gradient instead of a plateau
    const v = Math.min(1, u * (0.82 + 0.18 * Math.min(1, Math.max(0, (dot + 0.1) / 1.1))));
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(v * 255);
    d[i * 4 + 3] = 255;
  }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
  ramp.minFilter = THREE.LinearFilter;
  ramp.magFilter = THREE.LinearFilter;
  ramp.colorSpace = THREE.NoColorSpace;
  ramp.needsUpdate = true;
  return ramp;
};

/** Global look of every character material (tweak per act, e.g. a stronger rim at night). */
export const charLook = {
  uShadowTint: { value: new THREE.Color(...LIGHT.shadowTint) }, // ambient multiplier (cool cloth shade)
  uSkinShade: { value: new THREE.Color(...LIGHT.skinShade) }, // extra warmth in the skin's shadow side
  uRimAmt: { value: LIGHT.rim }, // back-light rim strength
  uEdge: { value: LIGHT.edge }, // soft form shade toward the silhouette
  uFillRim: { value: LIGHT.fillRim }, // a whisper of ambient fresnel so dark clothes keep their silhouette
  uSkinKeep: { value: LIGHT.skinKeep }, // 0..1: how much a warm key is desaturated on skin
  uSkinLift: { value: LIGHT.skinLift }, // 1 = off; > 1 lifts mid / shadow skin
  uSkinWhite: { value: LIGHT.skinWhite }, // 0..1 pull of lit skin toward neutral
  uSkinMax: { value: LIGHT.skinMax }, // skin and face whites roll off below this
  // decal ink and hulls are pushed this far below black in the linear HDR color pass, so bloom from the lit face
  // that lands on them cancels and they grade to the same black as the post ink lines
  uInkDeep: { value: LIGHT.inkDeep },
};

const VERT_PARS = /* glsl */ `
varying vec3 vObjP;
varying vec3 vWorldN;
`;
const VERT_MAIN = /* glsl */ `
  vObjP = position;
  vWorldN = normalize(mat3(modelMatrix) * objectNormal);
`;

const FRAG_PARS = /* glsl */ `
varying vec3 vObjP;
varying vec3 vWorldN;
uniform vec3 uShadowTint;
uniform vec3 uSkinShade;
uniform float uRimAmt;
uniform float uEdge;
uniform float uFillRim;
uniform float uSpec;
uniform float uGloss;
uniform float uFlush;
uniform float uAngry;
uniform float uSkinKeep;
uniform float uSkinLift;
uniform float uSkinWhite;
uniform float uSkinMax;
uniform float uFaceScale;
uniform float uFaceSpan;
uniform vec2 uFaceOffset;
uniform float uRimK;
uniform float uInkDeep;
#ifdef CHAR_FACE
uniform sampler2D uFaceMap;
#endif
`;

// face decal: planar projection of head-local xy onto the front of the head
const FRAG_MAP = /* glsl */ `
#include <map_fragment>
#ifdef CHAR_FACE
  vec4 faceDecal = vec4(0.0);
  float faceMask = 0.0;
  vec3 skinAlbedo = diffuseColor.rgb;
  {
    vec2 fuv = vec2(0.5) + (vObjP.xy - uFaceOffset) * uFaceScale;
    vec2 cp = (vObjP.xy - uFaceOffset) * uFaceScale * 2.0 * uFaceSpan; // head half-widths, y up
    float zh = vObjP.z * uFaceScale * 2.0 * uFaceSpan;
    float front = smoothstep(-0.05, 0.16, zh);
    // under the mouth the decal wraps a little around the jaw and under the chin (beard)
    float wrapM = smoothstep(-0.62, -0.46, -cp.y) * smoothstep(-0.7, -0.5, zh);
    vec4 fc = texture2D(uFaceMap, fuv);
    // flush: cheeks first, then the whole face
    float cheek = max(1.0 - length((cp - vec2(0.55, -0.36)) / vec2(0.28, 0.18)), 0.0)
                + max(1.0 - length((cp - vec2(-0.55, -0.36)) / vec2(0.28, 0.18)), 0.0);
    cheek = smoothstep(0.0, 0.7, cheek);
    float fl = uFlush * (0.4 + 0.52 * cheek) * front;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.32, 0.3), clamp(fl, 0.0, 0.8));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.54, 0.24, 0.74), clamp(uAngry, 0.0, 0.92));
    skinAlbedo = diffuseColor.rgb;
    faceDecal = fc;
    faceMask = fc.a * max(front, wrapM);
  }
#endif
`;

const LIGHTS_PARS = /* glsl */ `
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 lc = directLight.color;
#ifdef CHAR_FACE
  // skin keeps its own color under warm practicals; cool light keeps its color
  {
    float mx = max(max(lc.r, lc.g), max(lc.b, 1e-4));
    float warm = clamp((lc.r - lc.b) / mx, 0.0, 1.0);
    float l = dot(lc, vec3(0.2126, 0.7152, 0.0722));
    vec3 d = mix(lc, vec3(l), uSkinKeep * smoothstep(0.05, 0.45, warm));
    lc = d * (mx / max(max(d.r, d.g), max(d.b, 1e-4)));
  }
#endif
  vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * lc;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  float nl = dot(geometryNormal, directLight.direction);
  float nv = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
  float fr = 1.0 - nv;
  // back-light rim: a thin band just inside the silhouette on the side facing a light behind
  float back = smoothstep(-0.2, 0.5, -dot(directLight.direction, geometryViewDir));
  float rim = smoothstep(0.7, 0.83, fr) * smoothstep(0.0, 0.42, nl) * back;
  reflectedLight.directSpecular += directLight.color * rim * uRimAmt * uRimK * (0.3 + 0.7 * material.diffuseColor) * 0.6;
  // sheen: a soft streak along the lit silhouette + a small highlight
  if (uSpec + uGloss > 0.0) {
    float streak = smoothstep(0.66, 0.71, fr) * (1.0 - smoothstep(0.76, 0.81, fr)) * smoothstep(0.25, 0.6, nl);
    vec3 hv = normalize(directLight.direction + geometryViewDir);
    float bl = smoothstep(0.978, 0.989, dot(geometryNormal, hv));
    reflectedLight.directSpecular += min(directLight.color, vec3(1.5)) * (streak * 0.45 * uSpec + bl * 0.5 * uGloss) * 0.4;
  }
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;

const FRAG_OUT = /* glsl */ `
#ifdef CHAR_FACE
  vec3 shadeTint = uShadowTint * uSkinShade;
#else
  vec3 shadeTint = uShadowTint;
#endif
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse * shadeTint;
  {
    vec3 vN = normalize(normal);
    float nv = clamp(dot(vN, normalize(vViewPosition)), 0.0, 1.0);
    float edge = 1.0 - smoothstep(0.0, 0.6, nv);
    float under = 1.0 - smoothstep(-0.85, 0.25, vWorldN.y);
    outgoingLight *= 1.0 - uEdge * edge * (0.55 + 0.75 * under) - 0.09 * under;
    outgoingLight += reflectedLight.indirectDiffuse * smoothstep(0.55, 0.95, 1.0 - nv) * uFillRim * 4.0 * uRimK;
    outgoingLight += reflectedLight.directSpecular;
  }
#ifdef CHAR_FACE
  {
    // the light falling on this point, independent of the skin color: the decal is lit by it
    vec3 lightK = min(outgoingLight / max(skinAlbedo, vec3(0.02)), vec3(1.6));
    // skin: a gentle lift of the mid / shadow values, hue kept, rolled off before clipping
    vec3 c = max(outgoingLight, vec3(0.0));
    float mx = max(max(c.r, c.g), max(c.b, 1e-4));
    float x = mx / (1.0 + max(mx - 1.0, 0.0));
    float lifted = (1.0 - pow(1.0 - clamp(x, 0.0, 1.0), uSkinLift)) * uSkinMax;
    c *= lifted / mx;
    float cm = max(max(c.r, c.g), c.b);
    c = mix(c, vec3(cm * 0.985), uSkinWhite * smoothstep(0.15, 0.7, cm));
    // decal: its own color under the same light (ink stays ink, eye whites stay white on any skin tone)
    vec3 dc = faceDecal.rgb * lightK;
    float dm = max(max(dc.r, dc.g), max(dc.b, 1e-4));
    dc *= min(1.0, uSkinMax / dm);
    outgoingLight = mix(c, dc, faceMask);
    float inkness = faceMask * (1.0 - smoothstep(0.05, 0.18, max(max(faceDecal.r, faceDecal.g), faceDecal.b)));
    outgoingLight -= vec3(uInkDeep * inkness);
  }
#endif
  outgoingLight += totalEmissiveRadiance;
`;

const charPatch = (m: THREE.MeshToonMaterial, extra: Record<string, THREE.IUniform>) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, charLook, extra);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + VERT_PARS)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT_MAIN);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + FRAG_PARS)
      .replace("#include <map_fragment>", FRAG_MAP)
      .replace("#include <lights_toon_pars_fragment>", LIGHTS_PARS)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", FRAG_OUT);
  };
  m.customProgramCacheKey = () => "char-family" + (m.defines && "CHAR_FACE" in m.defines ? "-skin" : "");
};

const baseUniforms = (o: { spec?: number; gloss?: number; rim?: number }) => ({
  uSpec: { value: o.spec ?? 0 },
  uGloss: { value: o.gloss ?? 0 },
  uFlush: { value: 0 },
  uAngry: { value: 0 },
  uFaceScale: { value: 1 },
  uFaceSpan: { value: 1 },
  uFaceOffset: { value: new THREE.Vector2() },
  uRimK: { value: o.rim ?? 1 },
});

const charMatCache = new Map<string, THREE.MeshToonMaterial>();
/** Shared lit character material (cloth, hair, hats, shoes, props). spec 0..1 = sheen streak, gloss = highlight. */
export const charMat = (color: string, o: { spec?: number; gloss?: number; map?: THREE.Texture | null; emissive?: string; side?: THREE.Side; rim?: number } = {}) => {
  const key = [color, o.spec ?? 0, o.gloss ?? 0, o.map ? o.map.uuid : "", o.emissive ?? "", o.side ?? 0, o.rim ?? 1].join("|");
  const hit = charMatCache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshToonMaterial({ color, gradientMap: charRamp(), map: o.map ?? null, side: o.side ?? THREE.FrontSide });
  if (o.emissive) {
    m.emissive.set(o.emissive);
    m.emissiveIntensity = 1;
  }
  charPatch(m, baseUniforms(o));
  if (charMatCache.size > 400) charMatCache.clear();
  charMatCache.set(key, m);
  return m;
};

export type FaceUniforms = { uFaceMap: { value: THREE.Texture | null }; uFlush: { value: number }; uAngry: { value: number }; uFaceScale: { value: number }; uFaceSpan: { value: number } };

/** Per-instance skin material that carries the face decal (one per head). */
export const faceMat = (albedo: string, faceScale: number, faceSpan: number) => {
  const m = new THREE.MeshToonMaterial({ color: albedo, gradientMap: charRamp() });
  m.defines = { CHAR_FACE: "" };
  const u = { ...baseUniforms({}), uFaceMap: { value: null as THREE.Texture | null } };
  u.uFaceScale.value = faceScale;
  u.uFaceSpan.value = faceSpan;
  charPatch(m, u as unknown as Record<string, THREE.IUniform>);
  m.userData.u = u;
  return m;
};

let blank: THREE.DataTexture | null = null;
const skinCache = new Map<string, THREE.MeshToonMaterial>();
/** Shared skin material without a decal (neck, ears, hands): lit exactly like the face. */
export const skinMat = (albedo: string) => {
  const hit = skinCache.get(albedo);
  if (hit) return hit;
  if (!blank) {
    blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
    blank.needsUpdate = true;
  }
  const m = faceMat(albedo, 1, 1);
  (m.userData.u as FaceUniforms).uFaceMap.value = blank;
  if (skinCache.size > 64) skinCache.clear();
  skinCache.set(albedo, m);
  return m;
};

// ------------------------------------------------------------------ inverted-hull ink
const HULL_VERT = /* glsl */ `
uniform float uWidth;      // object units (character h = 1) at the sides
uniform float uUnder;      // extra factor for the underside (n.y < 0)
uniform float uMinPx;      // never thinner than this on screen
uniform float uViewH;      // viewport height in px
uniform float uMaxPx;      // never wider than this on screen (sides; the underside may reach 1.6x)
#include <common>
#include <clipping_planes_pars_vertex>
void main() {
  vec3 n = normalize(normal);
  vec3 wn = normalize(mat3(modelMatrix) * n);
  float sc = length(modelMatrix[0].xyz);
  vec4 mv0 = modelViewMatrix * vec4(position, 1.0);
  float wpp = 2.0 * max(-mv0.z, 0.01) / (projectionMatrix[1][1] * uViewH);
  if (projectionMatrix[3][3] > 0.5) wpp = 2.0 / (projectionMatrix[1][1] * uViewH);
  float under = 1.0 - smoothstep(-0.9, 0.2, wn.y);
  float w = uWidth * (1.0 + uUnder * under);
  // capped in px: in close-ups the hull and the post ink on both of its edges merge into one solid stroke
  w = min(w, uMaxPx * (1.0 + 0.6 * under) * wpp / sc);
  w = max(w, uMinPx * wpp / sc);
  vec3 p = position + n * w;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  // push the hull a hair back so it never z-fights the surface it outlines
  gl_Position.z += 0.00002 * gl_Position.w;
  #include <clipping_planes_vertex>
}
`;
const HULL_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uInkDeep;
void main() {
  gl_FragColor = vec4(uColor - vec3(uInkDeep), 1.0);
  #include <colorspace_fragment>
}
`;

export const hullUniforms = { uViewH: { value: 1920 }, uInk: { value: new THREE.Color(INK) }, uMaxPx: { value: INK_PX.max } };
/** Character ink color for every hull and flat-ink part (e.g. a bluer ink at night). Call during render. */
export const setCharInk = (c: string) => {
  hullUniforms.uInk.value.set(c);
  inkMat().color.set(c);
};
const hullMatCache = new Map<string, THREE.ShaderMaterial>();

/** Ink hull: width in object units of the character (h = 1). */
export const hullMat = (width: number, under = 0.5, color?: string, minPx = INK_PX.min) => {
  const key = [width.toFixed(5), under, color ?? "shared", minPx].join("|");
  const hit = hullMatCache.get(key);
  if (hit) return hit;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uWidth: { value: width },
      uUnder: { value: under },
      uMinPx: { value: minPx },
      uColor: color ? { value: new THREE.Color(color) } : hullUniforms.uInk,
      uViewH: hullUniforms.uViewH,
      uMaxPx: hullUniforms.uMaxPx,
      uInkDeep: charLook.uInkDeep,
    },
    vertexShader: HULL_VERT,
    fragmentShader: HULL_FRAG,
    side: THREE.BackSide,
    fog: false,
    lights: false,
  });
  hullMatCache.set(key, m);
  return m;
};

const inkCache = new Map<string, THREE.MeshBasicMaterial>();
/** Flat ink (the hem line of hair under a hat, glasses wire). */
export const inkMat = (color = "shared") => {
  const hit = inkCache.get(color);
  if (hit) return hit;
  const m = new THREE.MeshBasicMaterial({ color: color === "shared" ? INK : color, toneMapped: false });
  inkCache.set(color, m);
  return m;
};
