import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validatePlan } from "../cli/plan.ts";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "cli/index.ts");
const TSX = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "tsx.cmd" : "tsx");

function runCli(args: string[]) {
  return spawnSync(TSX, [CLI, ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

describe("CLI end-to-end smoke checks", () => {
  it("preflight succeeds and reports required tools", () => {
    const r = runCli(["preflight"]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /ffmpeg|node/i);
  });

  it("plan --catalog returns valid JSON", () => {
    const r = runCli(["plan", "--catalog"]);
    assert.equal(r.status, 0, r.stderr);
    const parsed = JSON.parse(r.stdout);
    assert.ok(typeof parsed === "object" && parsed !== null);
  });

  it("audio track handles both .wav file path and directory path", () => {
    const tmp = path.join(ROOT, ".test-audio-tmp");
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    try {
      const fileOut = path.join(tmp, "custom.wav");
      const r1 = runCli(["audio", "track", fileOut]);
      assert.equal(r1.status, 0, r1.stderr);
      assert.ok(fs.existsSync(fileOut) && fs.statSync(fileOut).size > 10_000);

      const dirOut = path.join(tmp, "tdir");
      const r2 = runCli(["audio", "track", dirOut]);
      assert.equal(r2.status, 0, r2.stderr);
      const trackInDir = path.join(dirOut, "track.wav");
      assert.ok(fs.existsSync(trackInDir) && fs.statSync(trackInDir).size > 10_000);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("qa loudness reports valid integrated LUFS", () => {
    const tmp = path.join(ROOT, ".test-qa-tmp");
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    try {
      const wav = path.join(tmp, "t.wav");
      assert.equal(runCli(["audio", "track", wav]).status, 0);
      const r = runCli(["qa", "loudness", wav]);
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /integratedLufs/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("validatePlan enforces engine catalog, caption safe zones, and map-only sprites", () => {
    const ok = validatePlan({
      mode: "multi-engine-hybrid",
      duration_s: 12,
      beats: [
        { t: 0, engine: "toon:character", layout: "full", captionYPct: 0.7 },
        { t: 2, engine: "map:relief", layout: "full", captionYPct: 0.7, onMapOnly: true },
        { t: 5, engine: "story:cosmos", layout: "split", captionYPct: 0.49 },
      ],
    });
    assert.deepEqual(ok.errors, []);

    const bad = validatePlan({
      mode: "multi-engine-hybrid",
      duration_s: 10,
      beats: [
        { t: 0, engine: "map:relief", layout: "split", captionYPct: 0.7, onMapOnly: false },
      ],
    });
    assert.ok(bad.errors.length >= 2);
  });

  it("align accepts both positional audio and --audio flag with --script fallback", () => {
    const tmp = path.join(ROOT, ".test-align-tmp");
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    try {
      const wav = path.join(tmp, "vo.wav");
      const script = path.join(tmp, "script.txt");
      const outPos = path.join(tmp, "pos.json");
      const outFlag = path.join(tmp, "flag.json");
      assert.equal(runCli(["audio", "track", wav]).status, 0);
      fs.writeFileSync(script, "One unified engine renders fast", "utf8");

      const r1 = runCli(["align", wav, "--script", script, "--out", outPos]);
      assert.equal(r1.status, 0, r1.stderr);
      const r2 = runCli(["align", "--audio", wav, "--script", script, "--out", outFlag]);
      assert.equal(r2.status, 0, r2.stderr);

      const posWords = JSON.parse(fs.readFileSync(outPos, "utf8"));
      const flagWords = JSON.parse(fs.readFileSync(outFlag, "utf8"));
      assert.equal(posWords.length, 5);
      assert.deepEqual(posWords, flagWords);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("audio --vo two-pass loudnorm hits near -14 LUFS / -1.0 dBTP", () => {
    const tmp = path.join(ROOT, ".test-mix-tmp");
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    try {
      const vo = path.join(tmp, "vo.wav");
      const mastered = path.join(tmp, "master.wav");
      assert.equal(runCli(["audio", "track", vo]).status, 0);
      const rm = runCli(["audio", "--vo", vo, "--out", mastered]);
      assert.equal(rm.status, 0, rm.stderr);
      const rq = runCli(["qa", "loudness", mastered]);
      assert.equal(rq.status, 0, rq.stderr);
      const report = JSON.parse(rq.stdout) as { integratedLufs: number; truePeakDbtp: number };
      assert.ok(report.integratedLufs >= -15.5 && report.integratedLufs <= -12.5, `LUFS out of band: ${report.integratedLufs}`);
      assert.ok(report.truePeakDbtp <= -0.5, `True peak too hot: ${report.truePeakDbtp}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
