import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findChromeExecutable } from "./preflight.ts";

const DEFAULT_LOCK = path.join(os.tmpdir(), "remotion-gpu.lock");

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Exclusive OS-backed GPU lock (one WebGL render at a time; prevents lost GL state / dark frames). */
export async function withGpuLock<T>(fn: () => T | Promise<T>, lockPath = DEFAULT_LOCK, waitMs = 120_000): Promise<T> {
  const start = Date.now();
  let fd: number | null = null;
  while (fd === null) {
    try {
      fd = fs.openSync(lockPath, "wx");
      fs.writeFileSync(fd, `${process.pid}\n`, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      try {
        const pid = Number(fs.readFileSync(lockPath, "utf8").trim());
        if (!Number.isFinite(pid) || pid <= 0 || !isPidAlive(pid)) {
          fs.unlinkSync(lockPath);
          continue;
        }
      } catch {
        // race retry
      }
      if (Date.now() - start > waitMs) throw new Error(`Timed out waiting for GPU lock at ${lockPath}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  const cleanup = () => {
    try {
      if (fd !== null) fs.closeSync(fd);
    } catch {
      // ignore
    }
    try {
      fs.unlinkSync(lockPath);
    } catch {
      // ignore
    }
  };
  try {
    return await fn();
  } finally {
    cleanup();
  }
}

export function buildTmixFilter(sub = 4, fps = 30): string {
  const weights = Array.from({ length: sub }, () => "1").join(" ");
  return `tmix=frames=${sub}:weights='${weights}',select='eq(mod(n\\,${sub})\\,${sub - 1})',setpts=N/${fps}/TB`;
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i !== -1 ? args[i + 1] : undefined;
}

export function runRenderCli(args: string[]): number {
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log("Usage: studio render <CompId> <out.(mp4|png|jpg)> [--entry src/index.ts] [--sub 1|4] [--fps 30] [--scale 1] [--concurrency 4] [--crf 16] [--still frame] [--audio master.wav] [--skip-typecheck]");
    return args.length ? 0 : 1;
  }

  const skip = new Set<number>();
  for (const f of ["--entry", "--sub", "--fps", "--scale", "--concurrency", "--crf", "--still", "--audio", "--timeout", "--public-dir"]) {
    const i = args.indexOf(f);
    if (i !== -1) { skip.add(i); skip.add(i + 1); }
  }
  const positional = args.filter((a, i) => !a.startsWith("--") && !skip.has(i));
  const compId = positional[0];
  const outArg = positional[1];
  if (!compId || !outArg) {
    console.error("Usage: studio render <CompId> <out.(mp4|png|jpg)>");
    return 1;
  }

  const entry = flag(args, "--entry") ?? "src/index.ts";
  const sub = Number(flag(args, "--sub") ?? "1");
  const fps = Number(flag(args, "--fps") ?? "30");
  const scale = Number(flag(args, "--scale") ?? "1");
  const concurrency = Number(flag(args, "--concurrency") ?? "4");
  const crf = Number(flag(args, "--crf") ?? "16");
  const timeout = flag(args, "--timeout") ?? "240000";
  const stillFrame = flag(args, "--still");
  const audio = flag(args, "--audio");
  const publicDir = flag(args, "--public-dir");
  const publicFlags = publicDir ? [`--public-dir=${path.resolve(publicDir)}`] : [];
  const outPath = path.resolve(outArg);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  // Gate: strict TypeScript check before bundling/rendering
  if (!args.includes("--skip-typecheck")) {
    const tc = spawnSync("npx", ["tsc", "--noEmit"], { stdio: "inherit" });
    if (tc.status !== 0) {
      console.error("Render halted: tsc --noEmit failed.");
      return tc.status ?? 1;
    }
  }

  const chrome = findChromeExecutable();
  const browserFlags = chrome ? [`--browser-executable=${chrome}`] : [];
  const tmpSub = path.join(os.tmpdir(), `studio-sub-${process.pid}.mp4`);
  const tmpPic = audio ? path.join(os.tmpdir(), `studio-pic-${process.pid}.mp4`) : outPath;

  let code = 0;
  // Acquire exclusive lock synchronously (wait with Atomics.wait if another render is active)
  const lockStart = Date.now();
  const waitMs = 120_000;
  const pauseBuf = new Int32Array(new SharedArrayBuffer(4));
  let lockFd: number | null = null;
  while (lockFd === null) {
    try {
      lockFd = fs.openSync(DEFAULT_LOCK, "wx");
      fs.writeFileSync(lockFd, `${process.pid}\n`, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      try {
        const pid = Number(fs.readFileSync(DEFAULT_LOCK, "utf8").trim());
        if (!Number.isFinite(pid) || pid <= 0 || !isPidAlive(pid)) {
          fs.unlinkSync(DEFAULT_LOCK);
          continue;
        }
      } catch {
        // race retry
      }
      if (Date.now() - lockStart > waitMs) {
        console.error(`Timed out waiting for GPU lock at ${DEFAULT_LOCK}`);
        return 1;
      }
      Atomics.wait(pauseBuf, 0, 0, 250);
    }
  }

  try {
    if (stillFrame !== undefined) {
      const res = spawnSync(
        "npx",
        ["remotion", "still", entry, compId, outPath, `--frame=${stillFrame}`, `--scale=${scale}`, "--gl=angle", `--timeout=${timeout}`, ...publicFlags, ...browserFlags],
        { stdio: "inherit" },
      );
      code = res.status ?? 1;
      return code;
    }

    const renderTarget = sub > 1 ? tmpSub : tmpPic;
    const r = spawnSync(
      "npx",
      [
        "remotion", "render", entry, compId, renderTarget,
        "--gl=angle", `--timeout=${timeout}`, `--concurrency=${concurrency}`,
        "--codec=h264", `--crf=${crf}`, "--pixel-format=yuv420p", `--scale=${scale}`,
        "--muted", ...publicFlags, ...browserFlags,
      ],
      { stdio: "inherit" },
    );
    if (r.status !== 0) return r.status ?? 1;

    if (sub > 1) {
      const tm = spawnSync(
        "ffmpeg",
        ["-y", "-v", "error", "-i", tmpSub, "-vf", buildTmixFilter(sub, fps), "-r", String(fps), "-c:v", "libx264", "-crf", String(crf), "-pix_fmt", "yuv420p", tmpPic],
        { stdio: "inherit" },
      );
      if (tm.status !== 0) return tm.status ?? 1;
    }

    if (audio) {
      const mx = spawnSync(
        "ffmpeg",
        ["-y", "-v", "error", "-i", tmpPic, "-i", path.resolve(audio), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", outPath],
        { stdio: "inherit" },
      );
      if (mx.status !== 0) return mx.status ?? 1;
    }
    console.log(`rendered ${outPath} (sub=${sub}, gl=angle, crf=${crf})`);
    return 0;
  } finally {
    fs.rmSync(tmpSub, { force: true });
    if (audio) fs.rmSync(tmpPic, { force: true });
    if (lockFd !== null) {
      try { fs.closeSync(lockFd); } catch { /* ignore */ }
      try { fs.unlinkSync(DEFAULT_LOCK); } catch { /* ignore */ }
    }
  }
}
