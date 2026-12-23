// 18 preset 9:16 shot framings.
import type { Cam, Shot, V3 } from "../core/types.ts";
import { aim } from "./camera.ts";

export type { Cam, Shot };
type ShotIn = { feet: V3; height: number; facing: number; side?: number; fov?: number; headAt?: number };

const D2R = Math.PI / 180;
const head = (o: ShotIn): V3 => [o.feet[0], o.feet[1] + o.height * (o.headAt ?? 0.86), o.feet[2]];
const place = (o: ShotIn, dist: number, lensY: number, sideDeg: number): V3 => {
  const a = o.facing + sideDeg * D2R;
  return [o.feet[0] + Math.sin(a) * dist, o.feet[1] + lensY, o.feet[2] + Math.cos(a) * dist];
};
const distFor = (span: number, fill: number, fov: number) => span / fill / (2 * Math.tan((fov * D2R) / 2));
const fgSpots = (cam: V3, feet: V3, fov: number, k = 0.34, edge = 1.0): V3[] => {
  const dx = feet[0] - cam[0];
  const dz = feet[2] - cam[2];
  const L = Math.hypot(dx, dz) || 1;
  const rx = dz / L;
  const rz = -dx / L;
  const bx = cam[0] + dx * k;
  const bz = cam[2] + dz * k;
  const half = Math.tan(((fov * 9) / 16 / 2) * D2R) * L * k;
  const o = half * edge;
  return [
    [bx + rx * o, feet[1], bz + rz * o],
    [bx - rx * o * 1.2, feet[1], bz - rz * o * 1.2],
  ];
};

export const heroLow = (o: ShotIn & { fill?: number }): Shot => {
  const fov = o.fov ?? 56;
  const d = distFor(o.height, o.fill ?? 0.4, fov);
  const pos = place(o, d, o.height * 0.36, o.side ?? 30);
  const h = head(o);
  return { cam: aim(pos, h, fov, 0.33), focus: h, blur: 2.2, fg: fgSpots(pos, o.feet, fov) };
};
export const medium = (o: ShotIn): Shot => {
  const fov = o.fov ?? 48;
  const d = distFor(o.height * 0.75, 0.62, fov);
  const pos = place(o, d, o.height * 0.72, o.side ?? 28);
  const h = head(o);
  return { cam: aim(pos, h, fov, 0.36), focus: h, blur: 1.6, fg: fgSpots(pos, o.feet, fov, 0.4, 1.0) };
};
export const closeUp = (o: ShotIn): Shot => {
  const fov = o.fov ?? 42;
  const d = distFor(o.height * 0.55, 0.5, fov);
  const pos = place(o, d, o.height * 0.84, o.side ?? 25);
  const h = head(o);
  return { cam: aim(pos, h, fov, 0.38), focus: h, blur: 2.6, fg: [] };
};
export const wide = (o: ShotIn): Shot => {
  const fov = o.fov ?? 62;
  const d = distFor(o.height, 0.18, fov);
  const pos = place(o, d, Math.max(1.6, o.height * 1.1), o.side ?? 20);
  const h = head(o);
  return { cam: aim(pos, h, fov, 0.5), focus: h, blur: 0.6, fg: fgSpots(pos, o.feet, fov, 0.3, 0.8) };
};
export const interiorPOV = (o: ShotIn & { dist?: number; roll?: number }): Shot => {
  const fov = o.fov ?? 66;
  const d = o.dist ?? 1.25;
  const pos = place(o, d, o.height * 0.84, o.side ?? 36);
  const h = head(o);
  return { cam: { ...aim(pos, h, fov, 0.36), roll: o.roll ?? 3.5 }, focus: h, blur: 1.4, fg: [] };
};
export const overShoulder = (o: ShotIn & { listener?: V3; fill?: number }): Shot => {
  const fov = o.fov ?? 52;
  const d = distFor(o.height * 0.72, o.fill ?? 0.5, fov);
  const pos = place(o, d, o.height * 0.86, o.side ?? 42);
  const h = head(o);
  return { cam: aim(pos, h, fov, 0.36), focus: h, blur: 1.8, fg: [] };
};
export const twoShot = (o: ShotIn & { other: V3; fill?: number }): Shot => {
  const mid: V3 = [(o.feet[0] + o.other[0]) / 2, (o.feet[1] + o.other[1]) / 2, (o.feet[2] + o.other[2]) / 2];
  const fov = o.fov ?? 60;
  const d = distFor(o.height, o.fill ?? 0.38, fov);
  const pos = place({ ...o, feet: mid }, d, o.height * 0.56, o.side ?? 24);
  const h: V3 = [mid[0], mid[1] + o.height * (o.headAt ?? 0.84), mid[2]];
  return { cam: aim(pos, h, fov, 0.38), focus: h, blur: 1.2, fg: fgSpots(pos, mid, fov, 0.32, 1.05) };
};
export const highOverview = (o: ShotIn & { dist?: number; alt?: number }): Shot => {
  const fov = o.fov ?? 68;
  const d = o.dist ?? 11;
  const alt = o.alt ?? 10.5;
  const pos = place(o, d, alt, o.side ?? 28);
  const h = head(o);
  return { cam: aim(pos, h, fov, 0.52), focus: h, blur: 0.4, fg: [] };
};
export const birdEye = (o: ShotIn & { alt?: number; dist?: number; roll?: number }): Shot => {
  const fov = o.fov ?? 72;
  const alt = o.alt ?? 14;
  const d = o.dist ?? 4.5;
  const pos = place(o, d, alt, o.side ?? 18);
  const h = head(o);
  return { cam: { ...aim(pos, h, fov, 0.5), roll: o.roll ?? 4 }, focus: h, blur: 0.3, fg: [] };
};
export const lowTrack = (o: ShotIn & { dist?: number; roll?: number }): Shot => {
  const fov = o.fov ?? 74;
  const d = o.dist ?? distFor(o.height, 0.38, fov);
  const pos = place(o, d, 0.22, o.side ?? 20);
  const h = head(o);
  return { cam: { ...aim(pos, h, fov, 0.34), roll: o.roll ?? -2.5 }, focus: h, blur: 1.8, fg: fgSpots(pos, o.feet, fov, 0.26, 0.95) };
};
export const dutchHero = (o: ShotIn & { roll?: number; fill?: number }): Shot => {
  const base = heroLow({ ...o, fov: o.fov ?? 64, fill: o.fill ?? 0.42 });
  return { ...base, cam: { ...base.cam, roll: o.roll ?? 6.5 } };
};
export const whipStart = (o: ShotIn & { panDeg?: number }): Shot => {
  const base = medium(o);
  const a = ((o.panDeg ?? 30) * Math.PI) / 180;
  const dx = base.cam.look[0] - base.cam.pos[0];
  const dz = base.cam.look[2] - base.cam.pos[2];
  const rx = dx * Math.cos(a) + dz * Math.sin(a);
  const rz = -dx * Math.sin(a) + dz * Math.cos(a);
  return { ...base, cam: { ...base.cam, look: [base.cam.pos[0] + rx, base.cam.look[1], base.cam.pos[2] + rz] } };
};
export const macroProp = (target: V3, span = 0.6, fov = 44, fromOffset: V3 = [0.25, 0.08, 1.1]): Shot => {
  const d = distFor(span, 0.52, fov);
  const L = Math.hypot(fromOffset[0], fromOffset[1], fromOffset[2]) || 1;
  const pos: V3 = [target[0] + (fromOffset[0] / L) * d, target[1] + (fromOffset[1] / L) * d, target[2] + (fromOffset[2] / L) * d];
  return { cam: aim(pos, target, fov, 0.44), focus: target, blur: 2.2, fg: [] };
};
export const dollyIn = (o: ShotIn): Shot => closeUp({ ...o, fov: o.fov ?? 40 });
export const dollyOut = (o: ShotIn): Shot => wide({ ...o, fov: o.fov ?? 64 });
export const orbitShot = (o: ShotIn & { azimuthDeg?: number }): Shot => medium({ ...o, side: o.azimuthDeg ?? 48 });
export const craneReveal = (o: ShotIn): Shot => highOverview({ ...o, alt: 9.5, dist: 10 });
export const topDown = (target: V3, span = 4.5, fov = 56): Shot => {
  const d = distFor(span, 0.72, fov);
  return { cam: aim([target[0], target[1] + d, target[2] + 0.05], target, fov, 0.5), focus: target, blur: 0.2, fg: [] };
};

export const SHOTS = {
  heroLow, medium, closeUp, wide, interiorPOV, overShoulder, twoShot,
  highOverview, birdEye, lowTrack, dutchHero, whipStart, macroProp,
  dollyIn, dollyOut, orbitShot, craneReveal, topDown,
};
