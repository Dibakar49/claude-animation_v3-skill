import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Word } from "../engine/core/types.ts";
import { dollyZoomCam, handheldBreath, orbitPushCam, poseAt } from "../engine/edit/camera.ts";
import { buildEdlXfadeGraph, EDL_XFADE_KINDS } from "../cli/edl.ts";
import { TRANSITION_PAIR_KINDS, computeCutReelLayout, computeTransitionPairState } from "../engine/edit/cuts.tsx";
import { EASING_CURVES, animateKeyframes, animateVec3Keyframes } from "../engine/edit/keyframes.ts";
import { auditPacingHealth, buildPacingPlan, computeJLCutOffsets, detectWordBeats, speedRampTime, type PacingStyle } from "../engine/edit/pacing.ts";
import { getMultiSplitRects } from "../engine/edit/split.tsx";
import { TRANSITION_KINDS, TRANSITION_PRESETS, computeTransitionStyle } from "../engine/fx/colorGrade.tsx";

describe("Track 1: 28 SceneTransition kinds & presets", () => {
  it("supports all 28 transition kinds with bounded finite transforms at entry, hold, and exit", () => {
    assert.equal(TRANSITION_KINDS.length, 28);
    for (const kind of TRANSITION_KINDS) {
      const start = computeTransitionStyle(kind, 0, 1, 0, { pushScale: 0.03, overshoot: true, frame: 0 });
      const mid = computeTransitionStyle(kind, 1, 1, 0.5, { pushScale: 0.03, overshoot: true, frame: 30 });
      const end = computeTransitionStyle(kind, 1, 0, 1, { pushScale: 0.03, overshoot: true, frame: 60 });

      for (const s of [start, mid, end]) {
        assert.ok(s.opacity >= 0 && s.opacity <= 1, `${kind} opacity out of [0,1]`);
        assert.ok(Number.isFinite(s.scale) && s.scale > 0, `${kind} invalid scale`);
        assert.ok(Number.isFinite(s.tx) && Number.isFinite(s.ty), `${kind} invalid translation`);
      }
      assert.equal(mid.opacity, 1, `${kind} should be fully opaque at hold`);
      assert.equal(mid.rotDeg, 0, `${kind} should settle rotation at hold`);
      assert.equal(mid.rotYDeg, 0, `${kind} should settle rotY at hold`);
      assert.equal(mid.tx, 0, `${kind} should settle tx at hold`);
      assert.equal(mid.ty, 0, `${kind} should settle ty at hold`);
    }
  });

  it("all 6 TRANSITION_PRESETS map to valid TransitionKind entries", () => {
    const valid = new Set<string>(TRANSITION_KINDS);
    const entries = Object.entries(TRANSITION_PRESETS);
    assert.equal(entries.length, 6);
    for (const [name, preset] of entries) {
      assert.ok(valid.has(preset.kind), `Invalid preset kind for ${name}: ${preset.kind}`);
      assert.ok(preset.inFrames > 0 && preset.overlapFrames > 0);
    }
  });

  it("iris transition respects custom focalPoint", () => {
    const s = computeTransitionStyle("iris", 0.5, 1, 0.2, { focalPoint: [0.3, 0.7] });
    assert.ok(s.clipPath?.includes("30.0% 70.0%"), `Expected focalPoint in clipPath, got ${s.clipPath}`);
  });
});

describe("Track 1: CutReel, MultiSplit2D, and pro camera curves", () => {
  it("computeCutReelLayout produces gap-free overlapping sequences with exact totalFrames", () => {
    const layout = computeCutReelLayout([
      { id: "hook", durationInFrames: 45, transition: "dissolve" },
      { id: "map", durationInFrames: 45, transition: "whipLeft", overlapFrames: 6 },
      { id: "split", durationInFrames: 60, transition: "zoomThrough", overlapFrames: 5 },
      { id: "payoff", durationInFrames: 30, transition: "spinWhip", overlapFrames: 4 },
    ]);
    assert.equal(layout.totalFrames, 180);
    assert.equal(layout.clips.length, 4);
    assert.equal(layout.clips[0].from, 0);
    assert.equal(layout.clips[1].from, 45 - 6);
    assert.equal(layout.clips[2].from, 90 - 5);
    assert.equal(layout.clips[3].from, 150 - 4);
    for (let i = 0; i < layout.clips.length - 1; i++) {
      const endA = layout.clips[i].from + layout.clips[i].durationInFrames;
      assert.ok(endA > layout.clips[i + 1].from, `Gap detected between clip ${i} and ${i + 1}`);
    }
  });

  it("getMultiSplitRects returns valid layouts for all 6 multi-split presets", () => {
    assert.equal(getMultiSplitRects("stack3").length, 3);
    assert.equal(getMultiSplitRects("grid2x2").length, 4);
    assert.equal(getMultiSplitRects("pip").length, 2);
    assert.equal(getMultiSplitRects("lShape").length, 3);
    assert.equal(getMultiSplitRects("split60_40").length, 2);
    assert.equal(getMultiSplitRects("split35_65").length, 2);
  });

  it("dollyZoomCam preserves Hitchcock tan(fov/2) * distance invariant", () => {
    const from: [number, number, number] = [0, 1.5, 4.0];
    const subject: [number, number, number] = [0, 1.5, 0];
    const c0 = dollyZoomCam(from, subject, 40, 72, 0, 0.5);
    const c1 = dollyZoomCam(from, subject, 40, 72, 1, 0.5);
    const d0 = Math.hypot(c0.pos[0] - subject[0], c0.pos[1] - subject[1], c0.pos[2] - subject[2]);
    const d1 = Math.hypot(c1.pos[0] - subject[0], c1.pos[1] - subject[1], c1.pos[2] - subject[2]);
    const h0 = Math.tan(((c0.fov * 0.5) * Math.PI) / 180) * d0;
    const h1 = Math.tan(((c1.fov * 0.5) * Math.PI) / 180) * d1;
    assert.ok(Math.abs(h0 - h1) < 1e-4, `Subject screen height drifted: ${h0} vs ${h1}`);
    assert.ok(d1 < d0, "Widening FOV must dolly camera closer");
  });

  it("handheldBreath, orbitPushCam, and poseAt DOLLY_ZOOM/CRASH_ZOOM are deterministic", () => {
    const base = { pos: [0, 1.6, 3.6] as [number, number, number], look: [0, 1.3, 0] as [number, number, number], fov: 46, roll: 0 };
    assert.deepEqual(handheldBreath(base, 1.25, 1), handheldBreath(base, 1.25, 1));
    assert.notDeepEqual(handheldBreath(base, 1.25, 1), handheldBreath(base, 2.0, 1));

    const o0 = orbitPushCam([0, 1.3, 0], 4.0, 0.4, -20, 20, 0.25, 0);
    const o1 = orbitPushCam([0, 1.3, 0], 4.0, 0.4, -20, 20, 0.25, 1);
    const r0 = Math.hypot(o0.pos[0], o0.pos[2]);
    const r1 = Math.hypot(o1.pos[0], o1.pos[2]);
    assert.ok(r1 < r0, "orbitPushCam should move closer as u -> 1");

    const dz = poseAt(base, [{ t: 0, dur: 1, move: "DOLLY_ZOOM" }], 0, 0.5);
    assert.ok(dz.fov > base.fov, "DOLLY_ZOOM should widen FOV by default");
    const cz = poseAt(base, [{ t: 0, dur: 0.2, move: "CRASH_ZOOM" }], 0, 0.2);
    assert.ok(cz.fov < base.fov, "CRASH_ZOOM should tighten FOV rapidly");
  });
});

describe("Track 1: VO-driven pacing, J/L-cuts, and speed ramping", () => {
  const sampleWords: Word[] = [
    ["Stop", 0.0, 0.3],
    ["everything!", 0.3, 0.8],
    ["Over", 1.2, 1.5],
    ["57", 1.5, 1.9],
    ["effects", 1.9, 2.4],
    ["run", 2.4, 2.7],
    ["deterministically.", 2.7, 3.4],
    ["Watch", 3.9, 4.3],
    ["this", 4.3, 4.6],
    ["100%", 4.6, 5.1],
    ["BOOM!", 5.5, 6.0],
  ];

  it("detectWordBeats captures emphasis, numbers, and pauses deterministically", () => {
    const beats = detectWordBeats(sampleWords, 30);
    assert.ok(beats.length >= 3);
    assert.ok(beats.some((b) => b.reason === "emphasis"));
    assert.ok(beats.some((b) => b.reason === "number"));
    assert.deepEqual(beats, detectWordBeats(sampleWords, 30));
  });

  it("buildPacingPlan generates complete gapless segments for all 4 styles", () => {
    const styles: PacingStyle[] = ["viralFast", "documentary", "animeImpact", "explainerClean"];
    for (const style of styles) {
      const plan = buildPacingPlan(sampleWords, 12.0, 30, style);
      assert.equal(plan.totalFrames, 360);
      assert.ok(plan.segments.length >= 2);
      assert.equal(plan.segments[0].startFrame, 0);
      assert.equal(plan.segments[plan.segments.length - 1].endFrame, 360);
      for (let i = 0; i < plan.segments.length - 1; i++) {
        assert.equal(plan.segments[i].endFrame, plan.segments[i + 1].startFrame);
      }
    }
    const anime = buildPacingPlan(sampleWords, 12.0, 30, "animeImpact");
    assert.ok(anime.impactFrames.length >= 1, "animeImpact should schedule ImpactFreeze frames on emphasis words");
  });

  it("computeJLCutOffsets shifts audio lead/trail cleanly without negative frame start", () => {
    const slots = computeJLCutOffsets(
      [
        { id: "a", durationInFrames: 60 },
        { id: "b", durationInFrames: 60 },
        { id: "c", durationInFrames: 60 },
      ],
      30,
      200,
      150,
    );
    assert.equal(slots[0].audioFrom, 0);
    assert.ok(slots[0].audioDuration > slots[0].videoDuration, "First clip L-cut should trail audio");
    assert.ok(slots[1].audioFrom < slots[1].videoFrom, "Middle clip J-cut should lead audio");
    assert.ok(slots[2].audioFrom < slots[2].videoFrom, "Last clip J-cut should lead audio");
  });

  it("speedRampTime slows down and speeds up monotonically", () => {
    const normal = speedRampTime(60, 30, []);
    const slowMo = speedRampTime(60, 30, [{ fromFrame: 15, toFrame: 45, speed: 0.25 }]);
    const fastFwd = speedRampTime(60, 30, [{ fromFrame: 15, toFrame: 45, speed: 2.5 }]);
    assert.ok(Math.abs(normal - 2.0) < 1e-6);
    assert.ok(slowMo < normal - 0.5, `Expected slowMo < normal, got ${slowMo}`);
    assert.ok(fastFwd > normal + 1.0, `Expected fastFwd > normal, got ${fastFwd}`);
    // Strictly monotonic
    let prev = -1;
    for (let f = 0; f <= 60; f++) {
      const cur = speedRampTime(f, 30, [{ fromFrame: 15, toFrame: 45, speed: 0.25 }]);
      assert.ok(cur > prev, `Non-monotonic at frame ${f}`);
      prev = cur;
    }
  });
});

describe("Track 1 Apex: TransitionPair, Keyframes, Retention Audit, and EDL xfade", () => {
  it("supports all 11 dual-clip TransitionPair kinds cleanly from u=0 to u=1", () => {
    assert.equal(TRANSITION_PAIR_KINDS.length, 11);
    for (const kind of TRANSITION_PAIR_KINDS) {
      const a = computeTransitionPairState(kind, 0);
      const mid = computeTransitionPairState(kind, 0.5);
      const b = computeTransitionPairState(kind, 1);
      assert.ok(a.out.opacity >= 0 && a.out.opacity <= 1);
      assert.ok(mid.inc.opacity >= 0 && mid.inc.opacity <= 1);
      assert.equal(b.inc.opacity, 1, `${kind} incoming should be fully visible at u=1`);
      assert.equal(b.inc.txPct, 0, `${kind} incoming txPct should settle to 0`);
      assert.equal(b.inc.tyPct, 0, `${kind} incoming tyPct should settle to 0`);
      assert.equal(b.inc.rotYDeg, 0, `${kind} incoming rotYDeg should settle to 0`);
    }
  });

  it("EASING_CURVES (14 curves), animateKeyframes, and animateVec3Keyframes (Catmull-Rom) are exact at endpoints", () => {
    assert.equal(Object.keys(EASING_CURVES).length, 14);
    for (const [name, fn] of Object.entries(EASING_CURVES)) {
      assert.equal(fn(0), 0, `${name}(0) must be 0`);
      assert.equal(fn(1), 1, `${name}(1) must be 1`);
    }
    const v0 = animateKeyframes(0, [{ frame: 0, value: 1, ease: "outExpo" }, { frame: 30, value: 2 }]);
    const vMid = animateKeyframes(15, [{ frame: 0, value: 1, ease: "outExpo" }, { frame: 30, value: 2 }]);
    const v1 = animateKeyframes(30, [{ frame: 0, value: 1, ease: "outExpo" }, { frame: 30, value: 2 }]);
    assert.equal(v0, 1);
    assert.ok(vMid > 1.5 && vMid < 2);
    assert.equal(v1, 2);

    const camKeys = [
      { frame: 0, value: [0, 1.5, 4] as [number, number, number] },
      { frame: 30, value: [2, 1.8, 3] as [number, number, number] },
      { frame: 60, value: [0, 1.4, 2] as [number, number, number] },
    ];
    assert.deepEqual(animateVec3Keyframes(0, camKeys, true), [0, 1.5, 4]);
    assert.deepEqual(animateVec3Keyframes(60, camKeys, true), [0, 1.4, 2]);
    const midV3 = animateVec3Keyframes(30, camKeys, true);
    assert.ok(Math.abs(midV3[0] - 2) < 1e-6 && Math.abs(midV3[1] - 1.8) < 1e-6);
  });

  it("auditPacingHealth flags slow hooks, dead zones, and transition fatigue", () => {
    const badPlan = {
      style: "viralFast" as const,
      fps: 30,
      totalFrames: 450,
      beats: [],
      jumpCutFrames: [],
      impactFrames: [],
      pulseFrames: [],
      segments: [
        { index: 0, startFrame: 0, endFrame: 150, durationInFrames: 150, transition: "dissolve" as const, jumpCutBeats: [], impactFrames: [], pulseFrames: [] },
        { index: 1, startFrame: 150, endFrame: 300, durationInFrames: 150, transition: "dissolve" as const, jumpCutBeats: [], impactFrames: [], pulseFrames: [] },
        { index: 2, startFrame: 300, endFrame: 450, durationInFrames: 150, transition: "dissolve" as const, jumpCutBeats: [], impactFrames: [], pulseFrames: [] },
      ],
    };
    const report = auditPacingHealth(badPlan);
    assert.equal(report.passed, false);
    assert.ok(report.warnings.length >= 3);
  });

  it("buildEdlXfadeGraph generates valid FFmpeg xfade + acrossfade chains across 12 kinds", () => {
    assert.equal(EDL_XFADE_KINDS.length, 12);
    const g = buildEdlXfadeGraph([3.0, 4.0, 2.5], [undefined, { kind: "wipeleft", durationS: 0.4 }, { kind: "dissolve", durationS: 0.3 }]);
    assert.ok(g.filterComplex.includes("xfade=transition=wipeleft"));
    assert.ok(g.filterComplex.includes("xfade=transition=dissolve"));
    assert.ok(g.filterComplex.includes("acrossfade="));
    assert.ok(Math.abs(g.totalDurationS - (3.0 + 4.0 + 2.5 - 0.4 - 0.3)) < 1e-6);
  });
});
