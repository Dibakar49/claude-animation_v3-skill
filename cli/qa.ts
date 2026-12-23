import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export interface FlickerReport {
  frames: number;
  spikes: number[];
  stridePattern: { k: number; residue: number; hits: number } | null;
  topOdd: Array<{ frame: number; timeS: number; score: number }>;
}

export interface PacingReport {
  frames: number;
  duration_s: number;
  beats: number;
  beats_per_min: number;
  beats_per_10s: number[];
  frac_still: number;
  frac_fast: number;
  hard_cuts: number;
  cut_times_s: number[];
  L_mean: number;
  L_p5: number;
  L_p95: number;
}

export interface LoudnessReport {
  integratedLufs: number | null;
  truePeakDbtp: number | null;
}

export interface ScanReport {
  width: number;
  height: number;
  fps: number;
  frames: number;
  seconds: number;
  mean_luma: number;
  mean_channel_range: number;
  visual_change_candidates_s: number[];
  per_second: Array<{ change: number; luma: number; contrast: number; channel_range: number }>;
  audio_rms_dbfs_100ms: number[];
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function srgbToLstar(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const f = y > 216 / 24389 ? Math.cbrt(y) : (24389 / 27 * y + 16) / 116;
  return 116 * f - 16;
}

/** 4x3 luma grid one-frame spike + stride 2..16 broken-tab test. */
export function checkFlicker(videoPath: string, threshold = 4.0, fps = 30, top = 10): FlickerReport {
  const W = 64;
  const H = 36;
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", videoPath, "-vf", `scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], {
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(`ffmpeg failed reading ${videoPath}: ${r.stderr?.toString() ?? ""}`);
  const buf = r.stdout as Buffer;
  const frameSize = W * H;
  const nFrames = Math.floor(buf.length / frameSize);
  const grid: Float32Array[] = [];
  const tw = W / 4;
  const th = H / 3;
  for (let f = 0; f < nFrames; f++) {
    const tiles = new Float32Array(12);
    const base = f * frameSize;
    for (let ty = 0; ty < 3; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        let sum = 0;
        for (let y = 0; y < th; y++) {
          const row = base + (ty * th + y) * W + tx * tw;
          for (let x = 0; x < tw; x++) sum += buf[row + x];
        }
        tiles[ty * 4 + tx] = sum / (tw * th);
      }
    }
    grid.push(tiles);
  }

  const spikes: number[] = [];
  const odd: Array<{ frame: number; timeS: number; score: number }> = [];
  for (let i = 1; i < nFrames - 1; i++) {
    let hit = false;
    let maxScore = 0;
    for (let c = 0; c < 12; c++) {
      const a = grid[i - 1][c];
      const b = grid[i][c];
      const d = grid[i + 1][c];
      const sp = Math.min(Math.abs(b - a), Math.abs(b - d));
      const cons = Math.abs(a - d);
      if (sp > threshold && cons < sp * 0.35) hit = true;
      const sc = sp - 0.5 * cons;
      if (sc > maxScore) maxScore = sc;
    }
    if (hit) spikes.push(i);
    odd.push({ frame: i + 1, timeS: Number(((i + 1) / fps).toFixed(2)), score: Number(maxScore.toFixed(1)) });
  }

  let best: { k: number; residue: number; hits: number } | null = null;
  for (let k = 2; k <= 16; k++) {
    const cnt = new Array<number>(k).fill(0);
    for (const f of spikes) cnt[f % k] += 1;
    let res = 0;
    for (let rIdx = 1; rIdx < k; rIdx++) if (cnt[rIdx] > cnt[res]) res = rIdx;
    const framesOnRes = Math.floor((nFrames - res + k - 1) / k);
    const otherAvg = (spikes.length - cnt[res]) / Math.max(1, k - 1);
    if (cnt[res] >= 5 && cnt[res] >= Math.sqrt(Math.max(1, framesOnRes)) && cnt[res] > 2.5 * otherAvg) {
      if (!best || cnt[res] > best.hits) best = { k, residue: res, hits: cnt[res] };
    }
  }

  odd.sort((a, b) => b.score - a.score);
  return { frames: nFrames, spikes, stridePattern: best, topOdd: odd.slice(0, top) };
}

/** Pacing & CIE L* brightness metrics across decoded frames. */
export function analyzePacing(videoPath: string, size = "180x320", fps = 30): PacingReport {
  const [w, h] = size.toLowerCase().split("x").map(Number);
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", videoPath, "-vf", `scale=${w}:${h}`, "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], {
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(`ffmpeg failed reading ${videoPath}`);
  const buf = r.stdout as Buffer;
  const frameBytes = w * h * 3;
  const n = Math.floor(buf.length / frameBytes);
  const dur = n / fps;

  // Subsampled luma every 4th pixel
  const gw = Math.ceil(w / 4);
  const gh = Math.ceil(h / 4);
  const gray: Float32Array[] = [];
  const L: number[] = [];
  for (let i = 0; i < n; i++) {
    const base = i * frameBytes;
    const g = new Float32Array(gw * gh);
    let gi = 0;
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const o = base + (y * w + x) * 3;
        g[gi++] = 0.299 * buf[o] + 0.587 * buf[o + 1] + 0.114 * buf[o + 2];
      }
    }
    gray.push(g);
    let lSum = 0;
    let lCnt = 0;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const o = base + (y * w + x) * 3;
        lSum += srgbToLstar(buf[o], buf[o + 1], buf[o + 2]);
        lCnt += 1;
      }
    }
    L.push(lSum / Math.max(1, lCnt));
  }

  const BEAT_K = 10;
  const d = new Float32Array(n);
  for (let i = BEAT_K; i < n; i++) {
    const a = gray[i];
    const b = gray[i - BEAT_K];
    let diff = 0;
    for (let j = 0; j < a.length; j++) diff += Math.abs(a[j] - b[j]);
    d[i] = diff / Math.max(1, a.length);
  }
  const ds = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = -2; k <= 2; k++) {
      const idx = i + k;
      if (idx >= 0 && idx < n) s += d[idx];
    }
    ds[i] = s / 5;
  }

  const peaks: number[] = [];
  for (let i = 1; i < n - 1; i++) {
    if (ds[i] >= ds[i - 1] && ds[i] > ds[i + 1] && ds[i] > 20) peaks.push(i);
  }
  const sel: number[] = [];
  for (const p of peaks.sort((a, b) => ds[b] - ds[a])) {
    if (sel.every((q) => Math.abs(p - q) >= 12)) sel.push(p);
  }
  const beats = sel.map((p) => Math.max(0, p - Math.floor(BEAT_K / 2))).sort((a, b) => a - b);

  const scProc = spawnSync("ffmpeg", ["-hide_banner", "-i", videoPath, "-vf", "select='gte(scene,0)',metadata=print", "-f", "null", "-"], { encoding: "utf8" });
  const scMatches = [...(scProc.stderr ?? "").matchAll(/lavfi\.scene_score=([0-9.]+)/g)].map((m) => Number(m[1]));
  const cuts: number[] = [];
  for (let i = 1; i < Math.min(n, scMatches.length); i++) {
    if (scMatches[i] > 0.3) cuts.push(i);
  }

  const activeLen = Math.max(1, n - BEAT_K);
  let stillCnt = 0;
  let fastCnt = 0;
  for (let i = BEAT_K; i < n; i++) {
    if (ds[i] < 8) stillCnt += 1;
    if (ds[i] > 35) fastCnt += 1;
  }
  const per10 = Array.from({ length: Math.max(1, Math.ceil(dur / 10)) }, (_, k) => beats.filter((b) => b / fps >= k * 10 && b / fps < (k + 1) * 10).length);
  const lMean = L.reduce((a, b) => a + b, 0) / Math.max(1, L.length);
  return {
    frames: n,
    duration_s: Number(dur.toFixed(2)),
    beats: beats.length,
    beats_per_min: Number(((beats.length / Math.max(0.1, dur)) * 60).toFixed(1)),
    beats_per_10s: per10,
    frac_still: Number((stillCnt / activeLen).toFixed(3)),
    frac_fast: Number((fastCnt / activeLen).toFixed(3)),
    hard_cuts: cuts.length,
    cut_times_s: cuts.map((c) => Number((c / fps).toFixed(2))),
    L_mean: Number(lMean.toFixed(1)),
    L_p5: Number(percentile(L, 5).toFixed(1)),
    L_p95: Number(percentile(L, 95).toFixed(1)),
  };
}

export function measureLoudness(videoPath: string): LoudnessReport {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", videoPath, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const err = r.stderr ?? "";
  const iMatch = /I:\s+(-?[0-9.]+)\s+LUFS/.exec(err.slice(err.lastIndexOf("Summary:")));
  const tpMatch = /Peak:\s+(-?[0-9.]+)\s+dBFS/.exec(err.slice(err.lastIndexOf("Summary:")));
  return {
    integratedLufs: iMatch ? Number(iMatch[1]) : null,
    truePeakDbtp: tpMatch ? Number(tpMatch[1]) : null,
  };
}

export function buildContactSheet(videoPath: string, outJpg: string, fps = 2, cols = 8, rows = 8): string {
  fs.mkdirSync(path.dirname(path.resolve(outJpg)), { recursive: true });
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", videoPath, "-vf", `fps=${fps},scale=160:-1,tile=${cols}x${rows}:padding=2`, "-frames:v", "1", outJpg], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`contact sheet failed: ${r.stderr}`);
  return outJpg;
}

/** Scan every decoded frame (72x128 area) and 100ms mono audio RMS envelope. */
export function scanReference(videoPath: string): ScanReport {
  const probe = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "stream=codec_type,width,height,avg_frame_rate", "-of", "json", videoPath],
    { encoding: "utf8" },
  );
  if (probe.status !== 0) throw new Error(`ffprobe failed for ${videoPath}: ${probe.stderr}`);
  const meta = (JSON.parse(probe.stdout) as { streams: Array<{ codec_type: string; width?: number; height?: number; avg_frame_rate?: string }> }).streams;
  const video = meta.find((s) => s.codec_type === "video");
  if (!video || !video.width || !video.height || !video.avg_frame_rate) {
    throw new Error(`No video stream found in ${videoPath}`);
  }
  const [rn, rd] = video.avg_frame_rate.split("/").map(Number);
  const fps = rd ? rn / rd : rn;

  const W = 72;
  const H = 128;
  const pxCount = W * H;
  const frameBytes = pxCount * 3;
  const vr = spawnSync(
    "ffmpeg",
    ["-nostdin", "-v", "error", "-xerror", "-i", videoPath, "-map", "0:v:0", "-vf", `scale=${W}:${H}:flags=area`, "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
    { maxBuffer: 256 * 1024 * 1024 },
  );
  if (vr.status !== 0) throw new Error(`decode failed for ${videoPath}: ${vr.stderr?.toString() ?? ""}`);
  const buf = vr.stdout as Buffer;
  const nFrames = Math.floor(buf.length / frameBytes);
  if (nFrames === 0) throw new Error("no video frames");

  const stats: Array<[number, number, number, number]> = [];
  let prev = new Float32Array(pxCount);
  let hasPrev = false;
  for (let f = 0; f < nFrames; f++) {
    const base = f * frameBytes;
    const yArr = new Float32Array(pxCount);
    let ySum = 0;
    let deltaSum = 0;
    let rangeSum = 0;
    for (let i = 0; i < pxCount; i++) {
      const o = base + i * 3;
      const r = buf[o];
      const g = buf[o + 1];
      const b = buf[o + 2];
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      yArr[i] = y;
      ySum += y;
      if (hasPrev) deltaSum += Math.abs(y - prev[i]);
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      rangeSum += maxC - minC;
    }
    const yMean = ySum / pxCount;
    let varSum = 0;
    for (let i = 0; i < pxCount; i++) {
      const d = yArr[i] - yMean;
      varSum += d * d;
    }
    const delta = hasPrev ? deltaSum / pxCount : 0;
    stats.push([delta, yMean, Math.sqrt(varSum / pxCount), rangeSum / pxCount]);
    prev = yArr;
    hasPrev = true;
  }

  const indices = stats.map((_, i) => i).sort((a, b) => stats[b][0] - stats[a][0] || a - b);
  const events: number[] = [];
  for (const i of indices) {
    if (stats[i][0] < 18) break;
    if (events.every((other) => Math.abs(i - other) >= fps * 0.25)) events.push(i);
  }
  events.sort((a, b) => a - b);

  const rms: number[] = [];
  if (meta.some((s) => s.codec_type === "audio")) {
    const ar = spawnSync(
      "ffmpeg",
      ["-nostdin", "-v", "error", "-xerror", "-i", videoPath, "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
      { maxBuffer: 128 * 1024 * 1024 },
    );
    if (ar.status === 0) {
      const abuf = ar.stdout as Buffer;
      const chunkSamples = 1600; // 100ms at 16kHz
      const chunkBytes = chunkSamples * 4;
      for (let off = 0; off + chunkBytes <= abuf.length; off += chunkBytes) {
        let p = 0;
        for (let i = 0; i < chunkSamples; i++) {
          const s = abuf.readFloatLE(off + i * 4);
          p += s * s;
        }
        const power = p / chunkSamples;
        rms.push(Number((10 * Math.log10(Math.max(power, 1e-10))).toFixed(1)));
      }
    }
  }

  const perSecond: ScanReport["per_second"] = [];
  const totalSec = Math.ceil(nFrames / fps);
  for (let sec = 0; sec < totalSec; sec++) {
    const s0 = Math.round(sec * fps);
    const s1 = Math.min(nFrames, Math.round((sec + 1) * fps));
    if (s1 <= s0) continue;
    let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
    for (let i = s0; i < s1; i++) {
      c0 += stats[i][0];
      c1 += stats[i][1];
      c2 += stats[i][2];
      c3 += stats[i][3];
    }
    const len = s1 - s0;
    perSecond.push({
      change: Number((c0 / len).toFixed(2)),
      luma: Number((c1 / len).toFixed(2)),
      contrast: Number((c2 / len).toFixed(2)),
      channel_range: Number((c3 / len).toFixed(2)),
    });
  }

  const meanLuma = stats.reduce((a, b) => a + b[1], 0) / stats.length;
  const meanRange = stats.reduce((a, b) => a + b[3], 0) / stats.length;
  return {
    width: video.width,
    height: video.height,
    fps: Number(fps.toFixed(4)),
    frames: nFrames,
    seconds: Number((nFrames / fps).toFixed(3)),
    mean_luma: Number(meanLuma.toFixed(1)),
    mean_channel_range: Number(meanRange.toFixed(1)),
    visual_change_candidates_s: events.map((i) => Number((i / fps).toFixed(3))),
    per_second: perSecond,
    audio_rms_dbfs_100ms: rms,
  };
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i !== -1 ? args[i + 1] : undefined;
}

export function runQaCli(args: string[]): number {
  const sub = args[0];
  const video = args[1];
  if (!sub || !video || args.includes("--help") || args.includes("-h")) {
    console.log("Usage:\n  studio qa flicker <video> [--threshold 4.0] [--fps 30]\n  studio qa pacing <video> [--size 180x320] [--fps 30] [--json out.json]\n  studio qa sheet <video> [out/sheet.jpg] [--fps 2]\n  studio qa loudness <video>\n  studio qa scan <video> [report.json]\n  studio qa all <video> [--out-dir out/qa]");
    return sub === "--help" || sub === "-h" ? 0 : 1;
  }
  const fps = Number(flag(args, "--fps") ?? "30");
  if (sub === "flicker") {
    const rep = checkFlicker(video, Number(flag(args, "--threshold") ?? "4.0"), fps);
    console.log(JSON.stringify(rep, null, 2));
    return rep.stridePattern ? 3 : 0;
  }
  if (sub === "pacing") {
    const rep = analyzePacing(video, flag(args, "--size") ?? "180x320", fps);
    console.log(JSON.stringify(rep, null, 2));
    const jsonOut = flag(args, "--json");
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rep, null, 2) + "\n", "utf8");
    return 0;
  }
  if (sub === "sheet") {
    const out = args[2] && !args[2].startsWith("--") ? args[2] : path.join(path.dirname(path.resolve(video)), "sheet.jpg");
    const p = buildContactSheet(video, out, Number(flag(args, "--fps") ?? "2"));
    console.log(`wrote ${p}`);
    return 0;
  }
  if (sub === "loudness") {
    console.log(JSON.stringify(measureLoudness(video), null, 2));
    return 0;
  }
  if (sub === "scan") {
    const outArg = args[2] && !args[2].startsWith("--") ? args[2] : undefined;
    if (outArg) {
      if (!outArg.toLowerCase().endsWith(".json") || path.resolve(outArg) === path.resolve(video)) {
        console.error("Error: provide a separate .json report path");
        return 1;
      }
      const rep = scanReference(video);
      fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
      fs.writeFileSync(outArg, JSON.stringify(rep, null, 2) + "\n", "utf8");
      console.log(`wrote ${outArg}`);
      return 0;
    }
    console.log(JSON.stringify(scanReference(video), null, 2));
    return 0;
  }
  if (sub === "all") {
    const outDir = path.resolve(flag(args, "--out-dir") ?? path.join(path.dirname(path.resolve(video)), "qa"));
    fs.mkdirSync(outDir, { recursive: true });
    const flicker = checkFlicker(video, 4.0, fps);
    const pacing = analyzePacing(video, flag(args, "--size") ?? "180x320", fps);
    const loudness = measureLoudness(video);
    const sheet = buildContactSheet(video, path.join(outDir, "sheet.jpg"), 2);
    const summary = { flicker, pacing, loudness, sheet };
    fs.writeFileSync(path.join(outDir, "qa.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
    console.log(JSON.stringify(summary, null, 2));
    return flicker.stridePattern ? 3 : 0;
  }
  console.error(`Unknown qa subcommand: ${sub}`);
  return 1;
}
