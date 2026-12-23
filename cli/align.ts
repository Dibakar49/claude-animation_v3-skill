import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface RawWord {
  w: string;
  s: number;
  e: number;
}

export interface WordPause {
  at: number;
  gap_s: number;
  after: string;
}

export interface AlignStats {
  words: number;
  duration_s: number;
  wpm: number;
  pauses_gt_400ms: WordPause[];
}

export function formatSubtitleTs(sec: number, vtt = false): string {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(msTotal / 3_600_000);
  const rem1 = msTotal % 3_600_000;
  const m = Math.floor(rem1 / 60_000);
  const rem2 = rem1 % 60_000;
  const s = Math.floor(rem2 / 1000);
  const ms = rem2 % 1000;
  const pad = (n: number, len = 2) => String(n).padStart(len, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}${vtt ? "." : ","}${pad(ms, 3)}`;
}

export function buildSubtitles(words: RawWord[], vtt = false): string {
  const lines: string[] = vtt ? ["WEBVTT", ""] : [];
  words.forEach((w, idx) => {
    if (!vtt) lines.push(String(idx + 1));
    lines.push(`${formatSubtitleTs(w.s, vtt)} --> ${formatSubtitleTs(w.e, vtt)}`);
    lines.push(w.w);
    lines.push("");
  });
  return lines.join("\n");
}

export function computeAlignStats(words: RawWord[]): AlignStats {
  if (words.length === 0) {
    return { words: 0, duration_s: 0, wpm: 0, pauses_gt_400ms: [] };
  }
  const dur = Math.max(0.1, words[words.length - 1].e - words[0].s);
  const pauses: WordPause[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    const gap = Number((words[i + 1].s - words[i].e).toFixed(3));
    if (gap >= 0.4) {
      pauses.push({ at: words[i].e, gap_s: gap, after: words[i].w });
    }
  }
  return {
    words: words.length,
    duration_s: Number(dur.toFixed(2)),
    wpm: Number(((words.length / dur) * 60).toFixed(1)),
    pauses_gt_400ms: pauses,
  };
}

export function toTurnsPayload(words: RawWord[], turn = 1) {
  return {
    stats: computeAlignStats(words),
    turns: [{ turn, words: words.map((w) => ({ w: w.w, t: w.s, end: w.e })) }],
  };
}

/** Deterministic fallback alignment: split script evenly over non-silent duration probed by ffprobe. */
export function distributeWordsEvenly(text: string, durationS: number, startOffset = 0): RawWord[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const step = Math.max(0.12, durationS / tokens.length);
  return tokens.map((w, i) => {
    const s = startOffset + i * step;
    const e = s + Math.max(0.08, step * 0.88);
    return { w, s: Number(s.toFixed(3)), e: Number(e.toFixed(3)) };
  });
}

function probeDuration(src: string): number {
  const r = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", src],
    { encoding: "utf8" },
  );
  const val = Number((r.stdout ?? "").trim());
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function extractMono16k(src: string, dstWav: string): void {
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", "16000", dstWav], {
    stdio: "inherit",
  });
  if (r.status !== 0) throw new Error(`ffmpeg audio extraction failed for ${src}`);
}

function parseWhisperCppJson(jsonPath: string): RawWord[] {
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as {
    transcription?: Array<{
      offsets?: { from: number; to: number };
      text?: string;
      tokens?: Array<{ text?: string; offsets?: { from: number; to: number } }>;
    }>;
  };
  const words: RawWord[] = [];
  for (const seg of raw.transcription ?? []) {
    if (Array.isArray(seg.tokens) && seg.tokens.length > 0) {
      let cur = "";
      let sMs = 0;
      let eMs = 0;
      const flush = () => {
        const clean = cur.trim();
        if (clean) words.push({ w: clean, s: Number((sMs / 1000).toFixed(3)), e: Number((eMs / 1000).toFixed(3)) });
        cur = "";
      };
      for (const tok of seg.tokens) {
        const txt = tok.text ?? "";
        if (!txt || txt.startsWith("[_")) continue;
        const from = tok.offsets?.from ?? seg.offsets?.from ?? 0;
        const to = tok.offsets?.to ?? seg.offsets?.to ?? from + 120;
        if (txt.startsWith(" ") && cur) flush();
        if (!cur) sMs = from;
        cur += txt;
        eMs = to;
      }
      flush();
    } else if (seg.text?.trim()) {
      const from = (seg.offsets?.from ?? 0) / 1000;
      const to = (seg.offsets?.to ?? 0) / 1000;
      words.push(...distributeWordsEvenly(seg.text, Math.max(0.2, to - from), from));
    }
  }
  return words;
}

function transcribeWithWhisperCpp(wavPath: string, modelPath: string | undefined, lang: string): RawWord[] | null {
  const bin = ["whisper-cli", "whisper-cpp"].find((b) => spawnSync(b, ["--help"], { encoding: "utf8" }).status === 0);
  if (!bin) return null;
  const resolvedModel =
    modelPath ??
    [process.env.WHISPER_MODEL, path.join(os.homedir(), ".cache/whisper/ggml-base.bin")].find((p) => p && fs.existsSync(p));
  if (!resolvedModel || !fs.existsSync(resolvedModel)) return null;

  const tmpBase = path.join(path.dirname(wavPath), "whisper_out");
  const args = ["-m", resolvedModel, "-f", wavPath, "-ojf", "-of", tmpBase];
  if (lang && lang !== "auto") args.push("-l", lang);
  const res = spawnSync(bin, args, { stdio: "inherit" });
  const jsonFile = `${tmpBase}.json`;
  if (res.status !== 0 || !fs.existsSync(jsonFile)) return null;
  return parseWhisperCppJson(jsonFile);
}

function getFlag(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : undefined;
}

export function runAlignCli(args: string[]): number {
  const audioFlag = getFlag(args, "--audio");
  const flagValues = new Set<string>();
  for (const f of ["--audio", "--out", "--model", "--lang", "--format", "--turn", "--script"]) {
    const i = args.indexOf(f);
    if (i !== -1 && args[i + 1]) flagValues.add(args[i + 1]);
  }
  const input = audioFlag ?? args.find((a) => !a.startsWith("-") && !flagValues.has(a));
  if (!input || args.includes("--help") || args.includes("-h")) {
    console.log("Usage: studio align <audio|video> [--audio file] [--out words.json] [--model path] [--lang auto|en|hi] [--format flat|turns] [--turn 1] [--srt] [--vtt] [--script script.txt]");
    return input ? 0 : 1;
  }
  const src = path.resolve(input);
  if (!fs.existsSync(src)) {
    console.error(`Input not found: ${src}`);
    return 1;
  }

  const outArg = getFlag(args, "--out");
  const model = getFlag(args, "--model");
  const lang = getFlag(args, "--lang") ?? "auto";
  const format = getFlag(args, "--format") ?? "flat";
  const turn = Number(getFlag(args, "--turn") ?? "1");
  const scriptFile = getFlag(args, "--script");
  const writeSrt = args.includes("--srt");
  const writeVtt = args.includes("--vtt");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "studio-align-"));
  let words: RawWord[];
  try {
    const wav = path.join(tmpDir, "audio.wav");
    extractMono16k(src, wav);
    const detected = transcribeWithWhisperCpp(wav, model, lang);
    if (detected && detected.length > 0) {
      words = detected;
    } else if (scriptFile && fs.existsSync(scriptFile)) {
      const dur = probeDuration(src);
      words = distributeWordsEvenly(fs.readFileSync(scriptFile, "utf8"), Math.max(0.5, dur));
      console.warn("INFO whisper.cpp/model unavailable; aligned --script evenly across audio duration.");
    } else {
      console.error("whisper.cpp binary or model not found. Install whisper-cli + set WHISPER_MODEL, or pass --script <text.txt> for deterministic fallback alignment.");
      return 1;
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const stem = src.replace(/\.[^.]+$/, "");
  const outPath = path.resolve(outArg ?? `${stem}.words.json`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const stats = computeAlignStats(words);
  const payload = format === "turns" ? toTurnsPayload(words, turn) : words;
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  if (writeSrt) fs.writeFileSync(`${stem}.srt`, buildSubtitles(words, false), "utf8");
  if (writeVtt) fs.writeFileSync(`${stem}.vtt`, buildSubtitles(words, true), "utf8");

  for (const w of words.slice(0, 20)) {
    console.log(`${w.s.toFixed(2).padStart(7)}  ${w.w}`);
  }
  if (words.length > 20) console.log(`  ... (${words.length - 20} more words)`);
  console.log(`Saved ${stats.words} words (${stats.wpm} WPM, ${stats.pauses_gt_400ms.length} pauses >= 0.4s) -> ${outPath}`);
  return 0;
}
