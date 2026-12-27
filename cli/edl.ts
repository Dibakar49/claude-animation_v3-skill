import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const GRADE_PRESETS: Record<string, string> = {
  subtle: "eq=contrast=1.04:saturation=1.02,unsharp=5:5:0.3:5:5:0.0",
  neutral_punch: "eq=contrast=1.08:brightness=0.0:saturation=1.04,curves=master='0/0.01 0.25/0.22 0.75/0.78 1/0.99',unsharp=5:5:0.35:5:5:0.0",
  warm_cinematic:
    "eq=contrast=1.12:brightness=-0.01:saturation=0.96,colorbalance=rs=0.02:gs=0.0:bs=-0.03:rm=0.04:gm=0.01:bm=-0.02:rh=0.08:gh=0.03:bh=-0.05,curves=master='0/0.02 0.25/0.22 0.75/0.79 1/0.98',unsharp=5:5:0.4:5:5:0.0",
  teal_orange:
    "eq=contrast=1.14:brightness=-0.01:saturation=1.06,colorbalance=rs=-0.06:gs=0.01:bs=0.06:rm=0.03:gm=0.0:bm=-0.01:rh=0.09:gh=0.03:bh=-0.06,curves=master='0/0.01 0.25/0.21 0.75/0.80 1/0.99'",
  noir_moody:
    "eq=contrast=1.18:brightness=-0.02:saturation=0.72,colorbalance=rs=-0.03:gs=-0.01:bs=0.04:rh=0.02:gh=0.02:bh=0.01,curves=master='0/0.03 0.25/0.19 0.75/0.81 1/0.97',vignette=PI/3.5",
  golden_hour:
    "eq=contrast=1.08:brightness=0.01:saturation=1.10,colorbalance=rs=0.03:gs=0.01:bs=-0.04:rm=0.06:gm=0.02:bm=-0.04:rh=0.10:gh=0.04:bh=-0.08,curves=master='0/0.02 0.25/0.23 0.75/0.80 1/0.99'",
  blockbuster:
    "eq=contrast=1.16:brightness=-0.01:saturation=1.10,colorbalance=rs=-0.08:gs=0.01:bs=0.08:rm=0.04:gm=0.01:bm=-0.02:rh=0.11:gh=0.04:bh=-0.07,curves=master='0/0.01 0.25/0.20 0.75/0.81 1/0.99',unsharp=5:5:0.45:5:5:0.0",
  matte_film:
    "eq=contrast=0.98:brightness=0.02:saturation=0.90,curves=master='0/0.06 0.25/0.26 0.75/0.76 1/0.95',colorbalance=rs=0.02:gs=0.0:bs=0.01:rh=0.03:gh=0.02:bh=-0.02",
  none: "",
};

const HDR_TRANSFERS = new Set(["smpte2084", "arib-std-b67"]);
const TONEMAP_CHAIN =
  "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p";

const SUB_FORCE_STYLE =
  "FontName=Helvetica,FontSize=18,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV=90";

export const EDL_XFADE_KINDS = [
  "fade",
  "dissolve",
  "wipeleft",
  "wiperight",
  "wipeup",
  "wipedown",
  "slideleft",
  "slideright",
  "smoothleft",
  "smoothright",
  "circleopen",
  "zoomin",
] as const;

export type EdlXfadeKind = (typeof EDL_XFADE_KINDS)[number];

export interface EdlTransition {
  kind: EdlXfadeKind;
  durationS?: number; // default 0.3s
}

export interface EdlRange {
  source: string;
  start: number;
  end: number;
  beat?: string;
  note?: string;
  transition?: EdlTransition;
}

/** Build deterministic FFmpeg xfade + acrossfade filtergraph across N segment durations. */
export function buildEdlXfadeGraph(
  durations: readonly number[],
  transitions: readonly (EdlTransition | undefined)[],
): { filterComplex: string; videoOut: string; audioOut: string; totalDurationS: number } {
  if (durations.length < 2) {
    return { filterComplex: "", videoOut: "[0:v]", audioOut: "[0:a]", totalDurationS: durations[0] ?? 0 };
  }
  const parts: string[] = [];
  let vPrev = "[0:v]";
  let aPrev = "[0:a]";
  let accDur = durations[0];

  for (let i = 1; i < durations.length; i++) {
    const tr = transitions[i] ?? { kind: "fade" as const, durationS: 0.25 };
    const kind = EDL_XFADE_KINDS.includes(tr.kind) ? tr.kind : "fade";
    const dur = Math.max(0.05, Math.min(tr.durationS ?? 0.3, Math.min(accDur, durations[i]) * 0.45));
    const offset = Math.max(0, accDur - dur);
    const vNext = i === durations.length - 1 ? "[xvout]" : `[xv${i}]`;
    const aNext = i === durations.length - 1 ? "[xaout]" : `[xa${i}]`;
    parts.push(`${vPrev}[${i}:v]xfade=transition=${kind}:duration=${dur.toFixed(3)}:offset=${offset.toFixed(3)}${vNext}`);
    parts.push(`${aPrev}[${i}:a]acrossfade=d=${dur.toFixed(3)}:c1=tri:c2=tri${aNext}`);
    vPrev = vNext;
    aPrev = aNext;
    accDur = accDur + durations[i] - dur;
  }

  return { filterComplex: parts.join(";"), videoOut: "[xvout]", audioOut: "[xaout]", totalDurationS: accDur };
}

export interface EdlOverlay {
  file: string;
  start_in_output: number;
  duration: number;
}

export interface EdlSpec {
  sources: Record<string, string>;
  ranges: EdlRange[];
  grade?: string;
  overlays?: EdlOverlay[];
  subtitles?: string;
}

export interface TranscriptWord {
  type?: string;
  text?: string;
  start?: number;
  end?: number;
  speaker_id?: string;
}

function runOk(cmd: string, args: string[]): string {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr || r.stdout}`);
  return r.stdout ?? "";
}

export function resolveGradeFilter(field?: string): string {
  if (!field) return "";
  if (field === "auto") return "__AUTO__";
  if (/^[a-zA-Z0-9_-]+$/.test(field) && Object.hasOwn(GRADE_PRESETS, field)) {
    return GRADE_PRESETS[field];
  }
  return field;
}

function isHdrSource(videoPath: string): boolean {
  const r = spawnSync(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "default=noprint_wrappers=1:nokey=1", videoPath],
    { encoding: "utf8" },
  );
  return HDR_TRANSFERS.has((r.stdout ?? "").trim());
}

function isPortraitSource(videoPath: string): boolean {
  try {
    const out = runOk("ffprobe", [
      "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation", "-of", "json", videoPath,
    ]);
    const st = (JSON.parse(out) as { streams?: Array<{ width: number; height: number; side_data_list?: Array<{ rotation?: number }> }> }).streams?.[0];
    if (!st) return false;
    let w = Number(st.width);
    let h = Number(st.height);
    const rot = st.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0;
    if (Math.abs(Math.round(Number(rot))) % 360 === 90 || Math.abs(Math.round(Number(rot))) % 360 === 270) {
      [w, h] = [h, w];
    }
    return h > w;
  } catch {
    return false;
  }
}

export function probeSourceFps(videoPath: string): string {
  try {
    const out = runOk("ffprobe", [
      "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate,r_frame_rate", "-of", "json", videoPath,
    ]);
    const st = (JSON.parse(out) as { streams?: Array<{ avg_frame_rate?: string; r_frame_rate?: string }> }).streams?.[0];
    const rate = st?.avg_frame_rate && st.avg_frame_rate !== "0/0" ? st.avg_frame_rate : st?.r_frame_rate;
    return rate && rate !== "0/0" ? rate : "30";
  } catch {
    return "30";
  }
}

/** Auto-grade via ffmpeg signalstats, capped to ±8% on any axis (no creative color shift). */
export function computeAutoGrade(videoPath: string, start = 0, duration?: number): { filter: string; stats: { y_mean: number; y_range: number; sat_mean: number } } {
  const dur =
    duration ??
    Number(
      spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", videoPath], { encoding: "utf8" }).stdout.trim() || "10",
    );
  const fps = Math.max(0.5, Math.min(10 / Math.max(dur, 0.1), 10));
  const metaFile = path.join(os.tmpdir(), `studio-grade-${process.pid}-${Date.now()}.txt`);
  try {
    spawnSync("ffmpeg", [
      "-y", "-hide_banner", "-nostats", "-ss", start.toFixed(3), "-i", videoPath, "-t", dur.toFixed(3),
      "-vf", `fps=${fps.toFixed(2)},signalstats,metadata=print:file=${metaFile}`, "-f", "null", "-",
    ]);
    const lines = fs.existsSync(metaFile) ? fs.readFileSync(metaFile, "utf8").split(/\r?\n/) : [];
    const yAvgs: number[] = [];
    const yMins: number[] = [];
    const yMaxs: number[] = [];
    const satAvgs: number[] = [];
    let bitDepth = 8;
    const parseVal = (l: string) => Number(l.split("=").pop());
    for (const l of lines) {
      if (l.includes("lavfi.signalstats.YBITDEPTH")) bitDepth = parseVal(l) || 8;
      else if (l.includes("lavfi.signalstats.YAVG")) yAvgs.push(parseVal(l));
      else if (l.includes("lavfi.signalstats.YMIN")) yMins.push(parseVal(l));
      else if (l.includes("lavfi.signalstats.YMAX")) yMaxs.push(parseVal(l));
      else if (l.includes("lavfi.signalstats.SATAVG")) satAvgs.push(parseVal(l));
    }
    const maxVal = 2 ** bitDepth - 1;
    const avg = (xs: number[], dflt: number) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length / maxVal : dflt);
    const yMean = avg(yAvgs, 0.5);
    const yRange = yMaxs.length && yMins.length ? avg(yMaxs, 0.85) - avg(yMins, 0.15) : 0.7;
    const satMean = avg(satAvgs, 0.25);

    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    const contrast = clamp(yRange < 0.65 ? 1.08 - 0.05 * clamp((yRange - 0.5) / 0.15, 0, 1) : 1.03, 0.94, 1.08);
    const gamma = clamp(yMean < 0.42 ? 1.1 - 0.08 * clamp((yMean - 0.3) / 0.12, 0, 1) : yMean > 0.6 ? 0.97 : 1.0, 0.94, 1.08);
    const sat = clamp(satMean < 0.18 ? 1.04 : satMean > 0.38 ? 0.96 : 0.98, 0.94, 1.06);

    const parts: string[] = [];
    if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast=${contrast.toFixed(3)}`);
    if (Math.abs(gamma - 1) > 0.005) parts.push(`gamma=${gamma.toFixed(3)}`);
    if (Math.abs(sat - 1) > 0.005) parts.push(`saturation=${sat.toFixed(3)}`);
    return {
      filter: parts.length ? `eq=${parts.join(":")}` : "",
      stats: { y_mean: Number(yMean.toFixed(3)), y_range: Number(yRange.toFixed(3)), sat_mean: Number(satMean.toFixed(3)) },
    };
  } finally {
    fs.rmSync(metaFile, { force: true });
  }
}

export function groupWordsIntoPhrases(words: TranscriptWord[], silenceThreshold = 0.5): Array<{ start: number; end: number; text: string; speaker_id?: string }> {
  const phrases: Array<{ start: number; end: number; text: string; speaker_id?: string }> = [];
  let cur: TranscriptWord[] = [];
  let curStart: number | null = null;
  let curSpeaker: string | undefined;
  let prevEnd: number | null = null;

  const flush = () => {
    if (!cur.length || curStart === null) return;
    const text = cur
      .map((w) => {
        const raw = (w.text ?? "").trim();
        if (!raw) return "";
        return w.type === "audio_event" && !raw.startsWith("(") ? `(${raw})` : raw;
      })
      .filter(Boolean)
      .join(" ")
      .replace(/ ([,.?!])/g, "$1");
    if (text) {
      phrases.push({ start: curStart, end: cur[cur.length - 1].end ?? curStart, text, speaker_id: curSpeaker });
    }
    cur = [];
    curStart = null;
    curSpeaker = undefined;
  };

  for (const w of words) {
    if (w.type === "spacing") {
      if (w.start !== undefined && w.end !== undefined && w.end - w.start >= silenceThreshold) flush();
      continue;
    }
    if (w.start === undefined) continue;
    if (curSpeaker !== undefined && w.speaker_id !== undefined && w.speaker_id !== curSpeaker) flush();
    if (prevEnd !== null && w.start - prevEnd >= silenceThreshold) flush();
    if (curStart === null) {
      curStart = w.start;
      curSpeaker = w.speaker_id;
    }
    cur.push(w);
    prevEnd = w.end ?? w.start;
  }
  flush();
  return phrases;
}

export function packTranscripts(editDir: string, silenceThreshold = 0.5, outPath?: string): string {
  const tDir = path.join(editDir, "transcripts");
  if (!fs.existsSync(tDir)) throw new Error(`Missing transcripts/ directory in ${editDir}`);
  const files = fs.readdirSync(tDir).filter((f) => f.endsWith(".json")).sort();
  if (!files.length) throw new Error(`No .json files in ${tDir}`);

  const lines = [
    "# Packed transcripts",
    "",
    `Phrase-level, grouped on silences >= ${silenceThreshold.toFixed(1)}s or speaker change.`,
    "",
  ];
  for (const f of files) {
    const data = JSON.parse(fs.readFileSync(path.join(tDir, f), "utf8")) as { words?: TranscriptWord[] };
    const phrases = groupWordsIntoPhrases(data.words ?? [], silenceThreshold);
    const dur = phrases.length ? phrases[phrases.length - 1].end - phrases[0].start : 0;
    lines.push(`## ${f.replace(/\.json$/, "")} (${dur.toFixed(1)}s, ${phrases.length} phrases)`);
    for (const p of phrases) {
      const spk = p.speaker_id ? ` S${p.speaker_id.replace(/^speaker_/, "")}` : "";
      lines.push(`  [${p.start.toFixed(2).padStart(6, "0")}-${p.end.toFixed(2).padStart(6, "0")}]${spk} ${p.text}`);
    }
    lines.push("");
  }
  const dest = path.resolve(outPath ?? path.join(editDir, "takes_packed.md"));
  fs.writeFileSync(dest, lines.join("\n"), "utf8");
  return dest;
}

/** Generate a filmstrip + audio waveform PNG for inspecting cut boundaries using ffmpeg lavfi. */
export function renderTimelineView(videoPath: string, start: number, end: number, outPng: string, nFrames = 10): string {
  const dur = Math.max(0.2, end - start);
  const fps = Math.max(0.5, nFrames / dur);
  fs.mkdirSync(path.dirname(path.resolve(outPng)), { recursive: true });
  const filter =
    `[0:v]fps=${fps.toFixed(3)},scale=192:-2,tile=${nFrames}x1:padding=2[strip];` +
    `[0:a]showwavespic=s=${nFrames * 194}x180:colors=#8cb4ff[wave];` +
    `[strip][wave]vstack=inputs=2[out]`;
  const r = spawnSync(
    "ffmpeg",
    ["-y", "-v", "error", "-ss", start.toFixed(3), "-t", dur.toFixed(3), "-i", videoPath, "-filter_complex", filter, "-map", "[out]", "-frames:v", "1", outPng],
    { encoding: "utf8" },
  );
  if (r.status !== 0) {
    // Fallback for silent videos (no audio stream)
    runOk("ffmpeg", [
      "-y", "-v", "error", "-ss", start.toFixed(3), "-t", dur.toFixed(3), "-i", videoPath,
      "-vf", `fps=${fps.toFixed(3)},scale=192:-2,tile=${nFrames}x1:padding=2`, "-frames:v", "1", outPng,
    ]);
  }
  return outPng;
}

function renderEdl(edlPath: string, outPath: string, opts: { preview?: boolean; draft?: boolean; fps?: string; noSubtitles?: boolean; noLoudnorm?: boolean }): void {
  const edl = JSON.parse(fs.readFileSync(edlPath, "utf8")) as EdlSpec;
  const editDir = path.dirname(path.resolve(edlPath));
  const resolveRel = (p: string) => (path.isAbsolute(p) ? p : path.resolve(editDir, p));
  const resolvedGrade = resolveGradeFilter(edl.grade);
  const isAuto = resolvedGrade === "__AUTO__";

  const firstSrc = edl.ranges[0] ? resolveRel(edl.sources[edl.ranges[0].source]) : "";
  const outRate = opts.fps ?? (firstSrc ? probeSourceFps(firstSrc) : "30");
  const clipsDir = path.join(editDir, opts.draft ? "clips_draft" : opts.preview ? "clips_preview" : "clips_graded");
  fs.mkdirSync(clipsDir, { recursive: true });

  const segPaths: string[] = [];
  edl.ranges.forEach((r, i) => {
    const src = resolveRel(edl.sources[r.source]);
    const dur = Math.max(0.06, r.end - r.start);
    const portrait = isPortraitSource(src);
    const scale = opts.draft ? (portrait ? "scale=-2:1280" : "scale=1280:-2") : portrait ? "scale=-2:1920" : "scale=1920:-2";
    const grade = isAuto ? computeAutoGrade(src, r.start, dur).filter : resolvedGrade;
    const vf = [isHdrSource(src) ? TONEMAP_CHAIN : "", scale, grade].filter(Boolean).join(",");
    // Mandatory 30 ms boundary audio fades prevent pops at cut seams
    const fadeOut = Math.max(0, dur - 0.03);
    const af = `afade=t=in:st=0:d=0.03,afade=t=out:st=${fadeOut.toFixed(3)}:d=0.03`;
    const segOut = path.join(clipsDir, `seg_${String(i).padStart(2, "0")}_${r.source}.mp4`);
    const preset = opts.draft ? "ultrafast" : opts.preview ? "medium" : "fast";
    const crf = opts.draft ? "28" : opts.preview ? "22" : "20";
    runOk("ffmpeg", [
      "-y", "-v", "error", "-ss", r.start.toFixed(3), "-i", src, "-t", dur.toFixed(3),
      "-vf", vf, "-af", af, "-c:v", "libx264", "-preset", preset, "-crf", crf,
      "-pix_fmt", "yuv420p", "-r", outRate, "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
      "-movflags", "+faststart", segOut,
    ]);
    segPaths.push(segOut);
  });

  const basePath = path.join(editDir, opts.draft ? "base_draft.mp4" : opts.preview ? "base_preview.mp4" : "base.mp4");
  const hasTransitions = segPaths.length > 1 && edl.ranges.some((r, idx) => idx > 0 && r.transition);
  if (hasTransitions) {
    const segDurs = edl.ranges.map((r) => Math.max(0.06, r.end - r.start));
    const graph = buildEdlXfadeGraph(segDurs, edl.ranges.map((r) => r.transition));
    const xInputs = segPaths.flatMap((p) => ["-i", path.resolve(p)]);
    runOk("ffmpeg", [
      "-y", "-v", "error", ...xInputs, "-filter_complex", graph.filterComplex,
      "-map", graph.videoOut, "-map", graph.audioOut,
      "-c:v", "libx264", "-preset", opts.draft ? "ultrafast" : "fast", "-crf", opts.draft ? "26" : "18",
      "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", basePath,
    ]);
  } else {
    const concatList = path.join(editDir, "_concat.txt");
    fs.writeFileSync(concatList, segPaths.map((p) => `file '${path.resolve(p)}'`).join("\n") + "\n", "utf8");
    runOk("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", concatList, "-c", "copy", "-movflags", "+faststart", basePath]);
    fs.rmSync(concatList, { force: true });
  }

  const overlays = edl.overlays ?? [];
  const subsPath = !opts.noSubtitles && edl.subtitles ? resolveRel(edl.subtitles) : null;
  const dest = path.resolve(outPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmpComp = opts.noLoudnorm ? dest : dest.replace(/\.mp4$/i, ".prenorm.mp4");

  if (overlays.length === 0 && !subsPath) {
    runOk("ffmpeg", ["-y", "-v", "error", "-i", basePath, "-c", "copy", tmpComp]);
  } else {
    const inputs = ["-i", basePath];
    const parts: string[] = [];
    overlays.forEach((ov, idx) => {
      inputs.push("-i", resolveRel(ov.file));
      parts.push(`[${idx + 1}:v]setpts=PTS-STARTPTS+${ov.start_in_output}/TB[a${idx + 1}]`);
    });
    let cur = "[0:v]";
    overlays.forEach((ov, idx) => {
      const next = `[v${idx + 1}]`;
      parts.push(`${cur}[a${idx + 1}]overlay=enable='between(t,${ov.start_in_output.toFixed(3)},${(ov.start_in_output + ov.duration).toFixed(3)})'${next}`);
      cur = next;
    });
    let outLabel = cur;
    if (subsPath && fs.existsSync(subsPath)) {
      const esc = subsPath.replace(/:/g, "\\:").replace(/'/g, "\\'");
      parts.push(`${cur}subtitles='${esc}':force_style='${SUB_FORCE_STYLE}'[outv]`);
      outLabel = "[outv]";
    }
    runOk("ffmpeg", [
      "-y", "-v", "error", ...inputs, "-filter_complex", parts.join(";"), "-map", outLabel, "-map", "0:a",
      "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", tmpComp,
    ]);
  }

  if (!opts.noLoudnorm) {
    const af = "loudnorm=I=-14.0:TP=-1.0:LRA=11.0";
    runOk("ffmpeg", ["-y", "-v", "error", "-i", tmpComp, "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", dest]);
    fs.rmSync(tmpComp, { force: true });
  }
  console.log(`wrote ${dest} (${segPaths.length} segments @ ${outRate} fps, 30ms fades applied)`);
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i !== -1 ? args[i + 1] : undefined;
}

export function runEdlCli(args: string[]): number {
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log("Usage:\n  studio edl <edl.json> -o <out.mp4> [--preview|--draft] [--fps 30] [--no-subtitles] [--no-loudnorm]\n  studio edl grade <in.mp4> -o <out.mp4> [--preset subtle|neutral_punch|warm_cinematic|none]\n  studio edl pack <edit_dir> [--silence-threshold 0.5] [-o takes_packed.md]\n  studio edl view <video.mp4> <start> <end> [-o strip.png] [--n-frames 10]");
    return args.length ? 0 : 1;
  }

  if (args[0] === "grade") {
    const src = args[1];
    const out = flag(args, "-o") ?? flag(args, "--output");
    if (!src || !out) {
      console.error("Usage: studio edl grade <in.mp4> -o <out.mp4> [--preset ...]");
      return 1;
    }
    const preset = flag(args, "--preset");
    const filter = preset ? resolveGradeFilter(preset) : computeAutoGrade(src).filter;
    if (!filter) runOk("ffmpeg", ["-y", "-v", "error", "-i", src, "-c", "copy", out]);
    else runOk("ffmpeg", ["-y", "-v", "error", "-i", src, "-vf", filter, "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", out]);
    console.log(`graded ${src} -> ${out} (${filter || "none"})`);
    return 0;
  }
  if (args[0] === "pack") {
    const dir = args[1];
    if (!dir) {
      console.error("Usage: studio edl pack <edit_dir> [--silence-threshold 0.5] [-o out.md]");
      return 1;
    }
    const p = packTranscripts(dir, Number(flag(args, "--silence-threshold") ?? "0.5"), flag(args, "-o"));
    console.log(`packed -> ${p}`);
    return 0;
  }
  if (args[0] === "view") {
    const [, src, s, e] = args;
    if (!src || s === undefined || e === undefined) {
      console.error("Usage: studio edl view <video> <start> <end> [-o out.png]");
      return 1;
    }
    const out = flag(args, "-o") ?? path.join(path.dirname(path.resolve(src)), "timeline_view.png");
    const p = renderTimelineView(src, Number(s), Number(e), out, Number(flag(args, "--n-frames") ?? "10"));
    console.log(`wrote ${p}`);
    return 0;
  }

  const edlFile = args[0];
  const out = flag(args, "-o") ?? flag(args, "--output");
  if (!edlFile || !out) {
    console.error("Usage: studio edl <edl.json> -o <out.mp4>");
    return 1;
  }
  renderEdl(edlFile, out, {
    preview: args.includes("--preview"),
    draft: args.includes("--draft"),
    fps: flag(args, "--fps"),
    noSubtitles: args.includes("--no-subtitles"),
    noLoudnorm: args.includes("--no-loudnorm"),
  });
  return 0;
}
