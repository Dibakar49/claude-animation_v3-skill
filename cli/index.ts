#!/usr/bin/env node
import { runAlignCli } from "./align.ts";
import { runAudioCli } from "./audio.ts";
import { runEdlCli } from "./edl.ts";
import { runFxCli } from "./fx.ts";
import { runPlanCli } from "./plan.ts";
import { runPreflightCli } from "./preflight.ts";
import { runQaCli } from "./qa.ts";
import { runRenderCli } from "./render.ts";

const COMMANDS = {
  preflight: runPreflightCli,
  align: runAlignCli,
  plan: runPlanCli,
  edl: runEdlCli,
  audio: runAudioCli,
  render: runRenderCli,
  fx: runFxCli,
  qa: runQaCli,
} as const;

function printHelp(): void {
  console.log(`studio — unified content-skill-v3 CLI

Usage:
  studio preflight [--init-env [dir]] [--normalize-env <src> [dst]]
  studio align <audio|video> [--out words.json] [--format flat|turns] [--srt] [--vtt]
  studio plan <words.json> [--config plan.config.json] | --catalog | --validate <plan.json>
  studio edl <edl.json> -o <out.mp4> | grade <in> -o <out> | pack <edit_dir> | view <video> <start> <end>
  studio audio sfx [out_dir] | track [out_dir|out/track.wav] | --vo <file> --out <master.wav>
  studio render <CompId> <out.mp4> [--sub 4] [--audio master.wav] [--still f]
  studio fx --list | --dry-run | [--cartoon] --plan <fx.json> <in.mp4> <out.(mp4|png)> [--still t1,t2]
  studio qa flicker|pacing|sheet|loudness|scan <video>
  studio build --vo <vo.wav> --comp <CompId> [--fx fx.json] [--out out/final.mp4]
`);
}

function runBuild(args: string[]): number {
  const flag = (name: string): string | undefined => {
    const i = args.indexOf(name);
    return i !== -1 ? args[i + 1] : undefined;
  };
  const vo = flag("--vo");
  const comp = flag("--comp");
  const fxPlan = flag("--fx");
  const out = flag("--out") ?? "out/final.mp4";
  const steps: Array<[string, () => number]> = [
    ["1. preflight", () => runPreflightCli([])],
    ...(vo ? ([["2. align", () => runAlignCli([vo, "--format", "turns", "--out", "vo/words.json"])]] as Array<[string, () => number]>) : []),
    ...(vo ? ([["3. plan", () => runPlanCli(["vo/words.json", "--out-dir", "."])]] as Array<[string, () => number]>) : []),
    ...(vo ? ([["4. audio", () => runAudioCli(["--vo", vo, "--out", "public/audio/master.wav"])]] as Array<[string, () => number]>) : []),
    ...(comp ? ([["5. render", () => runRenderCli([comp, "out/base.mp4", "--sub", "4", ...(vo ? ["--audio", "public/audio/master.wav"] : [])])]] as Array<[string, () => number]>) : []),
    ...(fxPlan && comp ? ([["6. fx", () => runFxCli(["--cartoon", "--plan", fxPlan, "out/base.mp4", out])]] as Array<[string, () => number]>) : []),
    ...(comp ? ([["7. qa", () => runQaCli(["all", fxPlan ? out : "out/base.mp4"])]] as Array<[string, () => number]>) : []),
  ];

  for (const [label, fn] of steps) {
    console.log(`\n=== ${label} ===`);
    const code = fn();
    if (code !== 0) {
      console.error(`BUILD HALTED at ${label} (exit ${code})`);
      return code;
    }
  }
  return 0;
}

const [, , cmd, ...rest] = process.argv;
if (!cmd || cmd === "--help" || cmd === "-h") {
  printHelp();
  process.exit(0);
}
if (cmd === "build") {
  process.exit(runBuild(rest));
}
const handler = COMMANDS[cmd as keyof typeof COMMANDS];
if (!handler) {
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}
process.exit(handler(rest));
