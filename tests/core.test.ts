import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
import { geoArea, geoInterpolate } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { mouthAt, mouthSampleAt } from "../engine/core/lipsync.ts";
import { moodOf } from "../engine/core/moods.ts";
import { h1, hash, hashStr, mulberry } from "../engine/core/random.ts";
import { aim, aimSplit } from "../engine/edit/camera.ts";
import type { Word } from "../engine/core/types.ts";

describe("core determinism", () => {
  it("mulberry produces identical sequences for the same seed", () => {
    const a = mulberry(42);
    const b = mulberry(42);
    for (let i = 0; i < 10; i++) {
      assert.equal(a(), b());
    }
    assert.notEqual(mulberry(1)(), mulberry(2)());
  });

  it("hash helpers are pure and bounded in [0, 1)", () => {
    assert.equal(hash(7), hash(7));
    assert.equal(hashStr("v3"), hashStr("v3"));
    assert.equal(h1(13), h1(13));
    assert.ok(h1(99) >= 0 && h1(99) < 1);
  });

  it("engine/ contains zero nondeterministic runtime calls", () => {
    const engineDir = path.resolve(TEST_DIR, "../engine");
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(e.name)) files.push(full);
      }
    };
    walk(engineDir);
    assert.ok(files.length >= 25);
    const bad: string[] = [];
    for (const f of files) {
      const lines = fs.readFileSync(f, "utf8").split("\n");
      lines.forEach((ln, idx) => {
        const stripped = ln.replace(/\/\/.*$/, "");
        if (/\b(Math\.random|Date\.now|performance\.now)\s*\(|new\s+Date\s*\(/.test(stripped)) {
          bad.push(`${path.relative(engineDir, f)}:${idx + 1}: ${ln.trim()}`);
        }
      });
    }
    assert.deepEqual(bad, []);
  });
});

describe("lipsync, captions, camera, and geo", () => {
  const words: Word[] = [
    ["hello", 0.0, 0.5],
    ["world", 0.5, 1.0],
    ["video", 1.2, 1.8],
  ];

  it("mouthSampleAt and mouthAt track active speech and silence", () => {
    const idle = mouthSampleAt(words, 1.1);
    assert.equal(idle.speaking, false);
    assert.equal(mouthAt(words, 1.1, "smile"), "smile");
    const active = mouthSampleAt(words, 0.25);
    assert.equal(active.speaking, true);
    assert.ok(active.open > 0);
    assert.notEqual(mouthAt(words, 0.25, "flat"), "flat");
  });

  it("world.topojson per-ring winding normalizes all 232 countries below 2.0 sr", () => {
    const p = path.resolve(TEST_DIR, "../assets/data/world.topojson");
    const topo = JSON.parse(fs.readFileSync(p, "utf8")) as Topology;
    const fc = feature(topo, topo.objects.countries as GeometryCollection);
    assert.ok("features" in fc);
    assert.equal(fc.features.length, 232);
    const fixRing = (ring: number[][], isHole: boolean) => {
      const a = geoArea({ type: "Polygon", coordinates: [ring] });
      return (a > 2 * Math.PI) === isHole ? ring : [...ring].reverse();
    };
    for (const f of fc.features) {
      if (f.geometry?.type !== "Polygon" && f.geometry?.type !== "MultiPolygon") continue;
      const fixed =
        f.geometry.type === "Polygon"
          ? { ...f, geometry: { ...f.geometry, coordinates: f.geometry.coordinates.map((r, ri) => fixRing(r, ri > 0)) } }
          : { ...f, geometry: { ...f.geometry, coordinates: f.geometry.coordinates.map((poly) => poly.map((r, ri) => fixRing(r, ri > 0))) } };
      assert.ok(geoArea(fixed) < 2.0, `Unexpected area for ${String((f.properties as { name?: string })?.name)}`);
    }
  });

  it("aimSplit defaults face offset to 0.22 for split-screen lower half", () => {
    const s = aimSplit([2.2, 1.7, 3.3], [0, 1.35, 0], 48);
    const explicit = aim([2.2, 1.7, 3.3], [0, 1.35, 0], 48, 0.22);
    assert.deepEqual(s, explicit);
  });

  it("world.topojson decodes cleanly with 232 named countries", () => {
    const p = path.resolve(TEST_DIR, "../assets/data/world.topojson");
    const topo = JSON.parse(fs.readFileSync(p, "utf8")) as Topology;
    const fc = feature(topo, topo.objects.countries as GeometryCollection);
    assert.ok("features" in fc);
    assert.equal(fc.features.length, 232);
    const names = new Set(fc.features.map((f) => String((f.properties as { name?: string })?.name ?? "")));
    assert.ok(names.has("India"));
    assert.ok(names.has("France"));
    assert.ok(names.has("United States of America"));
  });

  it("Map2D uses spherical geoInterpolate curving north of linear midpoint", () => {
    const mapSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/maps/Map2D.tsx"), "utf8");
    assert.ok(mapSrc.includes("geoInterpolate("), "Map2D must use d3-geo geoInterpolate");
    const mid = geoInterpolate([77.2, 28.6], [2.35, 48.85])(0.5);
    const linearLat = (28.6 + 48.85) / 2;
    assert.ok(mid[1] > linearLat + 3.0, `Expected northern great-circle arc (${mid[1]} > ${linearLat})`);
  });

  it("colorGrade defines 16 presets and moodOf resolves morning alias", () => {
    const cgSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/fx/colorGrade.tsx"), "utf8");
    for (const id of [
      "cinemaWarm",
      "tealOrange",
      "noirMoody",
      "goldenHour",
      "crispStudio",
      "neonNight",
      "pastelEditorial",
      "archiveSepia",
      "vibrantPop",
      "coolDoc",
      "cleanNeutral",
      "highContrast",
      "blockbuster",
      "kodakPortra",
      "midnightBlue",
      "matteFilm",
    ]) {
      assert.ok(cgSrc.includes(`${id}: {`), `Missing grade preset ${id}`);
    }
    assert.ok(cgSrc.includes("export const LetterboxBars"));
    assert.ok(cgSrc.includes("export const BeatFlash"));
    assert.ok(cgSrc.includes("export const SpeedLines"));
    assert.equal(moodOf("morning").note, "golden hour");
  });

  it("ReliefPlate uses harmonic contour paths and particles3d suppresses smoke/shaft outlines", () => {
    const relSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/maps/ReliefPlate.tsx"), "utf8");
    assert.ok(relSrc.includes("function contourPath("));
    assert.ok(relSrc.includes("sonar"));
    assert.ok(relSrc.includes("BAND_COLORS"));
    const p3dSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/fx/particles3d.tsx"), "utf8");
    assert.ok(p3dSrc.includes("export const SunShafts"));
    assert.ok(p3dSrc.includes("export const GroundGlow"));
    assert.ok(p3dSrc.includes("userData={{ outline: false }}"));
  });

  it("India crown geometry reaches >=37N and filters Siachen Glacier polygon", () => {
    const mapSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/maps/Map2D.tsx"), "utf8");
    const m = mapSrc.match(/export const INDIA_CROWN_RING:[^=]*=\s*(\[[\s\S]*?\]);/);
    assert.ok(m, "Map2D must export INDIA_CROWN_RING");
    const pts = [...m[1].matchAll(/\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\]/g)].map((r) => [Number(r[1]), Number(r[2])]);
    assert.ok(pts.length >= 25, `Expected dense crown ring, got ${pts.length}`);
    const maxLat = Math.max(...pts.map((p) => p[1]));
    assert.ok(maxLat >= 37.0, `Expected India crown >= 37.0N, got ${maxLat}`);
    assert.ok(mapSrc.includes("Siachen Glacier"), "normalizeFeatures must filter out separate Siachen Glacier");
    assert.ok(mapSrc.includes("buildIndiaCrownFeature"));
    assert.ok(mapSrc.includes("buildIndiaCrownOuterLine"));
    const globeSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/maps/Globe3D.tsx"), "utf8");
    assert.ok(globeSrc.includes("buildIndiaCrownFeature"));
  });

  it("rebuilt engines include procedural detail layers", () => {
    const citySrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/maps/CityRoute3D.tsx"), "utf8");
    assert.ok(citySrc.includes("createFacadeTextures"));
    assert.ok(citySrc.includes("emissiveMap"));
    const plSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/story/PixelAndLowpoly.tsx"), "utf8");
    assert.ok(plSrc.includes("buildSculptedTerrain"));
    assert.ok(plSrc.includes("steppedRidgePath"));
    assert.ok(plSrc.includes("PixelPine"));
    const cosSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/worlds/story/CosmosAndCards.tsx"), "utf8");
    assert.ok(cosSrc.includes("Cassini") || cosSrc.includes("ringOuter") || cosSrc.includes("meta"));
    const chSrc = fs.readFileSync(path.resolve(TEST_DIR, "../engine/fx/charts.tsx"), "utf8");
    assert.ok(chSrc.includes("smoothSplinePath"));
    assert.ok(chSrc.includes("spark"));
  });

  it("package scripts, CLI, and tests stay compatible with Node 18/20/22+ via tsx", () => {
    const pkg = fs.readFileSync(path.resolve(TEST_DIR, "../package.json"), "utf8");
    const tpkg = fs.readFileSync(path.resolve(TEST_DIR, "../templates/package.json"), "utf8");
    assert.ok(!pkg.includes("--experimental-strip-types"), "package.json must use tsx instead of --experimental-strip-types");
    assert.ok(!tpkg.includes("--experimental-strip-types"), "templates/package.json must use tsx instead of --experimental-strip-types");
    assert.ok(pkg.includes('"tsx"'), "package.json must declare tsx dependency");
    assert.ok(tpkg.includes('"tsx"'), "templates/package.json must declare tsx dependency");
    assert.ok(tpkg.includes('"node": ">=18"'), "templates/package.json must declare Node >=18 engines");
    const rcfg = fs.readFileSync(path.resolve(TEST_DIR, "../templates/remotion.config.ts"), "utf8");
    assert.ok(!rcfg.includes("import.meta.url"), "remotion.config.ts must not use import.meta.url (Remotion bundles config as CJS)");
    assert.ok(!rcfg.includes("__dirname"), "remotion.config.ts must not rely on __dirname (points inside node_modules/@remotion)");
    assert.ok(rcfg.includes("process.cwd()"), "remotion.config.ts must resolve @studio/engine upward from process.cwd()");
    assert.ok(rcfg.includes("current.context"), "remotion.config.ts must also inspect webpack current.context");
    const ttsconfig = fs.readFileSync(path.resolve(TEST_DIR, "../templates/tsconfig.json"), "utf8");
    assert.ok(ttsconfig.includes('"@studio/engine"'), "templates/tsconfig.json must map @studio/engine");
    for (const demo of ["../templates/src/DemoToon.tsx", "../templates/src/DemoHybrid.tsx"]) {
      const dsrc = fs.readFileSync(path.resolve(TEST_DIR, demo), "utf8");
      assert.ok(dsrc.includes('from "@studio/engine"'), `${demo} must import from @studio/engine`);
      assert.ok(!/(Math\.random|Date\.now|performance\.now)\s*\(|new\s+Date\s*\(/.test(dsrc), `${demo} must stay 100% deterministic`);
    }
    for (const rel of ["../cli/fx.ts", "../tests/cli.test.ts", "../tests/fx.test.ts"]) {
      const src = fs.readFileSync(path.resolve(TEST_DIR, rel), "utf8");
      assert.ok(!src.includes("import.meta.dirname"), `${rel} must use fileURLToPath(import.meta.url) for Node 18/20`);
    }
    const selfSrc = fs.readFileSync(path.resolve(TEST_DIR, "core.test.ts"), "utf8");
    assert.ok(!/path\.resolve\(\s*import\.meta\.dirname/.test(selfSrc), "core.test.ts must use TEST_DIR instead of import.meta.dirname");
  });
});
