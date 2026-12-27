import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type DuckPresetName = "shorts" | "documentary" | "film";

export const DUCK_PRESETS: Record<DuckPresetName, { musicDb: number; threshold: number; ratio: number; attack: number; release: number }> = {
  shorts: { musicDb: -14.0, threshold: 0.02, ratio: 2.2, attack: 15, release: 220 },
  documentary: { musicDb: -18.0, threshold: 0.018, ratio: 2.6, attack: 18, release: 280 },
  film: { musicDb: -20.0, threshold: 0.015, ratio: 2.8, attack: 22, release: 340 },
};

export interface SfxCue {
  path: string;
  t: number;
  gain_db?: number;
  lead_frames?: number;
}

function makeRng(initialSeed: number): () => number {
  let seed = initialSeed;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function encodeWav16Mono(samples: Float32Array, sr: number): Buffer {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

/** Synthesize the deterministic 10-WAV SFX kit (zero external downloads). */
export function generateSfxKit(outDir: string, sr = 48000): string[] {
  fs.mkdirSync(outDir, { recursive: true });
  const rand = makeRng(42197);
  const secs = (s: number) => Math.round(s * sr);
  const written: string[] = [];
  const save = (name: string, data: Float32Array) => {
    const p = path.join(outDir, name);
    fs.writeFileSync(p, encodeWav16Mono(data, sr));
    written.push(p);
  };

  {
    const N = secs(0.4);
    const out = new Float32Array(N);
    let lp = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      const env = Math.sin(Math.PI * Math.pow(t, 0.7)) ** 2;
      const cutoff = 0.05 + 0.25 * Math.sin(Math.PI * t);
      lp += cutoff * ((rand() * 2 - 1) - lp);
      out[i] = lp * env * 0.9;
    }
    save("whoosh.wav", out);
  }
  {
    const N = secs(0.14);
    const out = new Float32Array(N);
    let phase = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      phase += (2 * Math.PI * (700 - 380 * t)) / sr;
      out[i] = Math.sin(phase) * Math.exp(-t * 9) * 0.8;
    }
    save("pop.wav", out);
  }
  {
    const N = secs(0.05);
    const out = new Float32Array(N);
    let phase = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      phase += (2 * Math.PI * 1900) / sr;
      out[i] = Math.sin(phase) * Math.exp(-t * 14) * 0.5;
    }
    save("tick.wav", out);
  }
  {
    const N = secs(0.45);
    const out = new Float32Array(N);
    let phase = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      phase += (2 * Math.PI * (85 - 25 * t)) / sr;
      out[i] = Math.sin(phase) * Math.exp(-t * 6) * 0.95;
    }
    save("bass.wav", out);
  }
  {
    const N = secs(0.9);
    const out = new Float32Array(N);
    let lp = 0;
    let phase = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      const env = Math.pow(t, 1.8) * (t > 0.94 ? (1 - t) / 0.06 : 1);
      const cutoff = 0.02 + 0.35 * t * t;
      lp += cutoff * ((rand() * 2 - 1) - lp);
      phase += (2 * Math.PI * (140 + 520 * t * t)) / sr;
      out[i] = (lp * 0.65 + Math.sin(phase) * 0.25) * env * 0.85;
    }
    save("riser.wav", out);
  }
  {
    const N = secs(0.22);
    const out = new Float32Array(N);
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      phase += (2 * Math.PI * (150 - 95 * t)) / sr;
      lp += 0.28 * ((rand() * 2 - 1) - lp);
      out[i] = Math.sin(phase) * Math.exp(-t * 11) * 0.85 + lp * Math.exp(-t * 26) * 0.65;
    }
    save("stamp.wav", out);
  }
  {
    const N = secs(0.04);
    const out = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / N;
      out[i] = ((rand() * 2 - 1) * Math.exp(-t * 32) * 0.6 + Math.sin(2 * Math.PI * 2600 * (i / sr)) * Math.exp(-t * 24) * 0.4) * 0.7;
    }
    save("click.wav", out);
  }
  {
    const N = secs(0.8);
    const out = new Float32Array(N);
    let phase = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      phase += (2 * Math.PI * (92 * Math.pow(0.38, t))) / sr;
      out[i] = Math.sin(phase) * Math.exp(-t * 3.8) * 0.95;
    }
    save("subdrop.wav", out);
  }
  {
    const dur = 8.0;
    const N = secs(dur);
    const out = new Float32Array(N);
    let lp1 = 0;
    let lp2 = 0;
    for (let i = 0; i < N; i++) {
      lp1 += 0.015 * ((rand() * 2 - 1) - lp1);
      lp2 += 0.008 * (lp1 - lp2);
      const t = i / sr;
      const fade = Math.min(1, t / 0.5) * Math.min(1, (dur - t) / 0.5);
      out[i] = lp2 * 0.16 * fade;
    }
    save("ambience_room.wav", out);
  }
  {
    const dur = 16.0;
    const N = secs(dur);
    const out = new Float32Array(N);
    const freqs = [110, 164.81, 220, 277.18];
    const detune = 1.0015;
    for (const f of freqs) {
      for (const d of [f / detune, f * detune]) {
        let phase = rand() * Math.PI * 2;
        for (let i = 0; i < N; i++) {
          phase += (2 * Math.PI * d) / sr;
          out[i] += Math.sin(phase);
        }
      }
    }
    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const atk = Math.min(1, t / 1.6);
      const rel = Math.min(1, (dur - t) / 2.2);
      const trem = 1 - 0.18 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.13 * t));
      out[i] *= (0.5 / (freqs.length * 2)) * atk * rel * trem;
    }
    save("pad.wav", out);
  }
  return written;
}

/**
 * Resolve either a directory (`out/`) or a direct `.wav` file path (`out/track.wav`).
 * Ensures passing `out/track.wav` writes a file rather than creating a directory named `track.wav/`.
 */
export function resolveTrackOutputPath(target: string): string {
  const ext = path.extname(target).toLowerCase();
  if (ext === ".wav") {
    const resolved = path.resolve(target);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    return resolved;
  }
  const dir = path.resolve(target);
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "track.wav");
}

/** Synthesize the deterministic 20s 120-BPM music bed (`track.wav`). */
export function generateTrack(targetPath: string, sr = 48000): string {
  const outPath = resolveTrackOutputPath(targetPath);
  const dur = 20;
  const N = sr * dur;
  const out = new Float32Array(N);
  const rnd = makeRng(1);
  const add = (start: number, length: number, fn: (ts: number, p: number) => number) => {
    const s0 = Math.floor(start * sr);
    const n = Math.floor(length * sr);
    for (let i = 0; i < n && s0 + i < N; i++) out[s0 + i] += fn(i / sr, i / n);
  };
  const kick = (t: number) =>
    add(t, 0.28, (ts, p) => Math.sin(2 * Math.PI * (140 - 95 * Math.min(1, ts * 9)) * ts) * Math.exp(-p * 7) * 0.85);
  const hat = (t: number) => add(t, 0.045, (_ts, p) => (rnd() - 0.5) * 2 * Math.exp(-p * 10) * 0.1);
  const bass = (t: number, f: number, length = 0.21) =>
    add(t, length, (ts, p) => (Math.sin(2 * Math.PI * f * ts) + Math.sin(2 * Math.PI * f * 3 * ts) / 3.5) * Math.min(1, ts * 90) * Math.exp(-p * 4) * 0.3);
  const impact = (t: number) => {
    add(t, 0.9, (ts, p) => Math.sin(2 * Math.PI * (60 - 25 * Math.min(1, ts * 3)) * ts) * Math.exp(-p * 4.5) * 0.9);
    add(t, 0.35, (_ts, p) => (rnd() - 0.5) * 2 * Math.exp(-p * 6) * 0.35);
  };

  add(0, dur, (ts) => {
    const atk = Math.min(1, ts / 2);
    const rel = Math.min(1, (dur - ts) / 2);
    return (Math.sin(2 * Math.PI * 110 * ts) + Math.sin(2 * Math.PI * 130.81 * ts) + Math.sin(2 * Math.PI * 164.81 * ts)) * 0.045 * atk * rel;
  });

  const fpb = 0.5;
  for (let b = 4; b <= 16; b++) kick(b * fpb);
  for (const e of [17, 17.5, 18, 19, 19.5, 20.5, 21, 21.5]) kick(e * fpb);
  for (let b = 22; b < 28; b++) kick(b * fpb);
  for (let b = 28; b <= 36; b += 2) kick(b * fpb);
  for (let b = 2; b < 36; b++) hat(b * fpb + 0.25);

  const pat = [55, 55, 55, 55, 55, 55, 65.41, 82.41];
  for (let e = 16; e < 224; e++) {
    const t = e * 0.125 + 1;
    if (t >= 14) break;
    bass(t, pat[e % 8] * (t >= 8.5 && t < 11 ? 2 : 1), 0.11);
  }
  for (const [t, f] of [[14, 55], [16, 65.41], [17.9, 55]] as const) bass(t, f, 1.6);
  add(7.5, 1.0, (_ts, p) => (rnd() - 0.5) * 2 * p * p * 0.4);
  impact(11);
  impact(14);

  let peak = 1e-6;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  const g = 0.9 / peak;
  for (let i = 0; i < N; i++) out[i] *= g;

  fs.writeFileSync(outPath, encodeWav16Mono(out, sr));
  return outPath;
}

function durationOf(file: string): number {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffprobe failed on ${file}`);
  return Number((r.stdout ?? "").trim());
}

function runFfmpeg(args: string[]): string {
  const r = spawnSync("ffmpeg", ["-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
  return r.stderr ?? "";
}

function joinVoDir(voDir: string, outWav: string, trimTail: number, gapS: number): void {
  const files = fs
    .readdirSync(voDir)
    .filter((f) => /\.(wav|mp3|m4a|flac)$/i.test(f))
    .sort()
    .map((f) => path.join(voDir, f));
  if (files.length === 0) throw new Error(`No audio files in ${voDir}`);
  const inputs: string[] = [];
  const chains: string[] = [];
  files.forEach((f, i) => {
    inputs.push("-i", f);
    const d = Math.max(0.05, durationOf(f) - trimTail);
    chains.push(`[${i}:a]atrim=0:${d.toFixed(3)},apad=pad_dur=${gapS.toFixed(3)},aformat=sample_rates=48000:channel_layouts=stereo[v${i}]`);
  });
  const concatIn = files.map((_, i) => `[v${i}]`).join("");
  runFfmpeg([...inputs, "-filter_complex", `${chains.join(";")};${concatIn}concat=n=${files.length}:v=0:a=1[vo]`, "-map", "[vo]", outWav]);
}

function twoPassLoudnorm(src: string, dst: string, lufs = -14.0, tp = -1.0, lra = 7.0): { inputI: string; inputTp: string } {
  const stderr = runFfmpeg(["-i", src, "-af", `loudnorm=I=${lufs}:TP=${tp}:LRA=${lra}:print_format=json`, "-f", "null", "-"]);
  const m = /\{\s*"input_i"[\s\S]*?\}/.exec(stderr);
  if (!m) throw new Error("loudnorm pass 1 did not emit JSON stats");
  const st = JSON.parse(m[0]) as Record<string, string>;
  const af2 = `loudnorm=I=${lufs}:TP=${tp}:LRA=${lra}:linear=true:measured_I=${st.input_i}:measured_TP=${st.input_tp}:measured_LRA=${st.input_lra}:measured_thresh=${st.input_thresh}:offset=${st.target_offset}`;
  runFfmpeg(["-i", src, "-af", af2, "-ar", "48000", "-ac", "2", dst]);
  return { inputI: st.input_i, inputTp: st.input_tp };
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i !== -1 ? args[i + 1] : undefined;
}

export function runAudioCli(args: string[]): number {
  if (args.includes("--help") || args.includes("-h")) {
    console.log("Usage:\n  studio audio sfx [out_dir]\n  studio audio track [out_dir|out/track.wav]\n  studio audio --vo <file>|--vo-dir <dir> --out <master.wav> [--music <bed>] [--duck-preset shorts|documentary|film] [--sfx cues.json] [--sfx-lead-frames 2] [--fps 30] [--pad-end 0.7]");
    return 0;
  }

  if (args[0] === "sfx") {
    const outDir = args[1] ?? path.join(process.cwd(), "public", "sfx");
    const files = generateSfxKit(outDir);
    console.log(`Generated ${files.length} deterministic SFX WAVs in ${outDir}`);
    return 0;
  }
  if (args[0] === "track") {
    const target = args[1] ?? path.join(process.cwd(), "public", "sfx");
    const out = generateTrack(target);
    console.log(`Generated deterministic 120-BPM track -> ${out}`);
    return 0;
  }

  const vo = flag(args, "--vo") ?? (!args[0]?.startsWith("-") ? args[0] : undefined);
  const voDir = flag(args, "--vo-dir");
  const out = flag(args, "--out") ?? path.join(process.cwd(), "public", "audio", "master.wav");
  const music = flag(args, "--music");
  const duckName = (flag(args, "--duck-preset") ?? "shorts") as DuckPresetName;
  const preset = DUCK_PRESETS[duckName] ?? DUCK_PRESETS.shorts;
  const musicDb = flag(args, "--music-db") !== undefined ? Number(flag(args, "--music-db")) : preset.musicDb;
  const sfxFile = flag(args, "--sfx");
  const leadFrames = Number(flag(args, "--sfx-lead-frames") ?? "2");
  const fps = Number(flag(args, "--fps") ?? "30");
  const trimTail = Number(flag(args, "--trim-tail") ?? "0.02");
  const gap = Number(flag(args, "--gap") ?? "0.18");
  const padEnd = Number(flag(args, "--pad-end") ?? "0.7");

  if (!vo && !voDir) {
    console.error("Provide --vo <file>, --vo-dir <dir>, `sfx`, or `track`.");
    return 1;
  }

  const outPath = path.resolve(out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "studio-audio-"));
  try {
    const voWav = path.join(tmpDir, "vo.wav");
    if (voDir) joinVoDir(voDir, voWav, trimTail, gap);
    else runFfmpeg(["-i", path.resolve(vo!), "-ar", "48000", "-ac", "2", voWav]);

    const voDur = durationOf(voWav);
    const totalDur = voDur + padEnd;
    const voPad = path.join(tmpDir, "vo_pad.wav");
    runFfmpeg(["-i", voWav, "-af", `apad=pad_dur=${padEnd.toFixed(3)}`, voPad]);

    const inputs = ["-i", voPad];
    const mixLabels = ["[vo_main]"];
    const fcParts = ["[0:a]asplit=2[vo_main][vo_sc]"];
    let idx = 1;

    if (music) {
      inputs.push("-stream_loop", "-1", "-i", path.resolve(music));
      const fadeT = Math.max(0, totalDur - 0.6);
      fcParts.push(`[${idx}:a]atrim=0:${totalDur.toFixed(3)},volume=${musicDb}dB,afade=t=out:st=${fadeT.toFixed(3)}:d=0.6[mus_raw]`);
      fcParts.push(`[mus_raw][vo_sc]sidechaincompress=threshold=${preset.threshold}:ratio=${preset.ratio}:attack=${preset.attack}:release=${preset.release}[mus_duck]`);
      mixLabels.push("[mus_duck]");
      idx += 1;
    }

    if (sfxFile) {
      const cues = JSON.parse(fs.readFileSync(sfxFile, "utf8")) as SfxCue[];
      for (const c of cues) {
        inputs.push("-i", path.resolve(c.path));
        const lf = c.lead_frames ?? leadFrames;
        const tEff = Math.max(0, c.t - lf / Math.max(fps, 1));
        const ms = Math.max(0, Math.round(tEff * 1000));
        const gdb = c.gain_db ?? -8.0;
        fcParts.push(`[${idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${gdb}dB,adelay=${ms}|${ms}[sfx${idx}]`);
        mixLabels.push(`[sfx${idx}]`);
        idx += 1;
      }
    }

    let premaster = voPad;
    if (mixLabels.length > 1) {
      premaster = path.join(tmpDir, "premaster.wav");
      runFfmpeg([...inputs, "-filter_complex", `${fcParts.join(";")};${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:normalize=0[mix]`, "-map", "[mix]", premaster]);
    }

    const st = twoPassLoudnorm(premaster, outPath);
    console.log(`Mastered ${outPath} -> -14.0 LUFS / -1.0 dBTP (input ${st.inputI} LUFS, TP ${st.inputTp} dBTP)`);
    return 0;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
