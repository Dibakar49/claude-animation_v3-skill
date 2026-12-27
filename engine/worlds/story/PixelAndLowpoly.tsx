// High-craft Pixel-art stage (384x216 true integer-stepped pixel art + Bayer sky dithering)
// & sculpted Low-Poly 3D alpine diorama (biome vertex colors, meandering river, wooden bridge, cabin, peaks).
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { h1, mulberry } from "../../core/random.ts";
import { STORY_FONTS, STORY_PALETTES } from "./themes.ts";

export interface PixelTag {
  x: number; // 0..384
  y: number; // 0..216
  text: string;
  kind?: "plain" | "done" | "bad" | "lock" | "night";
  appearAt?: number;
}

export interface PixelStageProps {
  mood?: "day" | "dawn" | "night";
  caption?: string;
  tags?: PixelTag[];
  scanlines?: boolean;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

function steppedRidgePath(W: number, H: number, baseY: number, amp: number, freq: number, phase: number, step = 4): string {
  const pts: string[] = [`0,${H}`];
  for (let x = 0; x <= W; x += step) {
    const raw =
      baseY -
      amp * Math.abs(Math.sin(x * freq + phase)) -
      amp * 0.42 * Math.abs(Math.sin(x * freq * 2.3 + phase * 1.7)) -
      amp * 0.16 * Math.sin(x * freq * 5.1);
    const y = Math.round(raw / 2) * 2;
    pts.push(`${x},${y}`);
    pts.push(`${Math.min(W, x + step)},${y}`);
  }
  pts.push(`${W},${H}`);
  return pts.join(" ");
}

function PixelPine({ x, groundY, h, dark, lit }: { x: number; groundY: number; h: number; dark: string; lit: string }) {
  const tiers = Math.max(3, Math.round(h / 7));
  return (
    <g>
      <rect x={x - 1} y={groundY - 5} width={3} height={5} fill="#3a281d" />
      {Array.from({ length: tiers }, (_, i) => {
        const y = groundY - 6 - i * 6;
        const w = Math.max(4, Math.round((tiers - i) * 3.8 + 4));
        const half = Math.floor(w / 2);
        return (
          <g key={i}>
            <rect x={x - half} y={y - 3} width={w} height={3} fill={dark} />
            <rect x={x - half + 1} y={y - 6} width={Math.max(2, w - 2)} height={3} fill={dark} />
            <rect x={x + 1} y={y - 5} width={Math.max(1, half - 1)} height={2} fill={lit} />
          </g>
        );
      })}
      <rect x={x} y={groundY - 6 - tiers * 6} width={2} height={2} fill={lit} />
    </g>
  );
}

export const PixelStage: React.FC<PixelStageProps> = ({
  mood = "day",
  caption,
  tags = [],
  scanlines = false,
  width = 1080,
  height = 960,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const W = 384;
  const H = 216;
  const px = STORY_PALETTES.pixel;

  const palette =
    mood === "night"
      ? {
          skyBands: ["#0e122b", "#14193c", "#1d2450", "#272e62", "#313a72", "#3e4682"],
          sunMain: "#fff8d6",
          sunHalo: "#6b78c4",
          farMtn: "#181d38",
          midMtn: "#202749",
          nearHill: "#26324f",
          pineDark: "#12242a",
          pineLit: "#234244",
          grassTop: "#2f5946",
          grassMid: "#224236",
          grassBot: "#183028",
          waterTop: "#1f355c",
          waterBot: "#14233e",
          shimmer: "#b8d0ff",
          cloudDark: "#33395c",
          cloudLit: "#59618a",
          windowLit: "#ffcf6b",
        }
      : mood === "dawn"
        ? {
            skyBands: ["#2b2554", "#4d356b", "#7d4570", "#b85c6b", "#e38764", "#f7c27c"],
            sunMain: "#fff4c2",
            sunHalo: "#ffb26b",
            farMtn: "#593e63",
            midMtn: "#734e66",
            nearHill: "#56634a",
            pineDark: "#243b30",
            pineLit: "#4d6b47",
            grassTop: "#7ea84c",
            grassMid: "#567838",
            grassBot: "#3a5429",
            waterTop: "#cf7d72",
            waterBot: "#5c4a6b",
            shimmer: "#ffe6a8",
            cloudDark: "#9c6278",
            cloudLit: "#ffd4a8",
            windowLit: "#ffe07d",
          }
        : {
            skyBands: ["#2f6cd1", "#4689e0", "#64a8ec", "#8ac5f4", "#b4dcf8", "#dff0ff"],
            sunMain: "#fff7c8",
            sunHalo: "#ffe082",
            farMtn: "#5f88a8",
            midMtn: "#6da184",
            nearHill: "#5d9c58",
            pineDark: "#23543a",
            pineLit: "#4a8a4f",
            grassTop: "#85c44e",
            grassMid: "#5a9c3b",
            grassBot: "#3e7028",
            waterTop: "#3ba0dc",
            waterBot: "#206ea8",
            shimmer: "#ffffff",
            cloudDark: "#d8e6f5",
            cloudLit: "#ffffff",
            windowLit: "#ffe89e",
          };

  const stars = useMemo(
    () => Array.from({ length: 46 }, (_, i) => ({ x: Math.floor(h1(i * 7 + 1) * W), y: Math.floor(h1(i * 11 + 3) * 96), b: h1(i * 13 + 5) })),
    [],
  );
  const clouds = useMemo(
    () => Array.from({ length: 4 }, (_, i) => ({ x: h1(i * 23 + 2) * W, y: 18 + i * 16, w: 42 + Math.floor(h1(i * 31) * 24) })),
    [],
  );
  const pines = useMemo(
    () => [
      { x: 96, h: 28 },
      { x: 112, h: 20 },
      { x: 128, h: 24 },
      { x: 256, h: 26 },
      { x: 274, h: 32 },
      { x: 290, h: 22 },
      { x: 76, h: 18 },
      { x: 308, h: 18 },
    ],
    [],
  );
  const flowers = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: 68 + Math.floor(h1(i * 19 + 4) * 248),
        y: 170 + Math.floor(h1(i * 23 + 9) * 22),
        c: i % 3 === 0 ? "#ffe066" : i % 3 === 1 ? "#ff9bb5" : "#eefaff",
      })),
    [],
  );

  const farMtn = useMemo(() => steppedRidgePath(W, H, 128, 36, 0.011, 0.7, 4), []);
  const midMtn = useMemo(() => steppedRidgePath(W, H, 146, 26, 0.015, 2.1, 4), []);
  const nearHill = useMemo(() => steppedRidgePath(W, H, 160, 14, 0.018, 0.2, 4), []);
  const sunX = 246;
  const sunY = mood === "dawn" ? 100 : mood === "night" ? 42 : 46;
  const bandH = Math.ceil(156 / palette.skyBands.length);

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: palette.skyBands[0], ...style }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        style={{ imageRendering: "pixelated", display: "block" }}
      >
        {/* Smooth stepped pixel sky bands with subtle horizontal midpoint pixel blend */}
        {palette.skyBands.map((col, i) => (
          <g key={`sb-${i}`}>
            <rect x={0} y={i * bandH} width={W} height={bandH + 2} fill={col} />
            {i > 0 && (
              <>
                <rect x={0} y={i * bandH - 4} width={W} height={2} fill={col} opacity={0.28} />
                <rect x={0} y={i * bandH - 2} width={W} height={2} fill={col} opacity={0.62} />
                <rect x={0} y={i * bandH} width={W} height={2} fill={palette.skyBands[i - 1]} opacity={0.34} />
              </>
            )}
          </g>
        ))}

        {/* Stars (twinkling in night/dawn) */}
        {mood !== "day" &&
          stars.map((s, i) => {
            if (mood === "dawn" && s.y > 54) return null;
            const on = (Math.sin(t * 3 + s.x) + 1) / 2 > 0.3 * s.b;
            return on ? <rect key={i} x={s.x} y={s.y} width={2} height={2} fill="#fff8dc" opacity={mood === "dawn" ? 0.55 : 0.95} /> : null;
          })}

        {/* Pixel sun / crescent moon */}
        {mood === "night" ? (
          <g>
            <rect x={sunX - 10} y={sunY - 8} width={20} height={16} fill={palette.sunMain} />
            <rect x={sunX - 8} y={sunY - 10} width={16} height={20} fill={palette.sunMain} />
            <rect x={sunX - 4} y={sunY - 9} width={14} height={16} fill={palette.skyBands[1]} />
          </g>
        ) : (
          <g>
            <rect x={sunX - 24} y={sunY - 20} width={48} height={40} fill={palette.sunHalo} opacity={0.22} />
            <rect x={sunX - 18} y={sunY - 14} width={36} height={28} fill={palette.sunHalo} opacity={0.38} />
            <rect x={sunX - 12} y={sunY - 10} width={24} height={20} fill={palette.sunMain} />
            <rect x={sunX - 10} y={sunY - 12} width={20} height={24} fill={palette.sunMain} />
          </g>
        )}

        {/* Stepped pixel clouds */}
        {clouds.map((c, i) => {
          const cx = Math.floor((((c.x + t * (4 + i)) % (W + 90)) - 45) / 2) * 2;
          return (
            <g key={i} opacity={mood === "night" ? 0.65 : 0.94}>
              <rect x={cx} y={c.y} width={c.w} height={8} fill={palette.cloudDark} />
              <rect x={cx + 4} y={c.y - 4} width={c.w - 10} height={6} fill={palette.cloudLit} />
              <rect x={cx + 10} y={c.y - 8} width={Math.max(10, c.w - 26)} height={4} fill={palette.cloudLit} />
            </g>
          );
        })}

        {/* Animated tiny pixel birds */}
        {mood !== "night" &&
          [0, 1, 2].map((i) => {
            const bx = Math.floor(((110 + i * 24 + t * 14) % 240) + 60);
            const by = 48 + i * 7 + Math.round(Math.sin(t * 6 + i * 2) * 2);
            const flap = Math.floor(t * 5 + i) % 2 === 0;
            return (
              <g key={`bd-${i}`} fill="#2b213a">
                <rect x={bx} y={by} width={2} height={2} />
                <rect x={bx - 2} y={flap ? by - 2 : by + 1} width={2} height={2} />
                <rect x={bx + 2} y={flap ? by - 2 : by + 1} width={2} height={2} />
              </g>
            );
          })}

        {/* 3-layer stepped mountain ranges */}
        <polygon points={farMtn} fill={palette.farMtn} />
        <polygon points={midMtn} fill={palette.midMtn} />
        <polygon points={nearHill} fill={palette.nearHill} />

        {/* Multi-tier pixel pine forest */}
        {pines.map((p, i) => (
          <PixelPine key={`pn-${i}`} x={p.x} groundY={164} h={p.h} dark={palette.pineDark} lit={palette.pineLit} />
        ))}

        {/* Cozy wooden pixel cottage with glowing window & chimney smoke */}
        <g transform="translate(148, 134)">
          {/* Chimney */}
          <rect x={22} y={-2} width={5} height={12} fill="#4a3b38" />
          {[0, 1, 2].map((si) => {
            const ph = (t * 0.7 + si / 3) % 1;
            const sx = 24 + Math.round(Math.sin(ph * 6) * 3 + ph * 8);
            const sy = -4 - Math.round(ph * 18);
            return <rect key={si} x={sx} y={sy} width={si === 0 ? 4 : 3} height={3} fill="#e8e2dc" opacity={(1 - ph) * 0.75} />;
          })}
          {/* Walls */}
          <rect x={2} y={12} width={28} height={18} fill="#7a543c" />
          <rect x={2} y={12} width={28} height={2} fill="#523626" />
          <rect x={24} y={12} width={6} height={18} fill="#5c3d2c" />
          {/* Roof */}
          <rect x={-2} y={10} width={36} height={4} fill="#b8483c" />
          <rect x={2} y={6} width={28} height={4} fill="#cf5746" />
          <rect x={6} y={2} width={20} height={4} fill="#e06b58" />
          {/* Door & warm window */}
          <rect x={6} y={20} width={6} height={10} fill="#3d271c" />
          <rect x={16} y={17} width={7} height={7} fill={palette.windowLit} />
          <rect x={19} y={17} width={1} height={7} fill="#523626" />
          <rect x={16} y={20} width={7} height={1} fill="#523626" />
          {/* Warm window ground spill */}
          <rect x={14} y={30} width={11} height={3} fill={palette.windowLit} opacity={0.28} />
        </g>

        {/* Ground meadow layers */}
        <rect x={0} y={162} width={W} height={54} fill={palette.grassBot} />
        <rect x={0} y={162} width={W} height={14} fill={palette.grassMid} />
        <rect x={0} y={162} width={W} height={4} fill={palette.grassTop} />

        {/* Wooden fence posts beside cottage */}
        {[122, 132, 142, 186, 196].map((fx) => (
          <g key={`fn-${fx}`}>
            <rect x={fx} y={156} width={2} height={8} fill="#5c402c" />
            <rect x={fx} y={158} width={10} height={2} fill="#78563c" />
          </g>
        ))}

        {/* Reflective stepped pixel pond with reeds, lily pads & dawn shimmer */}
        <g>
          <rect x={212} y={165} width={88} height={4} fill="#5e7f4e" />
          <rect x={208} y={168} width={96} height={18} fill={palette.waterBot} />
          <rect x={212} y={168} width={88} height={8} fill={palette.waterTop} opacity={0.62} />
          <rect x={216} y={186} width={80} height={4} fill={palette.waterBot} />
          <rect x={222} y={168} width={72} height={2} fill="#8bb082" opacity={0.75} />
          {[0, 1, 2, 3].map((ri) => {
            const rx = 236 + Math.round(Math.sin(t * 2.2 + ri * 1.4) * 4);
            const rw = 26 - ri * 5;
            return <rect key={ri} x={rx} y={170 + ri * 4} width={rw} height={2} fill={palette.shimmer} opacity={0.78 - ri * 0.14} />;
          })}
          {/* Lily pads */}
          <rect x={218} y={178} width={8} height={3} fill="#467a44" />
          <rect x={220} y={177} width={4} height={2} fill="#629e54" />
          <rect x={280} y={175} width={8} height={3} fill="#467a44" />
          <rect x={284} y={174} width={2} height={2} fill="#ffadc2" />
          {/* Bank reeds */}
          <rect x={206} y={161} width={2} height={9} fill="#3f6b36" />
          <rect x={210} y={163} width={2} height={7} fill="#528244" />
          <rect x={300} y={160} width={2} height={10} fill="#3f6b36" />
          <rect x={304} y={162} width={2} height={8} fill="#528244" />
        </g>

        {/* Winding stone/dirt trail */}
        <rect x={152} y={164} width={10} height={6} fill="#9e8260" />
        <rect x={150} y={170} width={14} height={8} fill="#8f7354" />
        <rect x={146} y={178} width={20} height={10} fill="#7d6448" />
        <rect x={140} y={188} width={26} height={28} fill="#6e573e" />

        {/* Grass blades & wildflowers */}
        {Array.from({ length: 34 }, (_, i) => {
          const sway = Math.round(Math.sin(t * 2.6 + i) * 0.6);
          return <rect key={i} x={(i * 11 + 4) % W + sway} y={160} width={2} height={3} fill={palette.grassTop} />;
        })}
        {flowers.map((f, i) => (
          <g key={`fl-${i}`}>
            <rect x={f.x} y={f.y} width={2} height={2} fill={mood === "night" ? "#5c6c94" : f.c} />
          </g>
        ))}

        {/* Pixel tags */}
        {tags.map((tg, i) => {
          const visible = t >= (tg.appearAt ?? i * 0.25);
          if (!visible) return null;
          const tw = tg.text.length * 5 + 12;
          const bg = tg.kind === "bad" ? "#c42428" : tg.kind === "night" ? "#28243c" : tg.kind === "done" ? "#ecfade" : "#f5f0dc";
          const fg = tg.kind === "bad" ? "#ffffff" : tg.kind === "night" ? "#ffe696" : tg.kind === "done" ? "#1e4a1e" : "#2c2824";
          return (
            <g key={i} transform={`translate(${Math.round(tg.x - tw / 2)},${Math.round(tg.y)})`}>
              <rect x={-1} y={-1} width={tw + 2} height={13} fill={px.outline} />
              <rect x={0} y={0} width={tw} height={11} fill={bg} />
              <text x={tw / 2} y={8} textAnchor="middle" fill={fg} fontSize={7} fontWeight={700} fontFamily={STORY_FONTS.mono}>
                {tg.text}
              </text>
            </g>
          );
        })}

        {/* Crisp outline pixel caption */}
        {caption && (
          <text
            x={W / 2}
            y={202}
            textAnchor="middle"
            fill={px.captionGold}
            stroke={px.outline}
            strokeWidth={3.2}
            paintOrder="stroke"
            fontSize={16}
            fontWeight={800}
            fontFamily={STORY_FONTS.sans}
          >
            {caption}
          </text>
        )}
      </svg>

      {scanlines && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px)",
          }}
        />
      )}
    </div>
  );
};

export interface LowpolyWorldProps {
  mode?: "outdoor" | "space";
  seed?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

const riverCenterX = (z: number) => Math.sin(z * 0.14 + 0.4) * 2.1;

function buildSculptedTerrain(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(52, 52, 26, 26);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dRiver = Math.abs(x - riverCenterX(z));

    // Rolling valley + rising alpine hills in back (z < -6)
    let h = Math.sin(x * 0.18) * 0.45 + Math.cos(z * 0.2) * 0.4;
    if (z < -5) {
      const back = Math.min(1, (-5 - z) / 14);
      h += back * back * (2.6 + Math.abs(Math.sin(x * 0.24 + 0.5)) * 4.8);
    }
    // Side framing ridges
    if (Math.abs(x) > 7.5) {
      h += Math.min(3.5, (Math.abs(x) - 7.5) * 0.35);
    }
    // Carve smooth river valley channel
    if (dRiver < 3.4) {
      const t = dRiver / 3.4;
      const carve = (1 - t * t) * 1.45;
      h = h * (0.25 + 0.75 * t) - carve + 0.35;
    }
    pos.setY(i, h);

    // Per-vertex biome color
    if (dRiver < 2.25 && h < 0.2) col.set("#d8c18a"); // sandy riverbank
    else if (h > 4.6) col.set("#f2f6fb"); // alpine snow
    else if (h > 2.6) col.set("#8492a6"); // granite rock
    else if (h > 1.2) col.set("#4a8d52"); // dark foothill pine turf
    else if (Math.sin(x * 0.35 + z * 0.25) > 0.25) col.set("#67b84b"); // sunlit meadow
    else col.set("#59a844"); // emerald meadow
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildAlpinePeakGeo(r: number, h: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(r, h, 9, 5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const frac = (y + h / 2) / h; // 0 = base, 1 = apex
    if (frac < 0.96) {
      const ang = Math.atan2(z, x);
      const angKey = Math.round(((ang + Math.PI) / (Math.PI * 2)) * 9) % 9;
      const rowKey = Math.round(frac * 5);
      const ridge = 1 + 0.24 * Math.sin(ang * 3 + seed) + 0.14 * Math.cos(ang * 5 + seed * 1.9);
      const n = 0.88 + h1(angKey * 19 + rowKey * 37 + seed * 7) * 0.24;
      x *= ridge * n;
      z *= ridge * n;
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    const snowLine = 0.6 + 0.08 * Math.sin(Math.atan2(z, x) * 4 + seed);
    if (frac > snowLine) c.set("#f6f9fd");
    else if (frac > snowLine - 0.12) c.set("#b9c8d8");
    else if (frac > 0.28) c.set("#7c8ba1");
    else c.set("#5c6d80");
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

const LowpolyScene: React.FC<{ mode: "outdoor" | "space"; seed: number; t: number }> = ({ mode, seed, t }) => {
  const starGeo = useMemo(() => {
    const rnd = mulberry(seed);
    const arr: number[] = [];
    for (let i = 0; i < 750; i++) {
      const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(28 + rnd() * 22);
      arr.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, [seed]);

  const terrainGeo = useMemo(() => buildSculptedTerrain(), []);
  const peakGeos = useMemo(
    () => [
      buildAlpinePeakGeo(7.6, 12.6, seed + 3),
      buildAlpinePeakGeo(8.8, 14.8, seed + 11),
      buildAlpinePeakGeo(6.8, 11.2, seed + 23),
    ],
    [seed],
  );

  const riverRibbonGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let z = -22; z <= 18; z += 1.5) pts.push(new THREE.Vector3(riverCenterX(z), -0.32, z));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 1.55, 6, false);
  }, []);

  const { forest, rocks } = useMemo(() => {
    const rnd = mulberry(seed + 19);
    const trees: { x: number; z: number; h: number; r: number; pine: boolean; col: string }[] = [];
    const bldrs: { x: number; z: number; s: number }[] = [];
    const spots: [number, number][] = [
      [-6.5, -2.5], [-5.2, -5.0], [-4.1, -1.8], [-3.2, -6.2], [-7.4, -5.8],
      [3.8, -1.8], [5.1, -3.6], [6.4, -2.0], [4.4, -6.0], [6.8, -5.5], [2.9, -7.8],
    ];
    spots.forEach(([x, z], i) => {
      trees.push({
        x: x + (rnd() - 0.5) * 0.6,
        z: z + (rnd() - 0.5) * 0.6,
        h: 1.0 + rnd() * 0.8,
        r: 0.68 + rnd() * 0.34,
        pine: i % 3 !== 1,
        col: i % 3 === 0 ? "#2f7a44" : i % 3 === 1 ? "#4e9f3f" : "#3a8c4e",
      });
    });
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -6 + i * 1.9;
      bldrs.push({ x: riverCenterX(z) + side * (2.3 + rnd() * 0.8), z, s: 0.3 + rnd() * 0.25 });
    }
    return { forest: trees, rocks: bldrs };
  }, [seed]);

  if (mode === "space") {
    return (
      <>
        <color attach="background" args={[STORY_PALETTES.lowpoly.spaceBg]} />
        <ambientLight intensity={0.45} color="#4a5878" />
        <directionalLight position={[-6, 3, 5]} intensity={2.9} color="#fff2e0" />
        <directionalLight position={[6, -2, -4]} intensity={0.65} color="#68a4ff" />
        <points geometry={starGeo}>
          <pointsMaterial color="#e4ebff" size={0.18} />
        </points>
        <group rotation={[0.25, t * 0.35, 0.1]}>
          <mesh>
            <icosahedronGeometry args={[2.1, 2]} />
            <meshStandardMaterial color="#3a82c4" flatShading roughness={0.82} />
          </mesh>
          <mesh scale={1.09}>
            <sphereGeometry args={[2.1, 32, 24]} />
            <meshBasicMaterial color="#6fb0ff" transparent opacity={0.16} side={THREE.BackSide} />
          </mesh>
        </group>
        <mesh rotation={[Math.PI * 0.42, 0.2, 0]}>
          <ringGeometry args={[2.8, 3.85, 44]} />
          <meshBasicMaterial color="#ffb36b" transparent opacity={0.82} side={THREE.DoubleSide} />
        </mesh>
      </>
    );
  }

  return (
    <>
      <color attach="background" args={["#bfe0fa"]} />
      <fog attach="fog" args={["#dbeeff", 16, 48]} />
      <hemisphereLight args={["#d8ecff", "#6e6b4f", 1.25]} />
      <directionalLight position={[10, 14, 8]} intensity={2.35} color="#fff1d2" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <directionalLight position={[-8, 6, -6]} intensity={0.65} color="#9ad0ff" />

      {/* Warm glowing sun disc */}
      <mesh position={[9.5, 11.2, -26]}>
        <circleGeometry args={[2.6, 24]} />
        <meshBasicMaterial color="#fff3c4" />
      </mesh>
      <mesh position={[9.5, 11.2, -26.2]}>
        <circleGeometry args={[4.2, 24]} />
        <meshBasicMaterial color="#ffd98a" transparent opacity={0.35} />
      </mesh>

      {/* Sculpted undulating low-poly biome terrain */}
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.92} />
      </mesh>

      {/* Meandering valley river */}
      <mesh geometry={riverRibbonGeo} scale={[1, 0.08, 1]}>
        <meshStandardMaterial color="#3da3dc" roughness={0.2} metalness={0.28} flatShading />
      </mesh>

      {/* Arched wooden footbridge with planks & vertical railing posts */}
      <group position={[riverCenterX(2.0), 0.14, 2.0]}>
        {[-1.5, -0.75, 0, 0.75, 1.5].map((px, i) => {
          const arch = Math.cos((px / 2.2) * (Math.PI / 2)) * 0.26;
          return (
            <mesh key={`plk-${i}`} position={[px, arch, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.72, 0.14, 1.65]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#9c683d" : "#875731"} flatShading roughness={0.88} />
            </mesh>
          );
        })}
        {[-0.72, 0.72].map((rz) => (
          <group key={rz}>
            {[-1.45, 0, 1.45].map((px) => {
              const arch = Math.cos((px / 2.2) * (Math.PI / 2)) * 0.26;
              return (
                <mesh key={px} position={[px, arch + 0.34, rz]}>
                  <boxGeometry args={[0.12, 0.56, 0.12]} />
                  <meshStandardMaterial color="#5c381f" flatShading />
                </mesh>
              );
            })}
            <mesh position={[0, 0.66, rz]}>
              <boxGeometry args={[3.15, 0.1, 0.12]} />
              <meshStandardMaterial color="#784b29" flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* Cozy alpine cabin with overhanging eaves, stone chimney & mullioned amber window */}
      <group position={[-4.2, 0.18, 0.8]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[1.95, 1.3, 1.65]} />
          <meshStandardMaterial color="#b0764c" flatShading />
        </mesh>
        {/* Overhanging hipped roof */}
        <mesh position={[0, 1.68, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.86, 1.24, 4]} />
          <meshStandardMaterial color="#cc4d3b" flatShading />
        </mesh>
        {/* Mullioned warm glowing window */}
        <mesh position={[0.48, 0.74, 0.84]}>
          <boxGeometry args={[0.5, 0.48, 0.05]} />
          <meshStandardMaterial color="#52311d" flatShading />
        </mesh>
        <mesh position={[0.48, 0.74, 0.87]}>
          <boxGeometry args={[0.4, 0.38, 0.04]} />
          <meshBasicMaterial color="#ffe490" />
        </mesh>
        <mesh position={[0.48, 0.74, 0.9]}>
          <boxGeometry args={[0.04, 0.38, 0.02]} />
          <meshStandardMaterial color="#52311d" flatShading />
        </mesh>
        <mesh position={[0.48, 0.74, 0.9]}>
          <boxGeometry args={[0.4, 0.04, 0.02]} />
          <meshStandardMaterial color="#52311d" flatShading />
        </mesh>
        {/* Framed door */}
        <mesh position={[-0.4, 0.46, 0.84]}>
          <boxGeometry args={[0.46, 0.84, 0.06]} />
          <meshStandardMaterial color="#593722" flatShading />
        </mesh>
        {/* Stone chimney + cap + smoke puffs */}
        <mesh position={[0.56, 1.88, -0.35]}>
          <boxGeometry args={[0.3, 0.76, 0.3]} />
          <meshStandardMaterial color="#7b7876" flatShading />
        </mesh>
        <mesh position={[0.56, 2.28, -0.35]}>
          <boxGeometry args={[0.4, 0.1, 0.4]} />
          <meshStandardMaterial color="#5c5957" flatShading />
        </mesh>
        {[0, 1, 2].map((i) => {
          const ph = (t * 0.45 + i / 3) % 1;
          return (
            <mesh key={i} position={[0.56 + Math.sin(ph * 4) * 0.22, 2.45 + ph * 1.45, -0.35]}>
              <icosahedronGeometry args={[0.16 + ph * 0.16, 0]} />
              <meshStandardMaterial color="#ffffff" emissive="#e8f1fa" emissiveIntensity={0.4} transparent opacity={(1 - ph) * 0.72} flatShading />
            </mesh>
          );
        })}
      </group>

      {/* Organic faceted snow-capped alpine peaks (zero hat seam) */}
      {[
        { x: -6.2, z: -18.2, h: 12.6, geo: peakGeos[0] },
        { x: 1.5, z: -20.8, h: 14.8, geo: peakGeos[1] },
        { x: 8.8, z: -17.6, h: 11.2, geo: peakGeos[2] },
      ].map((pk, i) => (
        <mesh key={`pk-${i}`} geometry={pk.geo} position={[pk.x, pk.h * 0.38, pk.z]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors flatShading roughness={0.94} />
        </mesh>
      ))}

      {/* Bright airy low-poly sunlit clouds */}
      {[[-7.2, 10.8, -12], [6.2, 10.4, -13]].map(([cx, cy, cz], i) => (
        <group key={`cl-${i}`} position={[cx + Math.sin(t * 0.22 + i) * 0.7, cy, cz]}>
          <mesh>
            <icosahedronGeometry args={[1.15, 0]} />
            <meshStandardMaterial color="#ffffff" emissive="#dceeff" emissiveIntensity={0.48} flatShading roughness={0.95} />
          </mesh>
          <mesh position={[1.05, -0.15, 0.2]}>
            <icosahedronGeometry args={[0.85, 0]} />
            <meshStandardMaterial color="#f8fbff" emissive="#d8ebff" emissiveIntensity={0.42} flatShading roughness={0.95} />
          </mesh>
          <mesh position={[-0.98, -0.2, -0.1]}>
            <icosahedronGeometry args={[0.78, 0]} />
            <meshStandardMaterial color="#f4f9ff" emissive="#d2e7ff" emissiveIntensity={0.4} flatShading roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Varied pine & rounded low-poly forest */}
      {forest.map((tr, i) => (
        <group key={i} position={[tr.x, 0.05, tr.z]}>
          <mesh position={[0, tr.h * 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.19, tr.h, 6]} />
            <meshStandardMaterial color="#6b4a2f" flatShading />
          </mesh>
          {tr.pine ? (
            <>
              <mesh position={[0, tr.h + 0.35, 0]} castShadow>
                <coneGeometry args={[tr.r, 1.5, 5]} />
                <meshStandardMaterial color={tr.col} flatShading />
              </mesh>
              <mesh position={[0, tr.h + 1.12, 0]} castShadow>
                <coneGeometry args={[tr.r * 0.72, 1.15, 5]} />
                <meshStandardMaterial color={tr.col} flatShading />
              </mesh>
            </>
          ) : (
            <mesh position={[0, tr.h + 0.55, 0]} rotation={[i, t * 0.15 + i, 0]} castShadow>
              <icosahedronGeometry args={[tr.r, 0]} />
              <meshStandardMaterial color={tr.col} flatShading />
            </mesh>
          )}
        </group>
      ))}

      {/* Riverbank boulders */}
      {rocks.map((rk, i) => (
        <mesh key={`rk-${i}`} position={[rk.x, 0.12, rk.z]} rotation={[i, i * 0.7, 0]} castShadow>
          <dodecahedronGeometry args={[rk.s, 0]} />
          <meshStandardMaterial color="#8c96a2" flatShading roughness={0.92} />
        </mesh>
      ))}
    </>
  );
};

const LowpolyCameraRig: React.FC<{ pos: [number, number, number]; look: [number, number, number] }> = ({ pos, look }) => {
  const { camera } = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  camera.updateMatrixWorld();
  return null;
};

export const LowpolyWorld: React.FC<LowpolyWorldProps> = ({
  mode = "outdoor",
  seed = 42,
  width = 1080,
  height = 960,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const camPos: [number, number, number] = [Math.sin(t * 0.25) * 1.4, mode === "space" ? 1.8 : 4.2, mode === "space" ? 9 : 13.8];
  const camLook: [number, number, number] = mode === "space" ? [0, 0, 0] : [0, 2.2, -9.5];
  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", ...style }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ position: camPos, fov: 44 }}>
        <LowpolyCameraRig pos={camPos} look={camLook} />
        <LowpolyScene mode={mode} seed={seed} t={t} />
      </ThreeCanvas>
    </div>
  );
};
