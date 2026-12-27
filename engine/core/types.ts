// Shared types and pure math/color/timeline helpers.

export type V3 = [number, number, number];
export type Eyes = "open" | "wide" | "half" | "closed" | "squint" | "angry";
export type Mouth = "smile" | "grin" | "open" | "yell" | "flat" | "frown" | "o" | "smirk";
export type Hat = "none" | "cap" | "flat" | "beanie" | "sunhat";

export type Word = [string, number, number]; // [text, onsetS, endS]
export type Chunk = { words: string[]; a: number; b: number };

export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
export type Beat = { t: number; move: string; dur: number; word?: string };
export type BeatPrm = {
  frac?: number;
  deg?: number;
  up?: number;
  side?: number;
  pan?: number;
  tilt?: number;
  fov?: number;
  roll?: number;
  curve?: number;
  to?: Cam;
  dur?: number;
};
export type Shot = { cam: Cam; focus: V3; blur: number; fg: V3[] };

export type Key<T> = { at: number; value: T; dur?: number };

export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
const hexPair = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const smooth = (t: number, a: number, b: number): number => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const mix = (a: string, b: string, u: number): string => {
  const A = hexPair(a);
  const B = hexPair(b);
  const v = A.map((x, i) => Math.round(lerp(x, B[i], clamp(u))));
  return `#${v.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
};
export const settle = (x: number): number => {
  const p = clamp(x);
  return p * p * p * (10 + p * (6 * p - 15));
};
