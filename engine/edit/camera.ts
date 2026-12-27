// Camera rig: beat moves, continuous drift-push + parallax arc, shake, aim, aimSplit (offsetY=0.22),
// plus Hitchcock dollyZoomCam, orbitPushCam, and organic deterministic handheldBreath.
import type { Beat, BeatPrm, Cam, V3 } from "../core/types.ts";

export type { Beat, BeatPrm, Cam };
type Pose = { pos: V3; look: V3; fov: number; roll: number };

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const ease = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = (u: number): number => 1 - Math.pow(1 - clamp(u), 3);
const easeOutExpo = (u: number): number => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(u)));
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];

export const FPS = 30;
export const DRIFT = 0.03;
export const ARC = 1.5;

const moveAt = (m: string, p0: Pose, u: number, prm: BeatPrm): Pose => {
  if (prm.to) {
    const to = prm.to;
    const pos = mix(p0.pos, to.pos, u);
    if (prm.curve) {
      const dx = to.pos[0] - p0.pos[0];
      const dz = to.pos[2] - p0.pos[2];
      const L = Math.hypot(dx, dz) || 1;
      const arch = Math.sin(Math.PI * u) * prm.curve;
      pos[0] += (-dz / L) * arch;
      pos[2] += (dx / L) * arch;
    }
    return { pos, look: mix(p0.look, to.look, u), fov: p0.fov + (to.fov - p0.fov) * u, roll: p0.roll + ((to.roll ?? 0) - p0.roll) * u };
  }
  const d = sub(p0.look, p0.pos);
  const dist = len(d) || 1;
  const right: V3 = [-d[2] / dist, 0, d[0] / dist];
  switch (m) {
    case "PUSH":
    case "SLOWPUSH":
    case "MACRO":
    case "PULL":
    case "PUNCH": {
      const f = prm.frac ?? (m === "PUSH" ? 0.12 : m === "SLOWPUSH" ? 0.09 : m === "MACRO" ? 0.3 : m === "PULL" ? -0.16 : 0.08);
      return { ...p0, pos: add(p0.pos, d, f * u), roll: p0.roll + (prm.roll ?? 0) * Math.sin(Math.PI * u) };
    }
    case "RACK": {
      const targetFov = prm.fov ?? Math.max(34, p0.fov * 0.78);
      return { ...p0, fov: p0.fov + (targetFov - p0.fov) * u };
    }
    case "ZOOM_PUNCH": {
      const targetFov = prm.fov ?? Math.max(32, p0.fov * 0.82);
      return { ...p0, fov: p0.fov + (targetFov - p0.fov) * u, roll: p0.roll + (prm.roll ?? 3.5) * Math.sin(Math.PI * u) };
    }
    case "CRASH_ZOOM": {
      const eu = easeOutExpo(u);
      const targetFov = prm.fov ?? Math.max(24, p0.fov * 0.62);
      return {
        ...p0,
        pos: add(p0.pos, d, (prm.frac ?? 0.14) * eu),
        fov: p0.fov + (targetFov - p0.fov) * eu,
        roll: p0.roll + (prm.roll ?? -4.5) * Math.sin(Math.PI * u),
      };
    }
    case "DOLLY_ZOOM": {
      // Hitchcock / Vertigo effect: keeps tan(fov/2) * dist constant so subject stays locked in size while BG warps.
      const targetFov = prm.fov ?? Math.min(76, Math.max(26, p0.fov * 1.42));
      const curFov = p0.fov + (targetFov - p0.fov) * u;
      const k = Math.tan(((p0.fov * 0.5) * Math.PI) / 180) / Math.max(1e-4, Math.tan(((curFov * 0.5) * Math.PI) / 180));
      const newDist = Math.max(0.45, dist * k);
      const unitBack: V3 = [-d[0] / dist, -d[1] / dist, -d[2] / dist];
      return {
        ...p0,
        pos: add(p0.look, unitBack, newDist),
        fov: curFov,
        roll: p0.roll + (prm.roll ?? 0) * Math.sin(Math.PI * u),
      };
    }
    case "DRIFT_ORBIT": {
      const a = (((prm.deg ?? 18) * Math.PI) / 180) * u;
      const h = (prm.up ?? 0.12 * dist) * u;
      const orb = add(p0.look, rotY(sub(p0.pos, p0.look), a));
      const pushed = add(orb, sub(p0.look, orb), (prm.frac ?? 0.1) * u);
      return { ...p0, pos: [pushed[0], pushed[1] + h, pushed[2]], roll: p0.roll + (prm.roll ?? -1.5) * Math.sin(Math.PI * u) };
    }
    case "SWOOP": {
      const a = (((prm.deg ?? 14) * Math.PI) / 180) * u;
      const f = prm.frac ?? 0.18;
      const h = (prm.up ?? -0.14 * dist) * u;
      const orbited = add(p0.look, rotY(sub(p0.pos, p0.look), a));
      const pushed = add(orbited, sub(p0.look, orbited), f * u);
      return { ...p0, pos: [pushed[0], pushed[1] + h, pushed[2]], roll: p0.roll + (prm.roll ?? -3) * Math.sin(Math.PI * u) };
    }
    case "ORBIT_L":
    case "ORBIT_R": {
      const a = (((prm.deg ?? 12) * Math.PI) / 180) * (m === "ORBIT_L" ? 1 : -1) * u;
      return { ...p0, pos: add(p0.look, rotY(sub(p0.pos, p0.look), a)), roll: p0.roll + (m === "ORBIT_L" ? -1 : 1) * 2.5 * Math.sin(Math.PI * u) };
    }
    case "CRANE_UP":
    case "CRANE_DOWN": {
      const h = (prm.up ?? 0.2 * dist) * (m === "CRANE_UP" ? 1 : -1) * u;
      return { ...p0, pos: add(p0.pos, [0, h, 0]), look: add(p0.look, [0, h * (prm.tilt ?? 0.55), 0]) };
    }
    case "DOLLY_L":
    case "DOLLY_R": {
      const s = (prm.side ?? 0.12 * dist) * (m === "DOLLY_R" ? 1 : -1) * u;
      return { ...p0, pos: add(p0.pos, right, s), look: add(p0.look, right, s * 0.15) };
    }
    case "TILT_UP":
    case "TILT_DOWN": {
      const a = (((prm.deg ?? 14) * Math.PI) / 180) * (m === "TILT_UP" ? 1 : -1) * u;
      const h = Math.hypot(d[0], d[2]);
      const el = Math.atan2(d[1], h) + a;
      return { ...p0, look: [p0.pos[0] + (d[0] / h) * Math.cos(el) * dist, p0.pos[1] + Math.sin(el) * dist, p0.pos[2] + (d[2] / h) * Math.cos(el) * dist] };
    }
    case "WHIP": {
      const a = (((prm.pan ?? 28) * Math.PI) / 180) * u;
      return { ...p0, look: add(p0.pos, rotY(d, -a)), roll: p0.roll + (prm.roll ?? 3) * Math.sin(Math.PI * u) };
    }
    default:
      return p0;
  }
};

const drift = (p: Pose, dt: number): Pose => {
  if (dt <= 0) return p;
  const d = sub(p.look, p.pos);
  const dist = len(d);
  const k = Math.min(0.3, DRIFT * dt);
  const pushed = add(p.pos, d, (k * Math.min(dist, 30)) / Math.max(dist, 1e-3));
  return { ...p, pos: add(p.look, rotY(sub(pushed, p.look), ((ARC * Math.PI) / 180) * Math.min(dt, 4))) };
};

export const poseAt = (base: Cam, beats: Beat[], t0: number, t: number, prms: (BeatPrm | undefined)[] = []): Pose & { shake: number } => {
  let p: Pose = { pos: base.pos, look: base.look, fov: base.fov, roll: base.roll ?? 0 };
  let cur = t0;
  let shake = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const prm = prms[i] ?? {};
    if (b.move === "SHAKE") {
      const s = t - b.t;
      if (s >= 0 && s < 0.4) shake = Math.max(shake, (1 - s / 0.4) * Math.sin(s * 70));
      continue;
    }
    if (t < b.t) {
      const out = drift(p, t - cur);
      return { ...out, pos: [out.pos[0], Math.max(0.08, out.pos[1]), out.pos[2]], shake };
    }
    p = drift(p, b.t - cur);
    const defaultDur =
      b.move === "PUNCH" || b.move === "ZOOM_PUNCH" || b.move === "CRASH_ZOOM"
        ? 0.2
        : b.move === "WHIP"
          ? 0.28
          : b.move === "DOLLY_ZOOM" || b.move === "DRIFT_ORBIT"
            ? 0.9
            : b.move === "SWOOP"
              ? 0.78
              : b.move === "SLOWPUSH"
                ? 1.4
                : 0.63;
    const rawDur = prm.dur ?? (b.dur > 0 ? b.dur : defaultDur);
    let nextT = Infinity;
    for (let j = i + 1; j < beats.length; j++) {
      if (beats[j].move !== "SHAKE") { nextT = beats[j].t; break; }
    }
    const dur = Math.max(1e-4, Math.min(rawDur, nextT - b.t));
    const u = clamp((t - b.t) / dur);
    const e = b.move === "PUNCH" || b.move === "ZOOM_PUNCH" || b.move === "CRASH_ZOOM" ? easeOut(u) : ease(u);
    if (u < 1) {
      const out = moveAt(b.move, p, e, prm);
      return { ...out, pos: [out.pos[0], Math.max(0.08, out.pos[1]), out.pos[2]], shake };
    }
    p = moveAt(b.move, p, 1, prm);
    cur = b.t + dur;
  }
  const out = drift(p, t - cur);
  return { ...out, pos: [out.pos[0], Math.max(0.08, out.pos[1]), out.pos[2]], shake };
};

export const withShake = (p: Pose, shake: number): Cam => {
  if (!shake) return p;
  const a = 0.004 * len(sub(p.look, p.pos)) * shake;
  return { ...p, look: add(p.look, [a, a * 0.6, 0]), pos: add(p.pos, [a * 0.3, a * 0.2, 0]) };
};

/** Organic deterministic handheld breathing sway (multi-harmonic trig, zero randomness). */
export const handheldBreath = (cam: Cam, t: number, strength = 1): Cam => {
  const dist = len(sub(cam.look, cam.pos)) || 1;
  const s = 0.0045 * Math.min(dist, 8) * strength;
  const dx = (Math.sin(t * 1.15) * 0.65 + Math.sin(t * 2.37 + 1.1) * 0.35) * s;
  const dy = (Math.cos(t * 0.85 + 0.4) * 0.7 + Math.sin(t * 1.93) * 0.3) * s;
  const dRoll = (Math.sin(t * 0.67 + 0.8) * 0.45 + Math.cos(t * 1.42) * 0.2) * strength;
  return {
    ...cam,
    pos: [cam.pos[0] + dx * 0.55, Math.max(0.08, cam.pos[1] + dy * 0.55), cam.pos[2]],
    look: [cam.look[0] + dx, cam.look[1] + dy, cam.look[2]],
    roll: (cam.roll ?? 0) + dRoll,
  };
};

/** Pure Hitchcock dolly-zoom camera: preserves exact subject height `tan(fov/2) * dist = const`. */
export const dollyZoomCam = (from: V3, subject: V3, baseFov: number, targetFov: number, u: number, face = 0.4): Cam => {
  const e = ease(clamp(u));
  const curFov = baseFov + (targetFov - baseFov) * e;
  const v = sub(from, subject);
  const d0 = len(v) || 1;
  const k = Math.tan(((baseFov * 0.5) * Math.PI) / 180) / Math.max(1e-4, Math.tan(((curFov * 0.5) * Math.PI) / 180));
  const d1 = Math.max(0.45, d0 * k);
  const pos: V3 = [
    subject[0] + (v[0] / d0) * d1,
    Math.max(0.08, subject[1] + (v[1] / d0) * d1),
    subject[2] + (v[2] / d0) * d1,
  ];
  return aim(pos, subject, curFov, face);
};

/** Smooth hero orbital arc + push-in camera around `subject`. */
export const orbitPushCam = (
  subject: V3,
  radius: number,
  height: number,
  startDeg: number,
  endDeg: number,
  pushFrac: number,
  u: number,
  fov = 46,
  face = 0.38,
): Cam => {
  const e = ease(clamp(u));
  const ang = ((startDeg + (endDeg - startDeg) * e) * Math.PI) / 180;
  const r = Math.max(0.6, radius * (1 - pushFrac * e));
  const pos: V3 = [subject[0] + Math.sin(ang) * r, Math.max(0.12, subject[1] + height), subject[2] + Math.cos(ang) * r];
  return aim(pos, subject, fov, face);
};

/** Aim so `subject` sits at fraction `face` from the top of the frame. */
export const aim = (from: V3, subject: V3, fov: number, face = 0.4): Cam => {
  const d = Math.hypot(subject[0] - from[0], subject[1] - from[1], subject[2] - from[2]);
  const drop = Math.tan(((0.5 - face) * fov * Math.PI) / 180) * d;
  return { pos: from, look: [subject[0], subject[1] - drop, subject[2]], fov, roll: 0 };
};

/** SplitScreen2D bottom-pane camera helper: keeps the 3D host's head + torso centered (offsetY = 0.22). */
export const aimSplit = (from: V3, subject: V3, fov = 48, face = 0.22): Cam => aim(from, subject, fov, face);

export const near = (c: Cam, d: number): Cam => {
  const v = sub(c.look, c.pos);
  const L = len(v);
  return { ...c, look: add(c.pos, v, d / L) };
};

export const panned = (c: Cam, deg: number): Cam => ({ ...c, look: add(c.pos, rotY(sub(c.look, c.pos), (deg * Math.PI) / 180)) });

/** Snap a shadow box center to whole texels so static shadows never crawl. */
export const snapShadowCenter = (c: V3, dir: V3, extent: number, mapSize: number): V3 => {
  const l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const f: V3 = [-dir[0] / l, -dir[1] / l, -dir[2] / l];
  let r: V3 = [-f[2], 0, f[0]];
  const rl = Math.hypot(r[0], r[2]);
  if (rl < 1e-4) return c;
  r = [r[0] / rl, 0, r[2] / rl];
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const texel = (2 * extent) / mapSize;
  const dr = c[0] * r[0] + c[1] * r[1] + c[2] * r[2];
  const du = c[0] * u[0] + c[1] * u[1] + c[2] * u[2];
  const er = Math.round(dr / texel) * texel - dr;
  const eu = Math.round(du / texel) * texel - du;
  return [c[0] + r[0] * er + u[0] * eu, c[1] + r[1] * er + u[1] * eu, c[2] + r[2] * er + u[2] * eu];
};

export const castLightRig = (
  at: V3,
  cam: V3,
  o: { rimBack?: number; rimUp?: number; rimSide?: number; fillDist?: number; fillUp?: number; fillSide?: number } = {},
  keySide = -1,
) => {
  const l = Math.hypot(cam[0] - at[0], cam[2] - at[2]) || 1;
  const fx = (cam[0] - at[0]) / l;
  const fz = (cam[2] - at[2]) / l;
  const sx = -fz;
  const sz = fx;
  const rb = o.rimBack ?? 0.85;
  const ru = o.rimUp ?? 0.55;
  const rs = o.rimSide ?? 0.35 * -keySide;
  const fd = o.fillDist ?? 1.05;
  const fu = o.fillUp ?? 0.5;
  const fs = o.fillSide ?? 0.9 * keySide;
  return {
    rim: [at[0] - fx * rb + sx * rs, at[1] + ru, at[2] - fz * rb + sz * rs] as V3,
    fill: [at[0] + fx * fd + sx * fs, at[1] + fu, at[2] + fz * fd + sz * fs] as V3,
  };
};
