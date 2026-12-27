// Track 4 Apex — High-Detail Toon3D Broadcast / Drama / Sci-Fi 3D Sets & Entrance Physics:
// NewsroomDesk3D, CourtroomStage3D, SpaceStationDeck3D, STAGE_CAMERAS, computeCharacterEntrance().
// 100% deterministic (zero Math.random/Date.now); floors, backdrops, screens & glows set outline: false.
import React, { useMemo } from "react";
import * as THREE from "three";
import { h1 } from "../../core/random.ts";
import type { Cam, V3 } from "../../core/types.ts";
import { aim } from "../../edit/camera.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Verified hero framing presets (head + torso + full detailed set visible, zero top-edge crop). */
export const STAGE_CAMERAS: Record<"newsroom" | "courtroom" | "spaceStation" | "studio" | "podcast" | "cyberRooftop", Cam> = {
  newsroom: aim([0.9, 2.05, 6.2], [0, 1.48, -0.5], 50, 0.44),
  courtroom: aim([2.1, 2.0, 5.3], [0.25, 1.32, -0.2], 48, 0.43),
  spaceStation: aim([2.25, 2.0, 5.4], [-0.15, 1.35, -0.3], 48, 0.42),
  studio: aim([1.5, 1.85, 4.9], [0, 1.32, 0], 46, 0.42),
  podcast: aim([1.4, 1.9, 4.8], [0, 1.32, 0], 46, 0.42),
  cyberRooftop: aim([1.8, 1.9, 5.0], [0, 1.35, -0.3], 48, 0.42),
};

// ─── 1. computeCharacterEntrance (Physics-based 3D Character Entrances) ──────

export type CharacterEntranceKind = "dropBounce" | "slideLeft" | "slideRight" | "popScale" | "heroLand";

export interface CharacterEntranceTransform {
  offsetX: number;
  offsetY: number;
  scale: V3;
  landingImpact: boolean;
}

/** Pure deterministic 3D character entrance motion with Disney squash-and-stretch settle. */
export function computeCharacterEntrance(
  kind: CharacterEntranceKind,
  progress: number,
): CharacterEntranceTransform {
  const u = clamp01(progress);
  if (u >= 1) {
    return { offsetX: 0, offsetY: 0, scale: [1, 1, 1], landingImpact: false };
  }

  if (kind === "dropBounce") {
    if (u < 0.65) {
      const f = u / 0.65;
      const y = (1 - f * f) * 3.2;
      const stretch = 1 + f * 0.14;
      return { offsetX: 0, offsetY: y, scale: [1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch)], landingImpact: f > 0.92 };
    }
    const b = (u - 0.65) / 0.35;
    const squash = Math.sin(b * Math.PI) * 0.18 * (1 - b);
    return { offsetX: 0, offsetY: 0, scale: [1 + squash, 1 - squash, 1 + squash], landingImpact: b < 0.2 };
  }

  if (kind === "heroLand") {
    if (u < 0.55) {
      const f = u / 0.55;
      const y = (1 - f * f) * 4.4;
      return { offsetX: 0, offsetY: y, scale: [0.9, 1.18, 0.9], landingImpact: f > 0.9 };
    }
    const b = (u - 0.55) / 0.45;
    const sq = Math.sin(b * Math.PI) * 0.24 * (1 - b * 0.6);
    return { offsetX: 0, offsetY: 0, scale: [1 + sq, 1 - sq, 1 + sq], landingImpact: b < 0.25 };
  }

  if (kind === "slideLeft" || kind === "slideRight") {
    const dir = kind === "slideLeft" ? -1 : 1;
    const ease = 1 - Math.pow(1 - u, 4);
    const overshoot = Math.sin(u * Math.PI) * 0.08;
    return { offsetX: dir * (1 - ease) * 3.8, offsetY: 0, scale: [1 + overshoot, 1 - overshoot * 0.5, 1], landingImpact: false };
  }

  const overshoot = u < 0.7 ? (u / 0.7) * 1.14 : 1.14 - ((u - 0.7) / 0.3) * 0.14;
  const s = Math.max(0.01, overshoot);
  return { offsetX: 0, offsetY: 0, scale: [s, s, s], landingImpact: false };
}

// ─── Deterministic Procedural CanvasTextures (No SSR/Node crash) ─────────────

function makeCanvas(w: number, h: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  return ctx ? { c, ctx } : null;
}

function finalizeTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeNewsScreenTex(mode: "map" | "globe" | "charts", accent: string): THREE.CanvasTexture | null {
  const cv = makeCanvas(512, 320);
  if (!cv) return null;
  const { c, ctx } = cv;
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, "#0b1936");
  g.addColorStop(1, "#060e21");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle broadcast grid
  ctx.strokeStyle = "rgba(56,189,248,0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 320); ctx.stroke();
  }
  for (let y = 0; y <= 320; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  // Top header bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 32);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(mode === "map" ? "GLOBAL RADAR" : mode === "globe" ? "WORLD NEWS DESK" : "LIVE ANALYTICS", 16, 22);

  if (mode === "map") {
    // Stylized continents silhouettes + ping arcs
    ctx.fillStyle = "rgba(56,189,248,0.34)";
    for (const [x, y, rx, ry] of [[110, 120, 56, 36], [150, 210, 32, 52], [260, 118, 52, 28], [275, 195, 42, 48], [380, 130, 68, 42], [415, 228, 30, 22]]) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(125, 118); ctx.quadraticCurveTo(250, 58, 375, 130); ctx.stroke();
    for (const [px, py] of [[125, 118], [265, 125], [375, 130]]) {
      ctx.fillStyle = "#facc15";
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (mode === "globe") {
    // Glowing broadcast globe wireframe
    const cx = 256, cy = 176, r = 92;
    const rg = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, r);
    rg.addColorStop(0, "#38bdf8");
    rg.addColorStop(0.65, "#1d4ed8");
    rg.addColorStop(1, "#0b1a40");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(224,242,254,0.45)";
    ctx.lineWidth = 2;
    for (const rx of [28, 60, 92]) {
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (const dy of [-48, 0, 48]) {
      ctx.beginPath(); ctx.ellipse(cx, cy + dy, Math.sqrt(Math.max(1, r * r - dy * dy)), 14, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy, 138, 36, -0.18, 0, Math.PI * 2); ctx.stroke();
  } else {
    // Live bars & trend line
    const bars = [48, 76, 62, 108, 92, 134, 122, 162, 148, 188];
    bars.forEach((bh, i) => {
      const bx = 34 + i * 45;
      const bg = ctx.createLinearGradient(0, 272 - bh, 0, 272);
      bg.addColorStop(0, "#38bdf8");
      bg.addColorStop(1, "#1d4ed8");
      ctx.fillStyle = bg;
      ctx.fillRect(bx, 272 - bh, 30, bh);
    });
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.beginPath();
    bars.forEach((bh, i) => {
      const x = 49 + i * 45, y = 258 - bh;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // Bottom ticker bar
  ctx.fillStyle = "rgba(15,23,42,0.92)";
  ctx.fillRect(0, 286, 512, 34);
  ctx.fillStyle = "#93c5fd";
  ctx.font = "bold 14px monospace";
  ctx.fillText("LIVE FEED  ·  24/7 GLOBAL DESK  ·  STUDIO V3", 16, 308);
  return finalizeTex(c);
}

function makeWoodPlankTex(base = "#593822", grain = "#422716", rx = 3, ry = 3): THREE.CanvasTexture | null {
  const cv = makeCanvas(256, 256);
  if (!cv) return null;
  const { c, ctx } = cv;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    ctx.fillStyle = row % 2 === 0 ? "rgba(255,220,180,0.04)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(0, y, 256, 32);
    ctx.fillStyle = grain;
    ctx.fillRect(0, y, 256, 2);
    const seam = (row * 97) % 256;
    ctx.fillRect(seam, y, 2, 32);
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = "rgba(30,14,4,0.16)";
      ctx.fillRect(0, y + 6 + s * 5 + (h1(row * 13 + s) * 2), 256, 1.5);
    }
  }
  return finalizeTex(c, rx, ry);
}

function makeSpaceViewportTex(): THREE.CanvasTexture | null {
  const cv = makeCanvas(1024, 512);
  if (!cv) return null;
  const { c, ctx } = cv;
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, "#02040d");
  bg.addColorStop(0.55, "#071026");
  bg.addColorStop(1, "#0b224a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Faint nebula clouds
  for (const [nx, ny, nr, col] of [[240, 150, 190, "rgba(88,28,135,0.22)"], [780, 170, 210, "rgba(14,116,144,0.2)"]]) {
    const ng = ctx.createRadialGradient(nx as number, ny as number, 10, nx as number, ny as number, nr as number);
    ng.addColorStop(0, col as string);
    ng.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, 1024, 512);
  }

  // Crisp deterministic stars
  for (let i = 0; i < 240; i++) {
    const sx = h1(i * 11 + 3) * 1024;
    const sy = h1(i * 17 + 7) * 340;
    const sr = h1(i * 23 + 5) < 0.85 ? 1.2 : 2.6;
    ctx.fillStyle = i % 5 === 0 ? "#bae6fd" : i % 7 === 0 ? "#fde68a" : "#ffffff";
    ctx.globalAlpha = 0.45 + h1(i * 29) * 0.55;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant moon
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath(); ctx.arc(760, 130, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(15,23,42,0.4)";
  ctx.beginPath(); ctx.arc(770, 128, 30, 0, Math.PI * 2); ctx.fill();

  // Giant curved Earth atmosphere glow + sunlit limb
  const ecx = 512, ecy = 1040, er = 680;
  const ag = ctx.createRadialGradient(ecx, ecy, er - 24, ecx, ecy, er + 95);
  ag.addColorStop(0, "#1d4ed8");
  ag.addColorStop(0.32, "#38bdf8");
  ag.addColorStop(0.55, "rgba(56,189,248,0.34)");
  ag.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = ag;
  ctx.beginPath(); ctx.arc(ecx, ecy, er + 95, 0, Math.PI * 2); ctx.fill();

  const eg = ctx.createLinearGradient(0, 340, 0, 512);
  eg.addColorStop(0, "#0ea5e9");
  eg.addColorStop(0.4, "#1e3a8a");
  eg.addColorStop(1, "#0b193d");
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(ecx, ecy, er, 0, Math.PI * 2); ctx.fill();

  // Subtle orbital cloud swirls across Earth limb
  ctx.fillStyle = "rgba(240,249,255,0.42)";
  for (const [cx, cy, rx, ry] of [[280, 412, 90, 16], [540, 392, 120, 18], [760, 424, 80, 14]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.05, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

function makeSciFiFloorTex(): THREE.CanvasTexture | null {
  const cv = makeCanvas(256, 256);
  if (!cv) return null;
  const { c, ctx } = cv;
  ctx.fillStyle = "#1f2b3f";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  ctx.fillStyle = "rgba(148,163,184,0.12)";
  ctx.fillRect(10, 10, 108, 108);
  ctx.fillRect(138, 138, 108, 108);
  ctx.fillStyle = "rgba(56,189,248,0.22)";
  ctx.fillRect(0, 126, 256, 2);
  // Corner rivets
  ctx.fillStyle = "#475569";
  for (const [x, y] of [[14, 14], [114, 14], [14, 114], [114, 114], [142, 142], [242, 142], [142, 242], [242, 242]]) {
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c, 6, 6);
}

function makeTelemetryPanelTex(accent: string): THREE.CanvasTexture | null {
  const cv = makeCanvas(256, 160);
  if (!cv) return null;
  const { c, ctx } = cv;
  ctx.fillStyle = "#081426";
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 148);
  ctx.fillStyle = accent;
  ctx.fillRect(18, 20, 96, 10);
  for (let i = 0; i < 6; i++) {
    const h = 18 + Math.round(h1(i * 19 + 3) * 58);
    ctx.fillStyle = i % 2 === 0 ? accent : "#38bdf8";
    ctx.fillRect(22 + i * 24, 126 - h, 16, h);
  }
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(204, 82, 28, 0, Math.PI * 1.45); ctx.stroke();
  return finalizeTex(c);
}

// ─── 2. NewsroomDesk3D (Rich Broadcast Anchor Studio) ────────────────────────

export const NewsroomDesk3D: React.FC<{ accentColor?: string }> = ({ accentColor = "#ef4444" }) => {
  const { leftTex, midTex, rightTex } = useMemo(
    () => ({
      leftTex: makeNewsScreenTex("map", accentColor),
      midTex: makeNewsScreenTex("globe", accentColor),
      rightTex: makeNewsScreenTex("charts", accentColor),
    }),
    [accentColor],
  );

  return (
    <group>
      {/* Reflective dark slate studio floor */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#121c30" roughness={0.34} metalness={0.28} />
      </mesh>
      {/* Stage circular riser + glowing trim ring */}
      <mesh position={[0, 0.015, 0.05]} userData={{ outline: false }}>
        <cylinderGeometry args={[3.4, 3.55, 0.05, 48]} />
        <meshStandardMaterial color="#1b2944" roughness={0.42} metalness={0.32} />
      </mesh>
      <mesh position={[0, 0.044, 0.05]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
        <ringGeometry args={[3.26, 3.38, 48]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>

      {/* Studio backdrop wall + vertical acoustic louvers + brushed columns */}
      <mesh position={[0, 4.0, -5.1]} userData={{ outline: false }}>
        <planeGeometry args={[22, 11]} />
        <meshStandardMaterial color="#0f1d3a" roughness={0.82} />
      </mesh>
      {Array.from({ length: 19 }, (_, i) => {
        const x = -7.2 + i * 0.8;
        return (
          <mesh key={`lv-${i}`} position={[x, 3.5, -4.92]} userData={{ outline: false }}>
            <boxGeometry args={[0.14, 7.6, 0.14]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#243b6b" : "#18284a"} roughness={0.68} />
          </mesh>
        );
      })}
      {/* Vertical glowing studio accent pillars */}
      {[-4.9, 4.9].map((x, i) => (
        <group key={`pil-${i}`} position={[x, 3.4, -4.65]}>
          <mesh userData={{ outline: false }}>
            <boxGeometry args={[0.38, 7.4, 0.34]} />
            <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.18]} userData={{ outline: false }}>
            <boxGeometry args={[0.08, 6.4, 0.04]} />
            <meshBasicMaterial color={i === 0 ? "#38bdf8" : accentColor} />
          </mesh>
        </group>
      ))}

      {/* 3 High-detail procedural broadcast wall screens */}
      {[
        { x: -3.25, z: -4.25, ry: 0.2, w: 2.5, h: 1.55, tex: leftTex, col: "#1d4ed8" },
        { x: 0, z: -4.55, ry: 0, w: 3.1, h: 1.85, tex: midTex, col: "#0284c7" },
        { x: 3.25, z: -4.25, ry: -0.2, w: 2.5, h: 1.55, tex: rightTex, col: "#0369a1" },
      ].map((sc, i) => (
        <group key={`sc-${i}`} position={[sc.x, 2.75, sc.z]} rotation={[0, sc.ry, 0]}>
          {/* Dark bezel frame */}
          <mesh userData={{ outline: false }}>
            <boxGeometry args={[sc.w + 0.18, sc.h + 0.18, 0.12]} />
            <meshStandardMaterial color="#0b1220" metalness={0.4} roughness={0.4} />
          </mesh>
          {/* Screen face */}
          <mesh position={[0, 0, 0.07]} userData={{ outline: false }}>
            <planeGeometry args={[sc.w, sc.h]} />
            {sc.tex ? <meshBasicMaterial map={sc.tex} /> : <meshBasicMaterial color={sc.col} />}
          </mesh>
          {/* Top accent light bar */}
          <mesh position={[0, sc.h / 2 + 0.14, 0.04]} userData={{ outline: false }}>
            <boxGeometry args={[sc.w * 0.65, 0.05, 0.06]} />
            <meshBasicMaterial color={i === 1 ? accentColor : "#38bdf8"} />
          </mesh>
        </group>
      ))}

      {/* Overhead light truss + 4 studio softbox panels */}
      <mesh position={[0, 4.9, -1.8]} userData={{ outline: false }}>
        <boxGeometry args={[10.5, 0.14, 0.16]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      {[-3.2, -1.1, 1.1, 3.2].map((x, i) => (
        <mesh key={`sb-${i}`} position={[x, 4.65, -1.6]} rotation={[0.45, 0, 0]} userData={{ outline: false }}>
          <boxGeometry args={[0.95, 0.1, 0.42]} />
          <meshBasicMaterial color={i % 2 === 0 ? "#e0f2fe" : "#fef3c7"} />
        </mesh>
      ))}

      {/* Multi-piece broadcast anchor desk */}
      <group position={[0, 0, 0.65]}>
        {/* Lower recessed base */}
        <mesh position={[0, 0.12, 0]} userData={{ outline: false }}>
          <boxGeometry args={[3.4, 0.24, 0.92]} />
          <meshStandardMaterial color="#0b1220" roughness={0.5} />
        </mesh>
        {/* Main faceted desk body */}
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.7, 0.72, 1.05]} />
          <meshStandardMaterial color="#1e2d4a" roughness={0.45} metalness={0.18} />
        </mesh>
        {/* Glossy walnut/slate tabletop overhanging lip */}
        <mesh position={[0, 0.96, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[3.95, 0.09, 1.24]} />
          <meshStandardMaterial color="#2b364d" roughness={0.32} metalness={0.28} />
        </mesh>
        {/* Brushed aluminum trim rails */}
        {[0.38, 0.78].map((y) => (
          <mesh key={y} position={[0, y, 0.54]} userData={{ outline: false }}>
            <boxGeometry args={[3.68, 0.04, 0.03]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
          </mesh>
        ))}
        {/* Crisp recessed front LED accent bar */}
        <mesh position={[0, 0.58, 0.54]} userData={{ outline: false }}>
          <boxGeometry args={[3.4, 0.1, 0.03]} />
          <meshBasicMaterial color={accentColor} />
        </mesh>
        <mesh position={[0, 0.29, 0.54]} userData={{ outline: false }}>
          <boxGeometry args={[2.8, 0.035, 0.03]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* Anchor desk props: laptop, boom mic, mug & script stack */}
        <group position={[-0.78, 1.02, -0.05]} rotation={[0, 0.22, 0]}>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.48, 0.03, 0.34]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.16, -0.15]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.48, 0.3, 0.025]} />
            <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.3} />
          </mesh>
        </group>
        <group position={[0.68, 1.01, -0.12]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 0.04, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.18, 0]} rotation={[0.25, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.018, 0.32, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.34, 0.06]}>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
        </group>
        <group position={[1.15, 1.01, 0.08]}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.055, 0.05, 0.12, 16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
        </group>
        <mesh position={[0.08, 1.02, 0.08]} rotation={[0, -0.12, 0]}>
          <boxGeometry args={[0.36, 0.024, 0.26]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
};

// ─── 3. CourtroomStage3D (Detailed Mahogany Legal / Investigation Set) ────────

export const CourtroomStage3D: React.FC = () => {
  const floorTex = useMemo(() => makeWoodPlankTex("#5b3a24", "#3d2515", 4, 4), []);
  const wallTex = useMemo(() => makeWoodPlankTex("#4e2f1d", "#331c0f", 3, 2), []);

  return (
    <group>
      {/* Rich parquet wood floor */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
        <planeGeometry args={[24, 24]} />
        {floorTex ? <meshStandardMaterial map={floorTex} roughness={0.58} /> : <meshStandardMaterial color="#4a2e1d" roughness={0.6} />}
      </mesh>
      {/* Deep crimson runner carpet with gold trim */}
      <mesh position={[0.35, 0.005, 1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
        <planeGeometry args={[2.1, 8.5]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.92} />
      </mesh>
      {[-0.64, 1.34].map((x) => (
        <mesh key={x} position={[x, 0.008, 1.2]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <planeGeometry args={[0.08, 8.5]} />
          <meshStandardMaterial color="#d4af37" roughness={0.5} />
        </mesh>
      ))}

      {/* Coffered mahogany back wall + moldings */}
      <mesh position={[0, 3.8, -4.6]} userData={{ outline: false }}>
        <planeGeometry args={[20, 10]} />
        {wallTex ? <meshStandardMaterial map={wallTex} roughness={0.78} /> : <meshStandardMaterial color="#4a2c1a" roughness={0.82} />}
      </mesh>
      {/* Recessed wall wainscot panels */}
      {[-5.2, -3.2, -1.2, 1.2, 3.2, 5.2].map((x, i) => (
        <mesh key={`wp-${i}`} position={[x, 2.2, -4.48]} userData={{ outline: false }}>
          <boxGeometry args={[1.45, 2.8, 0.08]} />
          <meshStandardMaterial color="#3c2214" roughness={0.72} />
        </mesh>
      ))}
      {/* Chair rail + crown molding */}
      <mesh position={[0, 1.5, -4.44]} userData={{ outline: false }}>
        <boxGeometry args={[18, 0.14, 0.16]} />
        <meshStandardMaterial color="#704327" roughness={0.55} />
      </mesh>
      <mesh position={[0, 4.4, -4.42]} userData={{ outline: false }}>
        <boxGeometry args={[18, 0.24, 0.22]} />
        <meshStandardMaterial color="#704327" roughness={0.55} />
      </mesh>

      {/* Fluted classical pilasters with bases & gold capitals */}
      {[-4.2, -2.2, 2.2, 4.2].map((x, i) => (
        <group key={`col-${i}`} position={[x, 0, -4.3]}>
          <mesh position={[0, 2.35, 0]} userData={{ outline: false }}>
            <boxGeometry args={[0.42, 4.6, 0.28]} />
            <meshStandardMaterial color="#663c22" roughness={0.6} />
          </mesh>
          <mesh position={[0, 4.3, 0.04]} userData={{ outline: false }}>
            <boxGeometry args={[0.56, 0.22, 0.36]} />
            <meshStandardMaterial color="#c8a232" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.2, 0.04]} userData={{ outline: false }}>
            <boxGeometry args={[0.56, 0.4, 0.36]} />
            <meshStandardMaterial color="#3d2314" roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Warm brass wall sconces */}
      {[-2.2, 2.2].map((x, i) => (
        <group key={`scn-${i}`} position={[x, 3.05, -4.08]}>
          <mesh userData={{ outline: false }}>
            <cylinderGeometry args={[0.08, 0.12, 0.22, 12]} />
            <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.18, 0.06]} userData={{ outline: false }}>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshBasicMaterial color="#fde68a" />
          </mesh>
        </group>
      ))}

      {/* Arched golden sunlit leaded window on far left */}
      <group position={[-5.4, 2.8, -4.35]}>
        <mesh userData={{ outline: false }}>
          <planeGeometry args={[1.5, 2.4]} />
          <meshBasicMaterial color="#fde68a" />
        </mesh>
        <mesh position={[0, 0, 0.04]} userData={{ outline: false }}>
          <boxGeometry args={[0.08, 2.4, 0.06]} />
          <meshStandardMaterial color="#3a2112" />
        </mesh>
        <mesh position={[0, 0.2, 0.04]} userData={{ outline: false }}>
          <boxGeometry args={[1.5, 0.08, 0.06]} />
          <meshStandardMaterial color="#3a2112" />
        </mesh>
      </group>

      {/* Layered embossed brass seal crest above judge's bench */}
      <group position={[0, 3.05, -4.36]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <cylinderGeometry args={[0.72, 0.72, 0.06, 32]} />
          <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <cylinderGeometry args={[0.56, 0.56, 0.05, 32]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <cylinderGeometry args={[0.26, 0.26, 0.05, 16]} />
          <meshStandardMaterial color="#facc15" metalness={0.75} roughness={0.22} />
        </mesh>
      </group>

      {/* Multi-tier raised judge's bench + gavel + banker's lamp + law books */}
      <group position={[0, 0, -1.9]}>
        <mesh position={[0, 0.14, 0]} userData={{ outline: false }}>
          <boxGeometry args={[5.4, 0.28, 2.2]} />
          <meshStandardMaterial color="#3b2214" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.88, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 1.24, 1.25]} />
          <meshStandardMaterial color="#5c361e" roughness={0.58} />
        </mesh>
        {/* Top overhanging molding */}
        <mesh position={[0, 1.54, 0.22]} castShadow>
          <boxGeometry args={[4.68, 0.12, 1.46]} />
          <meshStandardMaterial color="#7a4829" roughness={0.48} />
        </mesh>
        {/* Recessed front bench panels */}
        {[-1.4, 0, 1.4].map((x) => (
          <mesh key={x} position={[x, 0.88, 0.84]} userData={{ outline: false }}>
            <boxGeometry args={[1.05, 0.82, 0.05]} />
            <meshStandardMaterial color="#422514" roughness={0.64} />
          </mesh>
        ))}
        {/* Gavel + sound block */}
        <mesh position={[-0.65, 1.63, 0.45]}>
          <cylinderGeometry args={[0.1, 0.11, 0.06, 16]} />
          <meshStandardMaterial color="#2b170b" roughness={0.5} />
        </mesh>
        <mesh position={[-0.45, 1.64, 0.45]} rotation={[0, 0.3, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.34, 10]} />
          <meshStandardMaterial color="#704224" roughness={0.5} />
        </mesh>
        {/* Brass banker's lamp with green glass shade */}
        <group position={[1.35, 1.6, 0.32]}>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.08, 12]} />
            <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.34, 8]} />
            <meshStandardMaterial color="#d4af37" metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.32, 0.11, 0.16]} />
            <meshBasicMaterial color="#16a34a" />
          </mesh>
        </group>
        {/* Stack of law books */}
        <mesh position={[-1.45, 1.64, 0.25]} rotation={[0, 0.15, 0]}>
          <boxGeometry args={[0.42, 0.09, 0.3]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.7} />
        </mesh>
        <mesh position={[-1.44, 1.72, 0.25]} rotation={[0, -0.08, 0]}>
          <boxGeometry args={[0.38, 0.07, 0.28]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.7} />
        </mesh>
      </group>

      {/* Balustered witness stand */}
      <group position={[2.25, 0, 0.45]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[1.35, 0.96, 1.15]} />
          <meshStandardMaterial color="#5c361e" roughness={0.62} />
        </mesh>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[1.5, 0.1, 1.3]} />
          <meshStandardMaterial color="#7c4a2a" roughness={0.5} />
        </mesh>
        <mesh position={[-0.25, 1.18, 0.38]} rotation={[0.3, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.3, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
};

// ─── 4. SpaceStationDeck3D (Orbital Observation Deck w/ Earth Horizon) ────────

export const SpaceStationDeck3D: React.FC<{ accentColor?: string }> = ({ accentColor = "#38bdf8" }) => {
  const { spaceTex, floorTex, panelTex } = useMemo(
    () => ({
      spaceTex: makeSpaceViewportTex(),
      floorTex: makeSciFiFloorTex(),
      panelTex: makeTelemetryPanelTex(accentColor),
    }),
    [accentColor],
  );

  return (
    <group>
      {/* Riveted metallic sci-fi deck floor */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ outline: false }}>
        <planeGeometry args={[22, 22]} />
        {floorTex ? <meshStandardMaterial map={floorTex} roughness={0.42} metalness={0.38} /> : <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.35} />}
      </mesh>
      {/* Floor guide LED strips */}
      {[-1.9, 1.9].map((x) => (
        <mesh key={x} position={[x, 0.006, 0.2]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <planeGeometry args={[0.08, 9]} />
          <meshBasicMaterial color={accentColor} />
        </mesh>
      ))}

      {/* Panoramic deep-space viewport with Earth atmosphere horizon & stars */}
      <mesh position={[0, 3.3, -5.8]} userData={{ outline: false }}>
        <planeGeometry args={[18, 9.2]} />
        {spaceTex ? <meshBasicMaterial map={spaceTex} /> : <meshBasicMaterial color="#07122a" />}
      </mesh>

      {/* Bulkhead lower/upper sills + beveled structural hull ribs */}
      <mesh position={[0, 0.55, -5.2]} userData={{ outline: false }}>
        <boxGeometry args={[18, 1.15, 0.65]} />
        <meshStandardMaterial color="#273449" metalness={0.45} roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.1, -5.2]} userData={{ outline: false }}>
        <boxGeometry args={[18, 0.9, 0.75]} />
        <meshStandardMaterial color="#273449" metalness={0.45} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.16, -4.85]} userData={{ outline: false }}>
        <boxGeometry args={[16, 0.06, 0.06]} />
        <meshBasicMaterial color={accentColor} />
      </mesh>
      {[-4.2, -1.9, 1.9, 4.2].map((x, i) => (
        <group key={`rib-${i}`} position={[x, 3.0, -5.1]}>
          <mesh userData={{ outline: false }}>
            <boxGeometry args={[0.38, 6.4, 0.45]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.6, 0.24]} userData={{ outline: false }}>
            <boxGeometry args={[0.07, 4.2, 0.04]} />
            <meshBasicMaterial color={i === 1 || i === 2 ? accentColor : "#94a3b8"} />
          </mesh>
        </group>
      ))}

      {/* Twin curved side control console bays */}
      {[-3.1, 3.1].map((x, i) => (
        <group key={`con-${i}`} position={[x, 0, -2.5]} rotation={[0, i === 0 ? 0.52 : -0.52, 0]}>
          <mesh position={[0, 0.58, 0]} castShadow>
            <boxGeometry args={[1.65, 1.16, 0.85]} />
            <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.45} />
          </mesh>
          <mesh position={[0, 1.25, -0.18]} rotation={[-0.35, 0, 0]} userData={{ outline: false }}>
            <planeGeometry args={[1.4, 0.82]} />
            {panelTex ? <meshBasicMaterial map={panelTex} /> : <meshBasicMaterial color={accentColor} />}
          </mesh>
        </group>
      ))}

      {/* Overhead LED ceiling beams */}
      {[-2.4, 0, 2.4].map((x, i) => (
        <mesh key={`cl-${i}`} position={[x, 4.95, -2.2]} rotation={[Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <planeGeometry args={[0.2, 5.8]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}

      {/* Multi-piece octagonal holographic command table + floating holo globe */}
      <group position={[0, 0, 0.85]}>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[1.05, 1.2, 0.18, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.58, 0.72, 0.68, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.48} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[1.08, 0.86, 0.16, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.3} />
        </mesh>
        {/* Glowing holo emitter ring */}
        <mesh position={[0, 0.995, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ outline: false }}>
          <ringGeometry args={[0.48, 0.86, 32]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.92} depthWrite={false} />
        </mesh>
        {/* Floating hologram planet + tilted orbital ring (kept below eye-line over console) */}
        <mesh position={[0, 1.24, 0]} userData={{ outline: false }}>
          <icosahedronGeometry args={[0.2, 2]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.48} wireframe />
        </mesh>
        <mesh position={[0, 1.24, 0]} userData={{ outline: false }}>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.62} />
        </mesh>
        <mesh position={[0, 1.24, 0]} rotation={[Math.PI * 0.42, 0.25, 0]} userData={{ outline: false }}>
          <ringGeometry args={[0.26, 0.31, 32]} />
          <meshBasicMaterial color="#facc15" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};
