import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { computeConfettiParticles, computeEmberParticles, computeLightningBoltPath } from "../engine/fx/vfx2d.tsx";
import { postLooks } from "../engine/fx/post3d.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("Track 3: 2D Screen VFX, 3D Atmosphere & Post3D Looks", () => {
  it("computeConfettiParticles is deterministic and falls under gravity", () => {
    const t0 = computeConfettiParticles(20, 0.05, 540, 720, 11);
    const t0b = computeConfettiParticles(20, 0.05, 540, 720, 11);
    const t1 = computeConfettiParticles(20, 1.2, 540, 720, 11);
    assert.deepEqual(t0, t0b);
    assert.equal(t0.length, 20);
    const avgY0 = t0.reduce((s, p) => s + p.y, 0) / t0.length;
    const avgY1 = t1.reduce((s, p) => s + p.y, 0) / t1.length;
    assert.ok(avgY1 > avgY0, "confetti should descend under gravity");
  });

  it("computeEmberParticles is deterministic with bounded opacity", () => {
    const a = computeEmberParticles(24, 0.5, 1080, 1920, 31);
    const b = computeEmberParticles(24, 0.5, 1080, 1920, 31);
    assert.deepEqual(a, b);
    assert.equal(a.length, 24);
    for (const p of a) {
      assert.ok(p.opacity >= 0 && p.opacity <= 1);
      assert.ok(p.radius > 0);
    }
  });

  it("computeLightningBoltPath pins exact endpoints and jitters midpoints deterministically", () => {
    const boltA = computeLightningBoltPath(500, 0, 480, 1200, 10, 60, 77);
    const boltB = computeLightningBoltPath(500, 0, 480, 1200, 10, 60, 77);
    assert.deepEqual(boltA, boltB);
    assert.equal(boltA.points.length, 11);
    assert.deepEqual(boltA.points[0], { x: 500, y: 0 });
    assert.deepEqual(boltA.points[10], { x: 480, y: 1200 });
    assert.ok(boltA.path.startsWith("M 500.0 0.0"));
  });

  it("postLooks exposes all 11 cinematic 3D looks with valid grade & bloom", () => {
    const keys = Object.keys(postLooks);
    assert.equal(keys.length, 11);
    for (const k of ["day", "night", "storm", "dawn", "interior", "goldenHour", "cyberNeon", "noir", "pastelDream", "animeAction", "documentary"] as const) {
      const look = postLooks[k];
      assert.ok(look, `missing postLook ${k}`);
      assert.ok(look.grade.contrast > 0.5 && look.bloom.radiusPx > 0);
    }
  });

  it("particles3d suppresses outlines on RainStreaks3D, SnowFall3D, Fireflies3D, EnergyArc3D, and ShockRing3D", () => {
    const src = readFileSync(path.join(ROOT, "engine/fx/particles3d.tsx"), "utf8");
    for (const name of ["RainStreaks3D", "SnowFall3D", "Fireflies3D", "EnergyArc3D", "ShockRing3D"]) {
      const idx = src.indexOf(`export const ${name}`);
      assert.ok(idx >= 0, `missing ${name}`);
      const slice = src.slice(idx, idx + 2200);
      assert.ok(slice.includes("outline: false"), `${name} must set userData={{ outline: false }}`);
    }
  });
});

import { computeSpeedTunnelRays, computeStarfieldWarp, VFX_STACK_PRESETS } from "../engine/fx/vfxUltra.tsx";

describe("Track 3 Ultra: SpeedTunnel, StarfieldWarp, VfxLayerStack & 3D Volumetric VFX", () => {
  it("computeSpeedTunnelRays is deterministic with valid radial lengths and bounded opacity", () => {
    const a = computeSpeedTunnelRays(32, 0.75, 540, 960, 1200, 2.4, 53);
    const b = computeSpeedTunnelRays(32, 0.75, 540, 960, 1200, 2.4, 53);
    assert.deepEqual(a, b);
    assert.equal(a.length, 32);
    for (const r of a) {
      assert.ok(r.opacity >= 0 && r.opacity <= 1);
      assert.ok(Math.hypot(r.x2 - r.x1, r.y2 - r.y1) > 40);
    }
  });

  it("computeStarfieldWarp is deterministic with bounded finite coordinates", () => {
    const s1 = computeStarfieldWarp(40, 1.2, 1080, 1920, 1.5, 89);
    const s2 = computeStarfieldWarp(40, 1.2, 1080, 1920, 1.5, 89);
    assert.deepEqual(s1, s2);
    assert.equal(s1.length, 40);
    for (const st of s1) {
      assert.ok(Number.isFinite(st.x1) && Number.isFinite(st.y1));
      assert.ok(st.opacity >= 0 && st.opacity <= 1);
    }
  });

  it("VFX_STACK_PRESETS exposes all 6 coordinated 2D VFX presets", () => {
    assert.equal(VFX_STACK_PRESETS.length, 6);
    assert.ok(VFX_STACK_PRESETS.includes("animeHype"));
    assert.ok(VFX_STACK_PRESETS.includes("mysteryNoir"));
  });

  it("particles3d suppresses outlines on AuroraRibbon3D, OrbitalSparks3D, and MistLayer3D", () => {
    const src = readFileSync(path.join(ROOT, "engine/fx/particles3d.tsx"), "utf8");
    for (const name of ["AuroraRibbon3D", "OrbitalSparks3D", "MistLayer3D"]) {
      const idx = src.indexOf(`export const ${name}`);
      assert.ok(idx >= 0, `missing ${name}`);
      const slice = src.slice(idx, idx + 2200);
      assert.ok(slice.includes("outline: false"), `${name} must set userData={{ outline: false }}`);
    }
  });
});
