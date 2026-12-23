import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { EFFECT_META, buildEffectFilters, detRand, resolveFx } from "../cli/fx.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "cli/index.ts");
const TSX = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "tsx.cmd" : "tsx");

describe("57 deterministic post-FX", () => {
  it("contains all 57 commercial-safe effects across 4 categories", () => {
    const entries = Object.entries(EFFECT_META);
    assert.equal(entries.length, 57);
    const counts: Record<string, number> = {};
    for (const [, [cat]] of entries) counts[cat] = (counts[cat] ?? 0) + 1;
    assert.equal(counts.camera, 11);
    assert.equal(counts.type, 12);
    assert.equal(counts.ui, 23);
    assert.equal(counts.grade, 11);
  });

  it("detRand is deterministic across calls", () => {
    assert.equal(detRand(1), detRand(1));
    assert.equal(detRand(42), detRand(42));
    assert.notEqual(detRand(1), detRand(2));
  });

  it("cli fx --dry-run validates all 57 effects with exit 0", () => {
    const r = spawnSync(TSX, [CLI, "fx", "--dry-run"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /DRY-RUN OK: validated all 57 effects/);
  });

  it("resolveFx maps clean aliases and buildEffectFilters emits non-empty chains", () => {
    assert.equal(resolveFx("toggles"), "pill-toggles");
    assert.equal(resolveFx("chat"), "messages");
    for (const name of Object.keys(EFFECT_META)) {
      const chain = buildEffectFilters({ fx: name, start: 0, end: 1.5, text: "Test" }, 1080, 1920, true);
      assert.ok(chain.length > 0, `Empty filter chain for ${name}`);
    }
  });
});
