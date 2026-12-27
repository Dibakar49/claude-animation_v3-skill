// Character3D: unified 3D cartoon character with Inked hull outlines, HandProp, SteamPuffs, face decals, and stick/sleeved rigs.
import { useThree } from "@react-three/fiber";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Eyes, Hat, Mouth, V3 } from "../../core/types.ts";
import { SteamPuffs } from "../../fx/particles3d.tsx";
import { boxG } from "./worldKit.tsx";
import {
  ANKLE_Y, ARM_R, CLOTH, CONTACT, DEFAULT_FACE_STYLE, ELDER_BUILD, EYE_X, EYE_Y,
  FACE_SPAN, FOOT_X, HAIR, HAND_R, HAT_COLORS, HEAD_BOT, HEAD_HW, HEAD_ROLL, HIP_X,
  INK, INK_K, INK_PARTS, KID_BUILD, LEG_R, LIGHT, NECK_R, SKIN, STICK_ARM_R,
  STICK_FOOT, STICK_HAND_R, STICK_LEG_R, THUMB, TORSO_DEPTH, TORSO_R, STICK_HYBRID, WALK,
  armChain, buildOf, bunGeo, charLook, charMat, clothTexture, cuffGeo, earGeo, faceMat,
  faceTexture, glassesGeo, hairGeo, hairHemGeo, hairTexture, handGeo, hatParts, hatTexture,
  hattedHairGeo, headGeo, hullGeo, hullMat, hullUniforms, inkMat, layoutOf, outfitColors,
  setCharInk, shade, shoeGeo, skinMat, sphere, sunglassesGeo, taperTube, toCharacter,
  torsoGeo, torsoRadiusAt,
  type ArmPose, type Build, type FaceStyle, type FaceUniforms, type HairKind, type Layout,
  type Outfit, type OutfitColors,
} from "./charParts.ts";

export { charLook, setCharInk };
export type { Build, FaceStyle, HairKind, Outfit, OutfitColors, V3 };

export type HandPropKind = "mug" | "key" | "book" | "phone";
export const HAND_PROPS: HandPropKind[] = ["mug", "key", "book", "phone"];

const roundedProp = (w: number, h: number, d: number, r: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: d * 0.2, bevelSize: Math.min(r * 0.5, d * 0.3), bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -d / 2);
  return g;
};

let handPropGeos: Record<string, THREE.BufferGeometry> | null = null;
const getHandPropGeos = () => {
  if (handPropGeos) return handPropGeos;
  const cyl = (r0: number, r1: number, len: number, y: number, seg = 24) => {
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
    g.translate(0, y + len / 2, 0);
    return g;
  };
  const bow = new THREE.TorusGeometry(0.019, 0.0075, 12, 30); bow.translate(0, -0.022, 0);
  const shaft = cyl(0.0058, 0.0058, 0.072, -0.005, 14);
  const bit1 = new THREE.BoxGeometry(0.007, 0.018, 0.022); bit1.translate(0, 0.055, 0.013);
  const bit2 = new THREE.BoxGeometry(0.007, 0.01, 0.014); bit2.translate(0, 0.036, 0.01);
  const mug = cyl(0.034, 0.037, 0.075, -0.034, 28);
  const stripe = cyl(0.0372, 0.0378, 0.012, 0.016, 28);
  const drink = new THREE.CylinderGeometry(0.033, 0.033, 0.003, 28); drink.translate(0, 0.036, 0);
  const handle = new THREE.TorusGeometry(0.019, 0.0062, 10, 22, Math.PI * 1.25); handle.rotateZ(-Math.PI * 0.62); handle.translate(0.039, 0.003, 0);
  const cover = roundedProp(0.1, 0.135, 0.022, 0.006);
  const pages = new THREE.BoxGeometry(0.093, 0.127, 0.019); pages.translate(0.004, 0, 0);
  const band = new THREE.BoxGeometry(0.008, 0.137, 0.024); band.translate(-0.046, 0, 0);
  const phone = roundedProp(0.044, 0.088, 0.008, 0.008);
  const screen = roundedProp(0.038, 0.078, 0.001, 0.006); screen.translate(0, 0, 0.0052);
  const cam = new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 12); cam.rotateX(Math.PI / 2); cam.translate(0.01, 0.034, -0.0055);
  handPropGeos = { bow, shaft, bit1, bit2, mug, stripe, drink, handle, cover, pages, band, phone, screen, cam };
  return handPropGeos;
};

export const Inked: React.FC<{
  geo: THREE.BufferGeometry; mat: THREE.Material; ink?: number; under?: number;
  cast?: boolean; receive?: boolean; position?: V3 | THREE.Vector3; rotation?: V3;
  quaternion?: THREE.Quaternion; scale?: number | V3; renderOrder?: number;
}> = ({ geo, mat, ink = 0.007, under = 0.5, cast = true, receive = true, position, rotation, quaternion, scale, renderOrder }) => (
  <group position={position} rotation={rotation} quaternion={quaternion} scale={scale}>
    <mesh geometry={geo} material={mat} castShadow={cast} receiveShadow={receive} renderOrder={renderOrder} />
    {ink > 0 ? <mesh geometry={hullGeo(geo)} material={hullMat(ink, under)} /> : null}
  </group>
);

export const HandProp: React.FC<{ kind: HandPropKind }> = ({ kind }) => {
  const g = getHandPropGeos();
  switch (kind) {
    case "key": {
      const metal = charMat(CLOTH.brass, { spec: 0.9, gloss: 0.5 });
      return <group position={[0, 0.012, 0.018]}><Inked geo={g.bow} mat={metal} ink={0.0042} /><Inked geo={g.shaft} mat={metal} ink={0.004} /><Inked geo={g.bit1} mat={metal} ink={0.0036} /><Inked geo={g.bit2} mat={metal} ink={0.0036} /></group>;
    }
    case "mug":
      return <group position={[0, 0.01, 0.034]}><Inked geo={g.mug} mat={charMat(CLOTH.cream, { spec: 0.6, gloss: 0.3 })} ink={0.0055} /><Inked geo={g.stripe} mat={charMat(CLOTH.teal, { spec: 0.5 })} ink={0} /><Inked geo={g.drink} mat={charMat("#6a3e28", { spec: 0.5, gloss: 0.4 })} ink={0} /><Inked geo={g.handle} mat={charMat(CLOTH.cream, { spec: 0.4 })} ink={0.0045} /></group>;
    case "book":
      return <group position={[0, 0.03, 0.03]} rotation={[0.25, 0, 0]}><Inked geo={g.cover} mat={charMat(CLOTH.brick, { spec: 0.25 })} ink={0.005} /><Inked geo={g.pages} mat={charMat(CLOTH.cream, { spec: 0.05 })} ink={0} /><Inked geo={g.band} mat={charMat(CLOTH.mustard, { spec: 0.3 })} ink={0.0035} /></group>;
    case "phone":
      return <group position={[0, 0.03, 0.03]} rotation={[0.35, 0, 0]}><Inked geo={g.phone} mat={charMat(CLOTH.graphite, { spec: 0.6, gloss: 0.4 })} ink={0.004} /><Inked geo={g.screen} mat={charMat("#1f3b5c", { spec: 0.8, gloss: 0.6, emissive: "#163049" })} ink={0} /><Inked geo={g.cam} mat={charMat("#101218", { spec: 1 })} ink={0} /></group>;
    default:
      return null;
  }
};

export type Look = {
  skin?: string; outfit?: Outfit; colors?: Partial<OutfitColors>; hair?: HairKind; hairColor?: string;
  hat?: Hat; hatColor?: string; hatBand?: string; glasses?: "sunglasses" | boolean | string;
  seatbelt?: boolean | string; mustache?: boolean | string; beard?: boolean | string;
  ears?: boolean; face?: Partial<FaceStyle>; seed?: number;
};
export type FaceState = {
  eyes?: Eyes; mouth?: Mouth; brows?: "none" | "neutral" | "angry" | "worried" | "raised";
  look?: number; blink?: boolean; flush?: number; angry?: number; sweat?: boolean;
};
export type Pose = ArmPose & { walk?: number; headTilt?: number; headNod?: number; headYaw?: number };
export type CharacterSpec = { height: number; build?: Partial<Build>; look: Look; face?: FaceState };
export type CharacterProps = {
  position: V3; yaw?: number; height?: number; faceCamera?: V3; faceCameraAmount?: number;
  threeQuarter?: number; build?: Partial<Build>; look?: Look; face?: FaceState; pose?: Pose;
  t?: number; hold?: HandPropKind | null; holdSide?: "L" | "R"; castShadow?: boolean;
};

export const CAST = {
  adult: {
    height: 1.74,
    build: { ...STICK_HYBRID, torso: "block", torsoWidth: 1.02 },
    look: { skin: SKIN.medium, outfit: "jacket", colors: { top: CLOTH.teal, inner: CLOTH.cream, bottom: CLOTH.charcoal, shoes: CLOTH.oxblood, accent: CLOTH.horn }, hair: "swoop", hairColor: HAIR.espresso, face: { nose: "hook", blush: 0.22, brow: 1.1 }, seed: 3 },
  },
  kid: {
    height: 1.16,
    build: KID_BUILD,
    look: { skin: SKIN.brown, outfit: "overalls", colors: { top: CLOTH.denim, inner: CLOTH.mustard, bottom: CLOTH.denim, shoes: CLOTH.brick, accent: CLOTH.brass }, hair: "curly", hairColor: HAIR.black, hat: "cap", face: { nose: "button", blush: 0.5, lash: true, eyeColor: "#2a1d1a" }, seed: 6 },
  },
  elder: {
    height: 1.62,
    build: ELDER_BUILD,
    look: { skin: SKIN.fair, outfit: "apron", colors: { top: CLOTH.mustard, inner: CLOTH.rose, bottom: CLOTH.cocoa, shoes: CLOTH.chestnut, accent: CLOTH.cream }, hair: "bun", hairColor: HAIR.silver, glasses: true, face: { nose: "button", blush: 0.3, lines: true, brow: 1.25, eyeColor: "#4a5a6a" }, seed: 9 },
  },
} satisfies Record<string, CharacterSpec>;

const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const strHash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
const capLum = (c: string, maxL: number) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return c;
  const v = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const l = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  if (l <= maxL) return c;
  return "#" + v.map((x) => Math.round(Math.min(1, (x * maxL) / l) * 255).toString(16).padStart(2, "0")).join("");
};

export const blinkAt = (t: number, seed: number) => {
  if (t < 0.6) return false;
  const P = 3.9, x = t + seed * 1.37, k = Math.floor(x / P), ph = x - k * P;
  const dbl = (k * 7919 + seed * 31) % 100 < 18;
  const on = (u: number) => u >= 0 && u < 0.1;
  return on(ph - 1.2) || (dbl && on(ph - 1.42));
};

export const bodyYawOf = (position: V3, yaw: number, faceCamera?: V3, amount = 0.5) => {
  if (!faceCamera) return yaw;
  return yaw + wrap(Math.atan2(faceCamera[0] - position[0], faceCamera[2] - position[2]) - yaw) * amount;
};

export const headOf = (position: V3, height = 1.7, build?: Partial<Build>, pose: ArmPose = {}): V3 => {
  const l = layoutOf(build);
  const p = toCharacter(new THREE.Vector3(0, l.headY, 0), l, pose);
  return [position[0], position[1] + p.y * height, position[2] + p.z * height];
};

const clearTorso = (p: THREE.Vector3, l: Layout, margin: number) => {
  const rx = torsoRadiusAt(p.y, l);
  if (rx > 0) {
    const rz = rx * TORSO_DEPTH * l.b.torsoDepth;
    const e = Math.hypot(p.x / (rx * 1.08 + margin), p.z / (rz * 1.08 + margin));
    if (e < 1 && e > 1e-4) { p.x /= e; p.z /= e; }
  }
  return p;
};
const curvePts = (ctrl: THREE.Vector3[], n: number) => new THREE.CatmullRomCurve3(ctrl, false, "centripetal").getPoints(n);

const neckCache = new Map<string, THREE.BufferGeometry>();
const Neck: React.FC<{ l: Layout; mat: THREE.Material; ink: number; cast: boolean }> = ({ l, mat, ink, cast }) => {
  const r = NECK_R * Math.sqrt(l.b.headScale) * (0.85 + 0.15 * l.b.torsoWidth);
  const key = [r.toFixed(4), l.neckY0.toFixed(4), l.neckY1.toFixed(4)].join("|");
  let g = neckCache.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(r * 0.94, r, l.neckY1 - l.neckY0, 24, 1, true);
    g.translate(0, (l.neckY0 + l.neckY1) / 2, -r * 0.15);
    if (neckCache.size > 64) neckCache.clear();
    neckCache.set(key, g);
  }
  return <Inked geo={g} mat={mat} ink={ink} under={0.2} cast={cast} />;
};

let shadowTex: THREE.CanvasTexture | null = null;
let shadowMat: THREE.MeshBasicMaterial | null = null;
let shadowGeo: THREE.PlaneGeometry | null = null;
const CharContactShadow: React.FC<{ w: number }> = ({ w }) => {
  if (!shadowTex) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const ctx = cv.getContext("2d")!;
    const [r, g0, b] = CONTACT.rgb;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${r},${g0},${b},1)`); g.addColorStop(0.5, `rgba(${r},${g0},${b},0.7)`); g.addColorStop(1, `rgba(${r},${g0},${b},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(cv); shadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  shadowMat ??= new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: CONTACT.opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  shadowGeo ??= new THREE.PlaneGeometry(1, 1);
  return <mesh geometry={shadowGeo} material={shadowMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.012]} scale={[w, w * 0.72, 1]} renderOrder={1} />;
};

export const Character3D: React.FC<CharacterProps> = (props) => {
  const { position } = props;
  const height = props.height ?? 1.7;
  const look = props.look ?? {};
  const face = props.face ?? {};
  const pose = props.pose ?? {};
  const b = buildOf(props.build);
  const l = layoutOf(b);
  const stick = b.limbStyle === "stick";
  const size = useThree((s) => s.size);
  hullUniforms.uViewH.value = size.height || 1920;

  const hat: Hat = look.hat ?? "none";
  const hair: HairKind = look.hair ?? "crop";
  const skin = look.skin ?? SKIN.light;
  const hairColor = look.hairColor ?? HAIR.espresso;
  const colors: OutfitColors = { top: CLOTH.teal, inner: CLOTH.cream, bottom: CLOTH.denim, shoes: CLOTH.chestnut, accent: CLOTH.horn, ...(look.colors ?? {}) };
  const outfit: Outfit = look.outfit ?? "shirt";
  const oc = outfitColors(outfit, colors);
  const seed = look.seed ?? Math.floor(strHash(colors.top + hat + hairColor + skin + height.toFixed(2)) * 16);
  const style: FaceStyle = { ...DEFAULT_FACE_STYLE, ...(look.face ?? {}) };
  const cast = props.castShadow ?? true;
  const hs = b.headScale;
  const W = INK_K * HEAD_HW * 2;
  const ink = (part: keyof typeof INK_PARTS, k = 1) => INK_PARTS[part][0] * W * k;
  const under = (part: keyof typeof INK_PARTS) => INK_PARTS[part][1];

  const yaw0 = props.yaw ?? 0;
  const yaw = bodyYawOf(position, yaw0, props.faceCamera, props.faceCameraAmount);
  let headYaw = (pose.headYaw ?? 0) * D2R;
  if (props.faceCamera) {
    const rest = wrap(Math.atan2(props.faceCamera[0] - position[0], props.faceCamera[2] - position[2]) - yaw);
    const tq = (props.threeQuarter ?? 22) * D2R;
    headYaw += Math.max(-50 * D2R, Math.min(50 * D2R, rest - (rest >= 0 ? 1 : -1) * tq));
  }
  const t = props.t;
  const breath = t === undefined ? 0 : Math.sin(t * 1.7 + seed);
  const blink = face.blink ?? (t !== undefined && blinkAt(t, seed));
  const walking = pose.walk !== undefined;
  const ph = pose.walk ?? 0;
  const walkBob = walking ? Math.abs(Math.cos(ph)) * 0.011 - 0.0055 : 0;
  const rollSeed = strHash(String(seed) + "roll") * 2 - 1;
  const headTilt = (pose.headTilt ?? 0) + Math.sign(rollSeed || 1) * (HEAD_ROLL[0] + (HEAD_ROLL[1] - HEAD_ROLL[0]) * Math.abs(rollSeed));
  const headNod = (pose.headNod ?? 0) - b.stoop * 0.75;

  const headMat = useMemo(() => faceMat(skin, 1 / (2 * FACE_SPAN * HEAD_HW), FACE_SPAN), [skin]);
  useEffect(() => () => headMat.dispose(), [headMat]);
  const facial = (v: boolean | string | undefined) => (v ? (typeof v === "string" ? v : hairColor) : false);
  const ftex = faceTexture({
    eyes: face.eyes, mouth: face.mouth, brows: face.brows, look: face.look, blink, sweat: face.sweat, style, skin,
    browColor: style.browColor ?? (hair === "none" ? shade(skin, 0.45) : shade(hairColor, 0.72)),
    mustache: facial(look.mustache), beard: facial(look.beard),
  });
  const u = headMat.userData.u as FaceUniforms;
  u.uFaceMap.value = ftex; u.uFlush.value = face.flush ?? 0; u.uAngry.value = face.angry ?? 0;

  const skinM = skinMat(skin);
  const stickLimbMat = charMat(INK, { spec: 0.08, rim: 0.25 });
  const torsoMat = charMat("#ffffff", { spec: LIGHT.clothSpec, map: clothTexture(outfit, colors, seed + 1) });
  const sleeveMat = charMat(oc.sleeve, { spec: LIGHT.clothSpec * 0.8 });
  const cuffMat = charMat(oc.cuff, { spec: LIGHT.clothSpec * 0.6 });
  const legMat = charMat(oc.leg, { spec: LIGHT.clothSpec * 0.7 });
  const hemMat = charMat(oc.hem, { spec: LIGHT.clothSpec * 0.5 });
  const shoeMat = charMat(colors.shoes, { spec: 0.55, gloss: 0.3 });
  const soleMat = charMat(shade(colors.shoes, 0.5), { spec: 0.1 });
  const hairMat = charMat(hairColor, { spec: 0.12, rim: 0.4, map: hairTexture() });

  const limbKey = [JSON.stringify(b), pose.armL, pose.armR, pose.armLFwd ?? 0, pose.armRFwd ?? 0, walking ? ph.toFixed(3) : "-"].join("|");
  const limbs = useMemo(() => {
    const arm = (side: "L" | "R") => {
      const s = side === "L" ? -1 : 1;
      const { S, E, H } = armChain(pose, side, l);
      if (walking) { const sw = -s * Math.sin(ph) * WALK.arm; E.z += sw * 0.45; H.z += sw; }
      const fore = H.clone().sub(E).normalize();
      const wrist = H.clone().addScaledVector(fore, -(stick ? STICK_HAND_R : HAND_R) * b.hand * 0.85);
      const raw = curvePts([new THREE.Vector3(S.x * 0.5, S.y - 0.025, S.z), S, E, wrist], 28);
      const rArm = stick ? [STICK_ARM_R, STICK_ARM_R * 0.9] : ARM_R;
      const cleared = raw.map((p, i) => (i < 6 || i > raw.length - 3 ? p : clearTorso(p.clone(), l, rArm[0] * b.limb)));
      const pts = curvePts(cleared.filter((_, i) => i % 4 === 0 || i === cleared.length - 1), 28);
      return { geo: taperTube(pts, rArm[0] * b.limb, rArm[1] * b.limb, 34, 14), hand: H, wrist, fore, side: s };
    };
    const leg = (side: 1 | -1) => {
      const sw = walking ? side * Math.sin(ph) * WALK.stride : 0;
      const lift = walking ? Math.max(0, side * Math.cos(ph)) * WALK.lift : 0;
      const hx = side * TORSO_R * b.torsoWidth * HIP_X, fx = side * TORSO_R * b.torsoWidth * FOOT_X;
      const ankle = new THREE.Vector3(fx, (stick ? STICK_FOOT.h : ANKLE_Y) + lift, sw);
      const knee = new THREE.Vector3((hx + fx) / 2, (l.hipY + ankle.y) / 2 + lift * 0.3, sw * 0.45 + 0.008 + lift * 0.6);
      const pts = curvePts([new THREE.Vector3(hx, l.hipY, 0), knee, ankle], 30);
      const r = (stick ? [STICK_LEG_R, STICK_LEG_R * 0.9] : LEG_R).map((x) => x * b.limb) as [number, number];
      return { geo: taperTube(pts, r[0], r[1], 34, 16), ankle, lift, r1: r[1], dir: ankle.clone().sub(knee).normalize() };
    };
    return { aL: arm("L"), aR: arm("R"), lL: leg(-1), lR: leg(1) };
  }, [limbKey]);
  useEffect(() => () => { limbs.aL.geo.dispose(); limbs.aR.geo.dispose(); limbs.lL.geo.dispose(); limbs.lR.geo.dispose(); }, [limbs]);

  const holdArm = (props.holdSide ?? "R") === "L" ? limbs.aL : limbs.aR;
  const quatAlong = (d: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const head = headGeo(seed), parts = hatParts(hat, seed);
  const hatColor = capLum(look.hatColor ?? HAT_COLORS[hat] ?? CLOTH.charcoal, 0.82);
  const hatBand = look.hatBand ?? (hat === "beanie" ? CLOTH.cream : hat === "sunhat" ? CLOTH.rose : shade(hatColor, 0.6));
  const hairG = hair === "none" ? null : hat !== "none" ? hattedHairGeo(hat, hair, seed) : hairGeo(hair, seed);
  const hairHem = hairG && hat !== "none" ? hairHemGeo(hairG) : null;
  const bun = hair === "bun" && hat === "none" ? bunGeo(seed) : null;
  const ears = (look.ears ?? true) && !(hair === "bob" && hat === "none");
  const isSunglasses = look.glasses === "sunglasses";
  const glasses = look.glasses ? (isSunglasses ? sunglassesGeo(seed, EYE_X, EYE_Y) : glassesGeo(seed, EYE_X, EYE_Y)) : null;
  const glassesMat = charMat(isSunglasses ? "#171820" : typeof look.glasses === "string" ? look.glasses : "#4a3426", { spec: 0.85, gloss: 0.55 });
  const lean = (pose.lean ?? 0) * D2R, bob = (pose.bob ?? 0) / 430 + walkBob, shoes = shoeGeo();
  const handScale = (stick ? STICK_HAND_R : HAND_R) * b.hand;

  return (
    <group position={position} rotation={[0, yaw, 0]} scale={height}>
      <CharContactShadow w={TORSO_R * 2 * b.torsoWidth * CONTACT.size} />
      <group rotation={[lean, 0, 0]}>
        {[limbs.lL, limbs.lR].map((g, i) => (
          <group key={i}>
            {stick ? (
              <>
                <mesh geometry={g.geo} material={stickLimbMat} castShadow={cast} />
                <mesh geometry={sphere()} material={stickLimbMat} position={[g.ankle.x, STICK_FOOT.h * 0.55 + g.lift, g.ankle.z + STICK_FOOT.l * 0.25]} rotation={[-g.lift * 3, 0, 0]} scale={[STICK_FOOT.w, STICK_FOOT.h, STICK_FOOT.l]} castShadow={cast} />
              </>
            ) : (
              <>
                <Inked geo={g.geo} mat={legMat} ink={ink("limb")} under={under("limb")} cast={cast} />
                <Inked geo={cuffGeo()} mat={hemMat} ink={ink("limb", 0.6)} under={0.2} cast={cast} position={g.ankle.clone().addScaledVector(g.dir, -g.r1 * 0.6)} quaternion={quatAlong(g.dir)} scale={[g.r1 * 1.12, g.r1 * 0.9, g.r1 * 1.12]} />
                <group position={[g.ankle.x, g.lift, g.ankle.z]} rotation={[-g.lift * 3, 0, 0]}>
                  <Inked geo={shoes.upper} mat={shoeMat} ink={ink("shoe")} under={under("shoe")} cast={cast} />
                  <Inked geo={shoes.sole} mat={soleMat} ink={ink("shoe", 0.7)} under={0.1} cast={cast} />
                </group>
              </>
            )}
          </group>
        ))}
        <group position={[0, bob, 0]}>
          <group position={[0, l.hipY, 0]} rotation={[b.stoop * D2R, 0, 0]}>
            <group position={[0, -l.hipY, 0]}>
              <group position={[0, l.torsoY0, 0]} scale={[1 + breath * 0.004, 1 + breath * 0.007, 1 + breath * 0.006]}>
                <Inked geo={torsoGeo(b.torso, b.torsoWidth, b.torsoDepth, b.torsoHeight)} mat={torsoMat} ink={ink("torso")} under={under("torso")} cast={cast} />
                {look.seatbelt ? <mesh geometry={boxG(0.038, l.torsoH * 1.12, TORSO_R * 2 * b.torsoDepth * 0.78)} material={charMat(typeof look.seatbelt === "string" ? look.seatbelt : "#23252f", { spec: 0.2 })} position={[0, l.torsoH * 0.52, 0.006]} rotation={[0, 0, -0.52]} castShadow={cast} /> : null}
              </group>
              <Neck l={l} mat={skinM} ink={ink("ear")} cast={cast} />
              {[limbs.aL, limbs.aR].map((a, i) => (
                <group key={i}>
                  {stick ? (
                    <>
                      <mesh geometry={a.geo} material={stickLimbMat} castShadow={cast} />
                      <mesh geometry={handGeo()} material={stickLimbMat} position={a.hand} quaternion={quatAlong(a.fore)} scale={[handScale * 0.9, handScale * 1.1, handScale * 0.8]} castShadow={cast} />
                    </>
                  ) : (
                    <>
                      <Inked geo={a.geo} mat={sleeveMat} ink={ink("limb")} under={under("limb")} cast={cast} />
                      <Inked geo={cuffGeo()} mat={cuffMat} ink={ink("limb", 0.6)} under={0.2} cast={cast} position={a.wrist} quaternion={quatAlong(a.fore)} scale={[ARM_R[1] * b.limb * 1.18, ARM_R[1] * b.limb * 0.75, ARM_R[1] * b.limb * 1.18]} />
                      <group position={a.hand} quaternion={quatAlong(a.fore)}>
                        <Inked geo={handGeo()} mat={skinM} ink={ink("hand")} under={under("hand")} cast={cast} scale={handScale} />
                        <Inked geo={sphere()} mat={skinM} ink={ink("hand", 0.7)} under={0.2} cast={cast} position={[-a.side * handScale * 0.62, -handScale * 0.15, handScale * 0.62]} scale={handScale * THUMB} />
                      </group>
                    </>
                  )}
                </group>
              ))}
              {props.hold ? <group position={holdArm.hand} quaternion={quatAlong(holdArm.fore)}><HandProp kind={props.hold} /></group> : null}
              <group position={[0, l.chinY + breath * 0.0012, 0]} rotation={[0, headYaw, 0]}>
                <group rotation={[headNod * D2R, 0, -headTilt * D2R]}>
                  <group position={[0, HEAD_BOT * HEAD_HW * hs, 0]} scale={hs}>
                    <Inked geo={head} mat={headMat} ink={ink("head") / hs} under={under("head")} cast={cast} />
                    {ears ? ([1, -1] as const).map((s) => <Inked key={s} geo={earGeo(s, seed)} mat={skinM} ink={ink("ear") / hs} under={under("ear")} cast={cast} />) : null}
                    {hairG ? <Inked geo={hairG} mat={hairMat} ink={ink("hair") / hs} under={under("hair")} cast={cast} /> : null}
                    {hairHem ? <mesh geometry={hairHem} material={inkMat()} /> : null}
                    {bun ? <Inked geo={bun} mat={hairMat} ink={ink("hair") / hs} under={under("hair")} cast={cast} /> : null}
                    {glasses ? <mesh geometry={glasses} material={glassesMat} castShadow={cast} userData={{ outline: false }} /> : null}
                    {parts.map((p, i) => (
                      <Inked key={i} geo={p.geo} mat={charMat(p.color === "hat" ? hatColor : p.color === "band" ? hatBand : p.color, { spec: p.spec ?? 0, gloss: (p.spec ?? 0) * 0.2, rim: p.rim, map: p.tex ? hatTexture(p.tex) : null })} ink={p.hull ? (ink("hat") * (p.inkK ?? 1)) / hs : 0} under={under("hat")} cast={cast && (p.cast ?? false)} />
                    ))}
                    {(face.angry ?? 0) > 0.05 ? <SteamPuffs p={[0, 0.04, 0]} t={t ?? 0} scale={0.9} intensity={face.angry} /> : null}
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
