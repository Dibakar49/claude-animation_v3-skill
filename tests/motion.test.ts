import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeCompareWinner, computeDonutArcs } from "../engine/fx/motionCards.tsx";
import { computeBentoCells, computeGaugeAngle, computeLeaderboardRanks } from "../engine/fx/motionGraphics.tsx";
import { computeSparklinePath } from "../engine/fx/charts.tsx";

describe("Track 2: Motion Graphics & Motion Cards", () => {
  it("computeCompareWinner resolves left, right, and tie accurately", () => {
    assert.equal(computeCompareWinner({ title: "A", value: 90 }, { title: "B", value: 45 }), "left");
    assert.equal(computeCompareWinner({ title: "A", value: 20 }, { title: "B", value: 80 }), "right");
    assert.equal(computeCompareWinner({ title: "A", value: 50 }, { title: "B", value: 50 }), "tie");
  });

  it("computeDonutArcs sums fractions to 1.0 and dashLengths to full circumference", () => {
    const r = 100;
    const arcs = computeDonutArcs(
      [
        { label: "3D Toon", value: 40, color: "#38bdf8" },
        { label: "Maps", value: 35, color: "#ffd23f" },
        { label: "Story", value: 25, color: "#f97316" },
      ],
      r,
    );
    assert.equal(arcs.length, 3);
    const totalFrac = arcs.reduce((s, a) => s + a.fraction, 0);
    const totalLen = arcs.reduce((s, a) => s + a.dashLength, 0);
    assert.ok(Math.abs(totalFrac - 1.0) < 1e-6);
    assert.ok(Math.abs(totalLen - 2 * Math.PI * r) < 1e-4);
    assert.equal(arcs[0].dashOffset, 0);
    assert.ok(arcs[1].dashOffset < 0 && arcs[2].dashOffset < arcs[1].dashOffset);
  });

  it("computeLeaderboardRanks sorts descending, preserves ties, and normalizes ratios", () => {
    const ranked = computeLeaderboardRanks(
      [
        { label: "C", value: 50 },
        { label: "A", value: 100 },
        { label: "B", value: 100 },
        { label: "D", value: 25 },
      ],
      3,
    );
    assert.equal(ranked.length, 3);
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[1].rank, 1);
    assert.equal(ranked[2].rank, 3);
    assert.equal(ranked[0].ratio, 1);
    assert.equal(ranked[2].ratio, 0.5);
  });

  it("computeGaugeAngle maps min..max cleanly to -90..+90 deg with zone labels", () => {
    const low = computeGaugeAngle(0, 0, 100);
    const mid = computeGaugeAngle(50, 0, 100);
    const high = computeGaugeAngle(100, 0, 100);
    const over = computeGaugeAngle(150, 0, 100);
    assert.equal(low.angleDeg, -90);
    assert.equal(low.zoneLabel, "LOW");
    assert.equal(mid.angleDeg, 0);
    assert.equal(mid.zoneLabel, "MID");
    assert.equal(high.angleDeg, 90);
    assert.equal(high.zoneLabel, "HIGH");
    assert.equal(over.angleDeg, 90);
  });

  it("computeBentoCells produces bounded [0..1] rects for all 4 layouts", () => {
    for (const layout of ["2x2", "heroTop", "heroLeft", "tripleStack"] as const) {
      const cells = computeBentoCells(layout, 0.02);
      assert.ok(cells.length >= 3);
      for (const c of cells) {
        assert.ok(c.left >= 0 && c.top >= 0);
        assert.ok(c.width > 0 && c.height > 0);
        assert.ok(c.left + c.width <= 1.0001);
        assert.ok(c.top + c.height <= 1.0001);
      }
    }
  });

  it("computeSparklinePath builds valid SVG line/area paths and handles flat series", () => {
    const up = computeSparklinePath([10, 20, 15, 30], 400, 120, 10);
    assert.equal(up.points.length, 4);
    assert.ok(up.linePath.startsWith("M "));
    assert.ok(up.areaPath.endsWith(" Z"));
    assert.ok(up.lengthApprox > 300);
    for (let i = 1; i < up.points.length; i++) {
      assert.ok(up.points[i].x > up.points[i - 1].x);
    }

    const flat = computeSparklinePath([42, 42, 42], 300, 100, 10);
    assert.equal(flat.points.length, 3);
    assert.ok(Number.isFinite(flat.points[0].y));
  });
});

import {
  computeCardStackTransforms,
  computeMotionChoreography,
  computePollPercentages,
  computeRadarPolygon,
  computeStackedSegments,
  formatCountdownParts,
  splitOdometerDigits,
} from "../engine/fx/motionUltra.tsx";

describe("Track 2 Ultra: Odometer, Radar, Stacked, Poll, Countdown, CardStack & Choreography", () => {
  it("computeMotionChoreography schedules non-overlapping staggered slots", () => {
    const slots = computeMotionChoreography(4, 10, 6, 40);
    assert.equal(slots.length, 4);
    assert.deepEqual(slots[0], { index: 0, enterFrame: 10, exitFrame: 50 });
    assert.deepEqual(slots[3], { index: 3, enterFrame: 28, exitFrame: 68 });
  });

  it("splitOdometerDigits separates digits and punctuation cleanly", () => {
    const chars = splitOdometerDigits("$1,250%");
    assert.equal(chars.length, 7);
    assert.equal(chars[0].isDigit, false);
    assert.equal(chars[1].isDigit, true);
    assert.equal(chars[1].digitValue, 1);
    assert.equal(chars[2].isDigit, false);
    assert.equal(chars[6].char, "%");
  });

  it("computeRadarPolygon places vertices symmetrically around center within radius", () => {
    const pts = computeRadarPolygon([100, 50, 100, 0], 200, 200, 100, 100);
    assert.equal(pts.length, 4);
    assert.ok(Math.abs(pts[0].x - 200) < 1e-6 && Math.abs(pts[0].y - 100) < 1e-6);
    assert.ok(Math.abs(pts[1].x - 250) < 1e-6 && Math.abs(pts[1].y - 200) < 1e-6);
    assert.ok(Math.abs(pts[3].x - 200) < 1e-6 && Math.abs(pts[3].y - 200) < 1e-6);
  });

  it("computeStackedSegments normalizes percentages to 100%", () => {
    const segs = computeStackedSegments([
      { label: "A", value: 30, color: "#fff" },
      { label: "B", value: 70, color: "#000" },
    ]);
    const total = segs.reduce((s, d) => s + d.pct, 0);
    assert.ok(Math.abs(total - 100) < 1e-6);
    assert.equal(segs[0].pct, 30);
    assert.equal(segs[1].pct, 70);
  });

  it("computePollPercentages marks the highest vote count as winner", () => {
    const res = computePollPercentages([
      { label: "Yes", votes: 750 },
      { label: "No", votes: 250 },
    ]);
    assert.equal(res[0].isWinner, true);
    assert.equal(res[0].pct, 75);
    assert.equal(res[1].isWinner, false);
  });

  it("formatCountdownParts formats MM:SS.cc and flags urgency under threshold", () => {
    const normal = formatCountdownParts(65, 5, 5);
    assert.equal(normal.minutes, "01");
    assert.equal(normal.seconds, "00");
    assert.equal(normal.urgent, false);

    const urgent = formatCountdownParts(10, 6.5, 5);
    assert.equal(urgent.seconds, "03");
    assert.equal(urgent.centis, "50");
    assert.equal(urgent.urgent, true);

    const zero = formatCountdownParts(5, 10, 5);
    assert.equal(zero.remainingS, 0);
    assert.equal(zero.urgent, false);
  });

  it("computeCardStackTransforms positions front card at 0, swiped card left, and back cards scaled", () => {
    const t0 = computeCardStackTransforms(4, 0);
    assert.equal(t0[0].translateX, 0);
    assert.equal(t0[0].scale, 1);
    assert.ok(t0[1].scale < 1 && t0[1].translateY > 0);

    const tMid = computeCardStackTransforms(4, 0.5);
    assert.ok(tMid[0].translateX < 0 && tMid[0].opacity < 1);
  });
});
