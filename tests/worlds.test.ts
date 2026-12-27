import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ACTING_PRESETS, actingAt, blendPoses, crowdLayout, stageTwoShot } from "../engine/worlds/toon3d/director.ts";
import {
  evaluateMapCameraTour,
  evaluateRouteTravel,
  formatDistanceKm,
  GEO_PRESET_HUBS,
  haversineKm,
  routeHeadingDeg,
} from "../engine/worlds/maps/mapDirector.ts";
import { computeComicPanels } from "../engine/worlds/story/storyDirector.tsx";

describe("Track 4: Toon3D Director, Maps Choreography & Story Stages", () => {
  it("ACTING_PRESETS exposes 12 deterministic presets with finite poses & squash", () => {
    assert.equal(ACTING_PRESETS.length, 12);
    for (const p of ACTING_PRESETS) {
      const a = actingAt(p, 1.25, 1);
      const b = actingAt(p, 1.25, 1);
      assert.deepEqual(a, b);
      assert.ok(Number.isFinite(a.bodyBounceY));
      assert.ok(a.scaleSquash.every((v) => Number.isFinite(v) && v > 0.5 && v < 1.5));
    }
  });

  it("blendPoses smoothly interpolates pose endpoints and midpoints", () => {
    const a = { headTilt: -0.2, headNod: 0, armL: [20, 40] as [number, number] };
    const b = { headTilt: 0.2, headNod: 0.4, armL: [60, 80] as [number, number] };
    const start = blendPoses(a, b, 0);
    const mid = blendPoses(a, b, 0.5);
    const end = blendPoses(a, b, 1);
    assert.equal(start.headTilt, -0.2);
    assert.equal(end.headTilt, 0.2);
    assert.ok(Math.abs((mid.headTilt ?? 99) - 0) < 1e-6);
    assert.ok(Math.abs((mid.armL?.[1] ?? 0) - 60) < 1e-6);
  });

  it("stageTwoShot and crowdLayout produce valid 3D camera & crowd coordinates", () => {
    for (const focus of ["both", "left", "right", "overLeft", "overRight"] as const) {
      const shot = stageTwoShot([-1.2, 0, 0], [1.2, 0, 0], focus);
      assert.ok(shot.cam.fov && shot.cam.fov >= 35 && shot.cam.fov <= 50);
      assert.ok(Number.isFinite(shot.leftYaw) && Number.isFinite(shot.rightYaw));
    }
    const crowd = crowdLayout(6, [0, 0, -2], 3, 17);
    assert.equal(crowd.length, 6);
    assert.deepEqual(crowd, crowdLayout(6, [0, 0, -2], 3, 17));
  });

  it("haversineKm, formatDistanceKm, routeHeadingDeg, and 24 GEO_PRESET_HUBS are accurate", () => {
    assert.equal(Object.keys(GEO_PRESET_HUBS).length, 24);
    for (const [lon, lat] of Object.values(GEO_PRESET_HUBS)) {
      assert.ok(lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90);
    }
    const delBom = haversineKm(GEO_PRESET_HUBS.NewDelhi, GEO_PRESET_HUBS.Mumbai);
    assert.ok(delBom > 1100 && delBom < 1200, `Expected Delhi-Mumbai ~1148km, got ${delBom}`);
    const nyLon = haversineKm(GEO_PRESET_HUBS.NewYork, GEO_PRESET_HUBS.London);
    assert.ok(nyLon > 5500 && nyLon < 5650, `Expected NY-London ~5570km, got ${nyLon}`);
    assert.equal(formatDistanceKm(1420, "km"), "1,420 km");
    assert.equal(formatDistanceKm(1000, "mi"), "621 mi");

    const north = routeHeadingDeg([0, 0], [0, 10]);
    const east = routeHeadingDeg([0, 0], [10, 0]);
    assert.ok(Math.abs(north - 0) < 1e-3 || Math.abs(north - 360) < 1e-3);
    assert.ok(Math.abs(east - 90) < 1e-3);
  });

  it("evaluateMapCameraTour and evaluateRouteTravel swoop smoothly between hubs", () => {
    const stops = [
      { center: GEO_PRESET_HUBS.NewDelhi, zoom: 4, holdFrames: 20, travelFrames: 20 },
      { center: GEO_PRESET_HUBS.Tokyo, zoom: 4, holdFrames: 20 },
    ];
    const atHold = evaluateMapCameraTour(stops, 5);
    const atMid = evaluateMapCameraTour(stops, 30);
    const atEnd = evaluateMapCameraTour(stops, 50);
    assert.equal(atHold.inTransit, false);
    assert.equal(atHold.activeStopIndex, 0);
    assert.equal(atMid.inTransit, true);
    assert.ok(atMid.zoom < 4, "camera should swoop-zoom out mid-flight");
    assert.equal(atEnd.inTransit, false);
    assert.equal(atEnd.activeStopIndex, 1);

    const routeMid = evaluateRouteTravel(GEO_PRESET_HUBS.Mumbai, GEO_PRESET_HUBS.Dubai, 15, 0, 30);
    assert.ok(routeMid.progress > 0.45 && routeMid.progress < 0.55);
    assert.ok(routeMid.distanceKm > 1900 && routeMid.distanceKm < 2000);
  });

  it("computeComicPanels produces bounded [0..1] rects for all 4 comic layouts", () => {
    for (const layout of ["action3", "grid4", "tallSplit", "heroDiagonal"] as const) {
      const panels = computeComicPanels(layout);
      assert.ok(panels.length >= 2);
      for (const r of panels) {
        assert.ok(r.left >= 0 && r.top >= 0);
        assert.ok(r.width > 0 && r.height > 0);
        assert.ok(r.left + r.width <= 1.0001 && r.top + r.height <= 1.0001);
      }
    }
  });
});

import { choreographDialogue } from "../engine/worlds/toon3d/stageCraft.tsx";
import { computeGeoClusterBounds } from "../engine/worlds/maps/mapOverlays.tsx";
import { computePolaroidLayout } from "../engine/worlds/story/storyUltra.tsx";

describe("Track 4 Ultra: Dialogue Choreographer, Geo Cluster Bounds & Polaroid Layout", () => {
  it("choreographDialogue switches active speaker, listener pose, and shot-reverse-shot cam", () => {
    const turns = [
      { speaker: "A" as const, startS: 0, endS: 2, preset: "excitedPoint" as const },
      { speaker: "B" as const, startS: 2, endS: 4, preset: "thinkingChin" as const },
    ];
    const atA = choreographDialogue(turns, 1.0);
    const atB = choreographDialogue(turns, 3.0);
    const atIdle = choreographDialogue(turns, 5.0);
    assert.equal(atA.activeSpeaker, "A");
    assert.equal(atB.activeSpeaker, "B");
    assert.equal(atIdle.activeSpeaker, null);
    assert.notDeepEqual(atA.cam.pos, atB.cam.pos);
  });

  it("computeGeoClusterBounds computes exact centroid and clamped auto-zoom", () => {
    const b = computeGeoClusterBounds([GEO_PRESET_HUBS.NewDelhi, GEO_PRESET_HUBS.Mumbai, GEO_PRESET_HUBS.Kolkata]);
    assert.ok(b.center[0] > 78 && b.center[0] < 83);
    assert.ok(b.center[1] > 22 && b.center[1] < 25);
    assert.ok(b.suggestedZoom >= 1 && b.suggestedZoom <= 8);
  });

  it("computePolaroidLayout returns deterministic bounded positions and organic tilts", () => {
    const a = computePolaroidLayout(4, 23);
    const b = computePolaroidLayout(4, 23);
    assert.deepEqual(a, b);
    assert.equal(a.length, 4);
    for (const s of a) {
      assert.ok(s.leftPct > 10 && s.leftPct < 90);
      assert.ok(s.topPct > 10 && s.topPct < 90);
      assert.ok(Math.abs(s.rotateDeg) <= 10);
    }
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { computeCharacterEntrance } from "../engine/worlds/toon3d/apexStage.tsx";
import { computeRangeRings, computeTimelineEra } from "../engine/worlds/maps/mapTactical.tsx";
import { computeTerminalLines } from "../engine/worlds/story/storyApex.tsx";

const WORLDS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("Track 4 Apex: Character Entrances, Tactical Maps, Terminal & 3D Sets", () => {
  it("computeCharacterEntrance settles cleanly at u=1 for all 5 kinds and flags heroLand impact", () => {
    for (const kind of ["dropBounce", "slideLeft", "slideRight", "popScale", "heroLand"] as const) {
      const mid = computeCharacterEntrance(kind, 0.5);
      const end = computeCharacterEntrance(kind, 1);
      assert.ok(mid.scale.every((v) => Number.isFinite(v) && v > 0));
      assert.deepEqual(end, { offsetX: 0, offsetY: 0, scale: [1, 1, 1], landingImpact: false });
    }
    const impact = computeCharacterEntrance("heroLand", 0.58);
    assert.equal(impact.landingImpact, true);
  });

  it("computeRangeRings and computeTimelineEra resolve radii and milestones accurately", () => {
    const rings = computeRangeRings([500, 1000, 2000], 300);
    assert.equal(rings.length, 3);
    assert.equal(rings[0].radiusPx, 75);
    assert.equal(rings[2].radiusPx, 300);
    assert.equal(rings[2].label, "2,000 km");

    const era = computeTimelineEra(1950, 2050, 0.5, [
      { year: 1960, label: "Space Age" },
      { year: 1995, label: "Internet Era" },
      { year: 2025, label: "AI Boom" },
    ]);
    assert.equal(era.currentYear, 2000);
    assert.equal(era.activeMilestone?.label, "Internet Era");
  });

  it("computeTerminalLines reveals entries sequentially and deterministically", () => {
    const entries = [
      { text: "npm run studio", kind: "cmd" as const },
      { text: "READY", kind: "ok" as const },
    ];
    const early = computeTerminalLines(entries, 4, 2, 4);
    assert.equal(early.length, 1);
    assert.equal(early[0].complete, false);

    const late = computeTerminalLines(entries, 40, 2, 4);
    assert.equal(late.length, 2);
    assert.equal(late[0].complete, true);
    assert.equal(late[1].complete, true);
  });

  it("apexStage suppresses outlines on floors/glows in NewsroomDesk3D, CourtroomStage3D, SpaceStationDeck3D", () => {
    const src = readFileSync(path.join(WORLDS_ROOT, "engine/worlds/toon3d/apexStage.tsx"), "utf8");
    for (const name of ["NewsroomDesk3D", "CourtroomStage3D", "SpaceStationDeck3D"]) {
      const idx = src.indexOf(`export const ${name}`);
      assert.ok(idx >= 0, `missing ${name}`);
      assert.ok(src.slice(idx, idx + 1200).includes("outline: false"), `${name} must set outline: false`);
    }
  });
});
