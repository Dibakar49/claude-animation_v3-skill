import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  TECHNIQUE_CATALOG,
  computeEaseOut,
  computeOvershoot,
  computeStagger,
  computeCascade,
  computeAnticipation,
  computeSquashStretch,
  computeFollowThrough,
  computeMotionBlur,
  computeParallaxLayer,
  computeKenBurns,
  computeVertigo2D,
  computeMaskReveal,
} from "../engine/edit/principles.tsx";

describe("Universal 17 Animation, Motion Graphics & Camera Principles", () => {
  it("TECHNIQUE_CATALOG indexes all 17 core motion, camera, and editing techniques", () => {
    assert.equal(TECHNIQUE_CATALOG.length, 17);
    assert.equal(TECHNIQUE_CATALOG[0].id, 1);
    assert.equal(TECHNIQUE_CATALOG[16].id, 17);
    for (const item of TECHNIQUE_CATALOG) {
      assert.ok(item.apis.length >= 1, `Missing APIs for ${item.name}`);
    }
  });

  it("computeEaseOut decelerates smoothly and computeOvershoot exceeds 1.0 before settling", () => {
    assert.equal(computeEaseOut(0), 0);
    assert.equal(computeEaseOut(1), 1);
    assert.ok(computeEaseOut(0.5) > 0.5);
    assert.equal(computeOvershoot(0), 0);
    assert.equal(computeOvershoot(1), 1);
    assert.ok(computeOvershoot(0.65) > 1.0, "Overshoot should pass 1.0 mid-curve");
  });

  it("computeStagger and computeCascade preserve deterministic directional ordering", () => {
    const s0 = computeStagger(0, 8, 0, 4, 12);
    const s2 = computeStagger(2, 8, 0, 4, 12);
    assert.ok(s0.eased > s2.eased);
    assert.equal(s2.progress, 0);

    const cFirst = computeCascade(0, 5, 0.4, "down");
    const cLast = computeCascade(4, 5, 0.4, "down");
    assert.ok(cFirst > cLast);
    const cCenter = computeCascade(2, 5, 0.4, "centerOut");
    const cEdge = computeCascade(0, 5, 0.4, "centerOut");
    assert.ok(cCenter > cEdge);
  });

  it("computeAnticipation winds up negative before launching to 1.0", () => {
    assert.equal(computeAnticipation(0), 0);
    assert.ok(computeAnticipation(0.12) < 0, "Anticipation should pull back before launch");
    assert.equal(computeAnticipation(1), 1);
  });

  it("computeSquashStretch preserves volume (scaleX * scaleY === 1)", () => {
    const stretch = computeSquashStretch(0.9, 0);
    assert.ok(stretch.scaleY > 1 && stretch.scaleX < 1);
    assert.ok(Math.abs(stretch.scaleX * stretch.scaleY - 1) < 1e-6);

    const squash = computeSquashStretch(0, 0.8);
    assert.ok(squash.scaleY < 1 && squash.scaleX > 1);
    assert.ok(Math.abs(squash.scaleX * squash.scaleY - 1) < 1e-6);
  });

  it("computeFollowThrough and computeMotionBlur are deterministic and bounded", () => {
    assert.equal(computeFollowThrough(0.5, 1.0), 0);
    const ftEarly = Math.abs(computeFollowThrough(1.1, 1.0, 14, 6.5, 2.8));
    const ftLate = Math.abs(computeFollowThrough(2.2, 1.0, 14, 6.5, 2.8));
    assert.ok(ftEarly > ftLate, "Follow-through oscillation must decay");

    const blur = computeMotionBlur(60, 0);
    assert.ok(blur.blurX > 0 && blur.blurY === 0);
    assert.ok(blur.blurX <= 18);
  });

  it("Parallax, KenBurns, Vertigo2D, and MaskReveal compute valid bounded transforms", () => {
    const bg = computeParallaxLayer(100, 0, 0.25);
    const fg = computeParallaxLayer(100, 0, 1.4);
    assert.ok(Math.abs(fg.x) > Math.abs(bg.x));

    const kb0 = computeKenBurns(0, "zoomInCenter");
    const kb1 = computeKenBurns(1, "zoomInCenter");
    assert.ok(kb1.scale > kb0.scale);

    const v = computeVertigo2D(1, 0.35);
    assert.ok(v.bgScale > 1.3 && Math.abs(v.fgScale - 1) < 0.05);

    assert.ok(computeMaskReveal(0.5, "lineUp").startsWith("inset("));
    assert.ok(computeMaskReveal(0.5, "circle").startsWith("circle("));
    assert.ok(computeMaskReveal(0.5, "diagonal").startsWith("polygon("));
  });
});
