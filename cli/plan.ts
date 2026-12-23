import fs from "node:fs";
import path from "node:path";

export interface EngineInfo {
  category: string;
  role: string;
}

export const ENGINE_CATALOG: Record<string, EngineInfo> = {
  "toon:character": {
    category: "3d-toon",
    role: "Expressive 3D toon host/characters, acting, dialogue, reactions (full-screen or SplitScreen2D bottom)",
  },
  "toon:place": {
    category: "3d-toon",
    role: "15 drop-in 3D sets (Beach, DeepSea, Desert, Diner, Farm, Lab, LivingRoom, Market, Museum, Office, PowerPlant, Reservoir, Space, Street, Village) + 84 props",
  },
  "map:vector": {
    category: "maps",
    role: "Native Map2D (d3-geo + world.topojson) borders, glowing routes, pins, blueprint/section cutaways",
  },
  "map:relief": {
    category: "maps",
    role: "2.5D tilted relief plates and 2D on-map sprites (strictly ON maps)",
  },
  "map:globe": {
    category: "maps",
    role: "Horizon-clipped orthographic Globe3D reveal with route arc, danger rings, pins",
  },
  "map:city_route": {
    category: "maps",
    role: "3D white/night/editorial city local commute/street route draw + pin drop + ETA card",
  },
  "story:board": {
    category: "documentary",
    role: "Evidence-board documentary with continuous camera, archival photos, red strings/circles, stamps",
  },
  "story:vintage": {
    category: "documentary",
    role: "Vintage 2D silent-film flashbacks (sepia streets, boiling lines, scratches, iris wipes)",
  },
  "story:pixel": {
    category: "story",
    role: "Retro 2D pixel-art side-scroller story with grassy tags, outlined captions, chiptune feel",
  },
  "story:lowpoly": {
    category: "3d-explainer",
    role: "Low-poly flat-shaded Three.js explainer with corner HUD counters and map tables",
  },
  "story:cosmos": {
    category: "science-space",
    role: "Flat-vector space/planet-scale explainer shots with glowing halos and bright label tags",
  },
  "story:cards": {
    category: "2d-overlays",
    role: "UI/KPI card deck stages over pop/mono/glow/paper/ember/studioBlue/warmCream backdrops",
  },
  "fx:motion2d": {
    category: "2d-overlays",
    role: "WordReveal2D, BarChart2D, LineChart2D, ProgressRing2D, Counter2D, KpiCard2D, ChapterCard2D, CalloutCard2D, Stamp2D, NeonStatement2D, PaperGridBg2D, PinnedNote2D, OrbitNodes2D, SplitScreen2D",
  },
  "footage:edl": {
    category: "footage",
    role: "Audio-first raw footage EDL cutting, 30ms fades, auto-grade, filmstrip+waveform QA",
  },
  "fx:post": {
    category: "post-fx",
    role: "57 commercial-safe deterministic post-render effects (--cartoon upper-frame anchor, behind:true occlusion)",
  },
};

export const VALID_LAYOUTS = new Set(["full", "split"]);
export const VALID_CUTS = new Set([
  "hold", "continuous", "hard", "match", "occlusion", "iris", "J", "L", "dissolve",
  "whip", "zoomPunch", "foregroundWipe", "splitExpand", "reaction", "graphicMatch",
  "audioDriven", "action", "morph", "objectTransition", "cutaway",
]);

const ALIASES: Record<string, string> = { maps: "map", "2d-overlays": "motion", "science-space": "space", footage: "video" };
const modesByEngine = new Map<string, Set<string>>();
export const MODES = new Set<string>(["multi-engine-hybrid"]);

for (const [engine, { category }] of Object.entries(ENGINE_CATALOG)) {
  const modes = new Set([`pure-${category}`]);
  if (ALIASES[category]) modes.add(`pure-${ALIASES[category]}`);
  if (engine.startsWith("story:")) modes.add(`pure-${engine.split(":")[1]}`);
  modesByEngine.set(engine, modes);
  for (const mode of modes) MODES.add(mode);
}

export interface PlanWord {
  turn: number;
  w: string;
  t: number;
  end: number;
}

export interface DirectionSpec {
  reference?: string;
  focus?: string;
  cut?: string;
  hold?: number;
}

export interface ShotSpec {
  id: string;
  t: number;
  end: number;
  mood: string;
  note: string;
  engine: string;
  layout: "full" | "split";
  captionYPct: number;
  colorProfile?: string;
  direction?: DirectionSpec;
}

export interface BeatSpec {
  t: number;
  move: string;
  dur: number;
  word: string;
  engine: string;
  layout: "full" | "split";
  captionYPct: number;
  colorProfile?: string;
  onMapOnly?: boolean;
}

export interface PlanJson {
  mode: string;
  fps: number;
  duration_s: number;
  beats_per_min: number;
  hook_beats_3s: number;
  shots: ShotSpec[];
  beats: BeatSpec[];
  accent_words: string[];
  tags: Array<{ text: string; t: number; note: string }>;
}

/** Unicode-safe normalization matching engine/core/captions.tsx (supports Hindi/Devanagari matras). */
export function normWord(w: string): string {
  return w
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}'-]/gu, "");
}

function letterCount(s: string): number {
  return s.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]/gu, "").length;
}

export function chunkCount(words: Array<{ w: string }>): number {
  let i = 0;
  let n = 0;
  while (i < words.length) {
    const w = words[i].w;
    const nx = words[i + 1]?.w;
    const two =
      nx !== undefined &&
      !/[.?!,।]$/.test(w) &&
      letterCount(w) <= 4 &&
      letterCount(nx) <= 5 &&
      letterCount(w) + letterCount(nx) <= 9;
    i += two ? 2 : 1;
    n += 1;
  }
  return n;
}

export function loadTimings(filePath: string): PlanWord[] {
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
  const words: PlanWord[] = [];
  const pushItem = (w: Record<string, unknown>, defaultTurn = 1) => {
    const txt = String(w.w ?? w.word ?? "");
    const t0 = Number(w.t ?? w.start ?? w.s ?? 0);
    const t1 = Number(w.end ?? w.e ?? t0 + 0.2);
    words.push({ turn: Number(w.turn ?? defaultTurn), w: txt, t: t0, end: t1 });
  };
  if (Array.isArray(raw)) {
    for (const item of raw) pushItem(item as Record<string, unknown>);
  } else if (raw && typeof raw === "object" && "turns" in raw) {
    const turns = (raw as { turns: Array<{ turn: number; words: Array<Record<string, unknown>> }> }).turns;
    for (const tr of turns) for (const w of tr.words) pushItem(w, tr.turn);
  } else if (raw && typeof raw === "object" && "words" in raw) {
    for (const w of (raw as { words: Array<Record<string, unknown>> }).words) pushItem(w);
  } else {
    throw new Error(`Unsupported timings format in ${filePath}`);
  }
  if (words.length === 0) throw new Error(`No words found in ${filePath}`);
  return words;
}

export function findAnchor(words: PlanWord[], turn: number, word: string, nth = 1): PlanWord {
  const target = normWord(word);
  let k = 0;
  for (const w of words) {
    if (w.turn === turn && normWord(w.w) === target) {
      k += 1;
      if (k === nth) return w;
    }
  }
  const turns = [...new Set(words.map((w) => w.turn))].sort((a, b) => a - b);
  throw new Error(`Anchor not found: turn ${turn} word "${word}" #${nth} (turns present: [${turns.join(", ")}])`);
}

export function validatePlan(plan: unknown): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    return { errors: ["Plan must be a JSON object with { mode, beats: [...] }"], warnings };
  }
  const p = plan as Record<string, unknown>;
  const mode = typeof p.mode === "string" ? p.mode : "";
  if (!MODES.has(mode)) {
    errors.push('Missing or unsupported "mode" (e.g. "pure-documentary", "pure-3d-toon", "multi-engine-hybrid").');
  }
  if (!Array.isArray(p.beats) || p.beats.length === 0) {
    errors.push('Missing non-empty array "beats".');
    return { errors, warnings };
  }

  const checkRoute = (entry: unknown, label: string) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const b = entry as Record<string, unknown>;
    if (typeof b.engine !== "string" || !Object.hasOwn(ENGINE_CATALOG, b.engine)) {
      errors.push(`${label}.engine ${JSON.stringify(b.engine)} is not in ENGINE_CATALOG.`);
    } else if (MODES.has(mode) && mode !== "multi-engine-hybrid" && !modesByEngine.get(b.engine)?.has(mode)) {
      errors.push(`${label}.engine ${b.engine} does not match ${mode}.`);
    }
    if (typeof b.layout !== "string" || !VALID_LAYOUTS.has(b.layout)) {
      errors.push(`${label}.layout must be "full" or "split".`);
    }
    const expected = b.layout === "split" ? 0.49 : 0.7;
    if (b.captionYPct !== undefined && b.captionYPct !== expected) {
      errors.push(`${label}.captionYPct must be ${expected} for this layout.`);
    }
    if (b.engine === "map:relief" && b.onMapOnly !== undefined && b.onMapOnly !== true) {
      errors.push(`${label}: on-map sprites must stay strictly on maps.`);
    }
    if (b.colorProfile !== undefined && typeof b.colorProfile !== "string") {
      errors.push(`${label}.colorProfile must be a string.`);
    }
  };

  p.beats.forEach((beat, i) => checkRoute(beat, `beats[${i}]`));

  const durS = Number(p.duration_s);
  if (Number.isFinite(durS) && durS > 0) {
    const bpm = (p.beats.length / durS) * 60;
    if (bpm < 30) {
      warnings.push(`Low beat density (${bpm.toFixed(1)} beats/min). For 3D toon Shorts target 48-64 beats/min.`);
    } else if (bpm > 75) {
      warnings.push(`Very high beat density (${bpm.toFixed(1)} beats/min) may feel chaotic or strobe.`);
    }
    if (durS >= 3 && p.beats.every((b) => typeof (b as Record<string, unknown>)?.t === "number")) {
      const hookBeats = p.beats.filter((b) => Number((b as Record<string, unknown>).t) <= 3).length;
      if (hookBeats < 2) warnings.push(`Only ${hookBeats} beat(s) in 0-3.0s hook; Shorts perform best with >= 2 beats.`);
    }
  }

  if (mode === "multi-engine-hybrid" && p.beats.length >= 4) {
    const uniq = new Set(p.beats.map((b) => (b as Record<string, unknown>)?.engine).filter(Boolean));
    if (uniq.size < 2) warnings.push('mode is "multi-engine-hybrid" but only 1 engine is used; consider pure-* mode.');
    let maxRun = 1;
    let curRun = 1;
    for (let i = 1; i < p.beats.length; i++) {
      const prev = p.beats[i - 1] as Record<string, unknown>;
      const cur = p.beats[i] as Record<string, unknown>;
      if (cur?.layout === prev?.layout && cur?.engine === prev?.engine) {
        curRun += 1;
        if (curRun > maxRun) maxRun = curRun;
      } else {
        curRun = 1;
      }
    }
    if (maxRun >= 8) warnings.push(`Static run of ${maxRun} consecutive beats with identical engine+layout.`);
  }

  if (p.shots !== undefined && !Array.isArray(p.shots)) errors.push("shots must be an array");
  if (Array.isArray(p.shots)) {
    const ids = new Set<string>();
    p.shots.forEach((shotObj, i) => {
      const label = `shots[${i}]`;
      if (!shotObj || typeof shotObj !== "object" || Array.isArray(shotObj)) {
        errors.push(`${label} must be an object`);
        return;
      }
      const s = shotObj as Record<string, unknown>;
      if ("engine" in s || "layout" in s) checkRoute(s, label);
      if (typeof s.id === "string") {
        if (ids.has(s.id)) errors.push(`${label} duplicate ID`);
        ids.add(s.id);
      }
      if (s.direction === undefined) return;
      if (!s.direction || typeof s.direction !== "object" || Array.isArray(s.direction)) {
        errors.push(`${label} invalid direction`);
        return;
      }
      const d = s.direction as Record<string, unknown>;
      if (d.cut !== undefined && (typeof d.cut !== "string" || !VALID_CUTS.has(d.cut))) {
        errors.push(`${label} unknown cut ${JSON.stringify(d.cut)}`);
      }
      for (const key of ["focus", "reference"] as const) {
        if (d[key] !== undefined && (typeof d[key] !== "string" || !d[key].trim())) {
          errors.push(`${label} invalid ${key}`);
        }
      }
      const shotDur = Number(s.end) - Number(s.t);
      if (d.hold !== undefined && !(Number.isFinite(Number(d.hold)) && Number(d.hold) >= 0 && Number(d.hold) <= shotDur + 1e-6)) {
        errors.push(`${label} hold must fit inside shot`);
      }
    });
  }

  return { errors, warnings };
}

export interface PlanConfig {
  mode?: string;
  fps?: number;
  defaultRoute?: { engine: string; layout: "full" | "split"; colorProfile?: string };
  shots?: Array<{ id: string; anchor: [number, string, number]; mood: string; note: string; route?: { engine: string; layout: "full" | "split"; colorProfile?: string }; direction?: DirectionSpec }>;
  beats?: Array<{ anchor: [number, string, number]; move: string; dur: number }>;
  accent?: Array<[number, string]>;
  tags?: Array<{ anchor: [number, string]; text: string; note: string }>;
}

export function generatePlan(words: PlanWord[], cfg: PlanConfig = {}): { plan: PlanJson; tsSource: string; md: string } {
  const fps = cfg.fps ?? 30;
  const mode = cfg.mode ?? "pure-3d-toon";
  const defaultRoute = cfg.defaultRoute ?? { engine: "toon:character", layout: "full" as const };
  const total = Number((words[words.length - 1].end + 0.6).toFixed(3));

  const shotDefs = cfg.shots?.length
    ? cfg.shots
    : [
        { id: "S01", anchor: [words[0].turn, words[0].w, 1] as [number, string, number], mood: "day", note: "opening hook, 3/4 hero" },
        ...(words.length >= 6
          ? [{ id: "S02", anchor: [words[Math.floor(words.length / 2)].turn, words[Math.floor(words.length / 2)].w, 1] as [number, string, number], mood: "golden", note: "payoff framing" }]
          : []),
      ];

  const shots: ShotSpec[] = shotDefs.map((def, i) => {
    const t0 = i === 0 ? 0 : findAnchor(words, def.anchor[0], def.anchor[1], def.anchor[2]).t;
    const route = { ...defaultRoute, ...(def.route ?? {}) };
    const shot: ShotSpec = {
      id: def.id,
      t: Number(t0.toFixed(3)),
      end: total,
      mood: def.mood,
      note: def.note,
      engine: route.engine,
      layout: route.layout,
      captionYPct: route.layout === "split" ? 0.49 : 0.7,
    };
    if (route.colorProfile) shot.colorProfile = route.colorProfile;
    if (def.direction) shot.direction = def.direction;
    return shot;
  });

  for (let i = 0; i < shots.length - 1; i++) shots[i].end = Number(shots[i + 1].t.toFixed(3));

  const shotAt = (spokenT: number) => {
    let active = shots[0];
    for (const s of shots) if (s.t <= spokenT + 1e-6) active = s;
    return active;
  };

  let beats: BeatSpec[];
  if (cfg.beats?.length) {
    beats = cfg.beats.map((b) => {
      const wt = findAnchor(words, b.anchor[0], b.anchor[1], b.anchor[2]).t;
      const sh = shotAt(wt);
      return {
        t: Number(Math.max(0, wt - 6 / fps).toFixed(3)),
        move: b.move,
        dur: b.dur,
        word: b.anchor[1],
        engine: sh.engine,
        layout: sh.layout,
        captionYPct: sh.captionYPct,
        ...(sh.colorProfile ? { colorProfile: sh.colorProfile } : {}),
      };
    });
  } else {
    const moves = ["PUSH", "ORBIT_R", "DOLLY_L", "SLOWPUSH", "ORBIT_L", "CRANE_UP"];
    beats = [];
    let lastT = -1;
    words.forEach((w, i) => {
      const isStart = i === 0 || /[.?!,।]$/.test(words[i - 1].w);
      if ((isStart && w.t - lastT >= 0.75) || w.t - lastT >= 1.15) {
        const sh = shotAt(w.t);
        beats.push({
          t: Number(Math.max(0, w.t - 6 / fps).toFixed(3)),
          move: moves[beats.length % moves.length],
          dur: 0.63,
          word: w.w,
          engine: sh.engine,
          layout: sh.layout,
          captionYPct: sh.captionYPct,
          ...(sh.colorProfile ? { colorProfile: sh.colorProfile } : {}),
        });
        lastT = w.t;
      }
    });
  }

  const accentWords = (cfg.accent ?? []).map(([tn, wd]) => {
    findAnchor(words, tn, wd);
    return normWord(wd);
  });
  const tags = (cfg.tags ?? []).map((tg) => ({
    text: tg.text,
    t: Number(findAnchor(words, tg.anchor[0], tg.anchor[1]).t.toFixed(3)),
    note: tg.note,
  }));

  const bpm = Number(((beats.length / Math.max(0.1, total)) * 60).toFixed(1));
  const hookBeats = beats.filter((b) => b.t <= 3).length;
  const plan: PlanJson = {
    mode,
    fps,
    duration_s: total,
    beats_per_min: bpm,
    hook_beats_3s: hookBeats,
    shots,
    beats,
    accent_words: [...new Set(accentWords)].sort(),
    tags,
  };

  const wordRows = words.map((w) => [w.w, Number(w.t.toFixed(3)), Number(w.end.toFixed(3))]);
  const tsSource = [
    "// generated by studio plan; do not edit",
    `export const MODE = ${JSON.stringify(mode)} as const;`,
    `export const FPS = ${fps};`,
    `export const DURATION = ${Math.round(total * fps)};`,
    `export const SHOTS = ${JSON.stringify(shots)} as const;`,
    `export const BEATS = ${JSON.stringify(beats)} as const;`,
    `export const WORDS = ${JSON.stringify(wordRows)} as const;`,
    `export const ACCENT_WORDS = ${JSON.stringify(plan.accent_words)} as const;`,
    `export const TAGS = ${JSON.stringify(tags)} as const;`,
    "",
  ].join("\n");

  const md = [
    "# Short Plan",
    "",
    `- **Mode:** \`${mode}\``,
    `- **Duration:** ${total.toFixed(2)} s (${Math.round(total * fps)} frames @ ${fps} fps)`,
    `- **Beats:** ${beats.length} (${bpm.toFixed(1)} beats/min — target 56 ± 4; ${hookBeats} in 0–3s hook)`,
    `- **Captions:** ${chunkCount(words)} chunks`,
    "",
    "## Shots",
    "| ID | Start (s) | End (s) | Engine | Layout | Mood | Cut | Lens / Note |",
    "|---|---|---|---|---|---|---|---|",
    ...shots.map(
      (s) => `| ${s.id} | ${s.t.toFixed(2)} | ${s.end.toFixed(2)} | \`${s.engine}\` | ${s.layout} | ${s.mood} | ${s.direction?.cut ?? "-"} | ${s.note} |`,
    ),
    "",
    "## Beats",
    "| t (s) | Move | Dur (s) | Engine | Layout | Anchor Word |",
    "|---|---|---|---|---|---|",
    ...beats.map((b) => `| ${b.t.toFixed(2)} | ${b.move} | ${b.dur.toFixed(2)} | \`${b.engine}\` | ${b.layout} | ${b.word} |`),
    "",
  ].join("\n");

  return { plan, tsSource, md };
}

export function runPlanCli(args: string[]): number {
  if (args.includes("--catalog") || args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(
      JSON.stringify(
        {
          rules: "AI reads the full story semantically and selects engines by meaning (no keyword matching).",
          modes: [...MODES],
          catalog: ENGINE_CATALOG,
        },
        null,
        2,
      ),
    );
    return 0;
  }

  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1) {
    const file = args[valIdx + 1];
    let parsed: unknown;
    try {
      const text = file && file !== "-" ? fs.readFileSync(file, "utf8") : fs.readFileSync(0, "utf8");
      parsed = JSON.parse(text);
    } catch (err) {
      console.error(JSON.stringify({ valid: false, errors: [(err as Error).message] }));
      return 1;
    }
    const { errors, warnings } = validatePlan(parsed);
    if (errors.length > 0) {
      console.error(JSON.stringify({ valid: false, errors, warnings }, null, 2));
      return 1;
    }
    const obj = parsed as { mode: string; beats: unknown[] };
    console.log(JSON.stringify({ valid: true, mode: obj.mode, beats: obj.beats.length, warnings }, null, 2));
    return 0;
  }

  const timingsFile = args.find((a) => !a.startsWith("-"));
  if (!timingsFile) {
    console.error("Usage: studio plan <words.json> [--config plan.config.json] [--out-dir .] | --catalog | --validate <plan.json>");
    return 1;
  }
  const cfgIdx = args.indexOf("--config");
  const cfg = cfgIdx !== -1 && args[cfgIdx + 1] ? (JSON.parse(fs.readFileSync(args[cfgIdx + 1], "utf8")) as PlanConfig) : {};
  const outDirIdx = args.indexOf("--out-dir");
  const outDir = path.resolve(outDirIdx !== -1 && args[outDirIdx + 1] ? args[outDirIdx + 1] : path.dirname(path.resolve(timingsFile)));

  const words = loadTimings(timingsFile);
  const { plan, tsSource, md } = generatePlan(words, cfg);
  fs.mkdirSync(path.join(outDir, "src"), { recursive: true });
  const planPath = path.join(outDir, "plan.json");
  const tsPath = path.join(outDir, "src", "plan.gen.ts");
  const mdPath = path.join(outDir, "PLAN.md");
  fs.writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`, "utf8");
  fs.writeFileSync(tsPath, tsSource, "utf8");
  fs.writeFileSync(mdPath, md, "utf8");

  const { errors, warnings } = validatePlan(plan);
  if (errors.length > 0) {
    console.error(JSON.stringify({ valid: false, errors, warnings }, null, 2));
    return 1;
  }
  console.log(`Generated ${planPath}, ${tsPath}, ${mdPath} (${plan.shots.length} shots, ${plan.beats.length} beats, ${plan.beats_per_min} bpm)`);
  for (const w of warnings) console.warn(`WARN ${w}`);
  return 0;
}
