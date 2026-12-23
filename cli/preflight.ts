import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type CheckStatus = "OK" | "MISS" | "INFO";
export interface CheckResult {
  name: string;
  status: CheckStatus;
  detail: string;
}

const OPTIONAL_KEYS = [
  "PIXABAY_API_KEY",
  "FREESOUND_CLIENT_ID",
  "FREESOUND_API_KEY",
  "PEXELS_API_KEY",
  "UNSPLASH_ACCESS_KEY",
  "FIRECRAWL_API_KEY",
  "ELEVENLABS_API_KEY",
] as const;

const ENV_MAP: ReadonlyArray<[RegExp, string]> = [
  [/pixabay/, "PIXABAY_API_KEY"],
  [/freesound.*(client.?id|\bid\b)/, "FREESOUND_CLIENT_ID"],
  [/freesound/, "FREESOUND_API_KEY"],
  [/pexels/, "PEXELS_API_KEY"],
  [/unsplash.*secret/, "UNSPLASH_SECRET_KEY"],
  [/unsplash/, "UNSPLASH_ACCESS_KEY"],
  [/firecrawl/, "FIRECRAWL_API_KEY"],
  [/eleven/, "ELEVENLABS_API_KEY"],
];

function cmdFirstLine(cmd: string, args: string[]): string | null {
  const res = spawnSync(cmd, args, { encoding: "utf8" });
  if (res.error || res.status !== 0) return null;
  const out = `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim();
  return out.split(/\r?\n/)[0]?.trim() || "ok";
}

export function findChromeExecutable(): string | null {
  const env = process.env.CHROME_PATH;
  if (env && fs.existsSync(env)) return env;
  const candidates = [
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export function runPreflight(rootDir: string = process.cwd()): { checks: CheckResult[]; ok: boolean } {
  const checks: CheckResult[] = [];
  const push = (name: string, status: CheckStatus, detail: string) => checks.push({ name, status, detail });

  const nodeMajor = Number(process.versions.node.split(".")[0]);
  if (Number.isFinite(nodeMajor) && nodeMajor >= 18) {
    push("node", "OK", `v${process.versions.node}`);
  } else {
    push("node", "MISS", `v${process.versions.node} (need >= 18)`);
  }

  for (const [label, cmd, args] of [
    ["npm", "npm", ["-v"]],
    ["ffmpeg", "ffmpeg", ["-version"]],
    ["ffprobe", "ffprobe", ["-version"]],
  ] as const) {
    const line = cmdFirstLine(cmd, [...args]);
    push(label, line ? "OK" : "MISS", line ?? "missing");
  }

  const totalGb = os.totalmem() / 1024 ** 3;
  const freeGb = os.freemem() / 1024 ** 3;
  push("ram", totalGb >= 4 ? "OK" : "INFO", `${freeGb.toFixed(1)} GB free / ${totalGb.toFixed(1)} GB total`);

  try {
    const st = fs.statfsSync(rootDir);
    const availGb = (st.bavail * st.bsize) / 1024 ** 3;
    push("disk", availGb >= 2 ? "OK" : "INFO", `${availGb.toFixed(1)} GB free`);
  } catch {
    push("disk", "INFO", "unavailable");
  }

  const chrome = findChromeExecutable();
  push("chrome", chrome ? "OK" : "INFO", chrome ?? "will use Remotion Chrome Headless Shell");

  const whisper = cmdFirstLine("whisper-cli", ["--help"]) ?? cmdFirstLine("whisper-cpp", ["--help"]);
  push("whisper.cpp", whisper ? "OK" : "INFO", whisper ? "installed" : "optional (align falls back cleanly)");

  const nm = ["node_modules", "templates/node_modules"].map((d) => path.join(rootDir, d)).find((p) => fs.existsSync(p));
  if (nm) {
    for (const pkg of ["remotion", "@remotion/cli", "@remotion/three", "@remotion/transitions", "three", "react"]) {
      push(`npm:${pkg}`, fs.existsSync(path.join(nm, pkg)) ? "OK" : "MISS", fs.existsSync(path.join(nm, pkg)) ? "installed" : "run npm install");
    }
  } else {
    push("node_modules", "INFO", "not installed yet (run npm install)");
  }

  const envPath = path.join(rootDir, ".env");
  if (fs.existsSync(envPath)) {
    push(".env", "OK", "present (values never printed)");
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const key of OPTIONAL_KEYS) {
      if (lines.some((l) => new RegExp(`^${key}=.+`).test(l))) {
        push(`key:${key}`, "OK", "set");
      }
    }
  } else {
    push(".env", "INFO", "optional (run: studio preflight --init-env)");
  }

  const giPath = path.join(rootDir, ".gitignore");
  const gi = fs.existsSync(giPath) ? fs.readFileSync(giPath, "utf8") : "";
  push(".gitignore:.env", /(^|\/)\*?\.env$|^\.env/m.test(gi) ? "OK" : "INFO", /(^|\/)\*?\.env$|^\.env/m.test(gi) ? "ignored" : "add .env to .gitignore");

  const ok = checks.every((c) => c.status !== "MISS");
  return { checks, ok };
}

export function createEnvTemplate(projectDir: string): string {
  fs.mkdirSync(projectDir, { recursive: true });
  const envPath = path.join(projectDir, ".env");
  const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const lines = existing ? existing.split(/\r?\n/) : [];
  if (!existing.includes("content-skill-v3")) {
    lines.unshift(
      "# Optional API keys for content-skill-v3 (stock B-roll, SFX, VO). Paste key right after '=' and save.",
      "# Leave unused keys empty. Never commit or print this file.",
    );
  }
  for (const key of OPTIONAL_KEYS) {
    if (!lines.some((l) => l.startsWith(`${key}=`))) lines.push(`${key}=`);
  }
  fs.writeFileSync(envPath, `${lines.filter((l, i, a) => i < a.length - 1 || l !== "").join("\n")}\n`, "utf8");

  ensureGitignoreEnv(projectDir);
  return envPath;
}

export function normalizeEnvFile(srcPath: string, dstPath: string): string[] {
  const cur = new Map<string, string>();
  if (fs.existsSync(dstPath)) {
    for (const line of fs.readFileSync(dstPath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const idx = trimmed.indexOf("=");
      cur.set(trimmed.slice(0, idx).trim(), trimmed.slice(idx + 1).trim());
    }
  }
  const srcText = fs.readFileSync(srcPath, "utf8").replace(/^\uFEFF/, "");
  for (const line of srcText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const m = /^([^=:]+?)\s*[=:]\s*(.+)$/.exec(trimmed);
    if (!m) continue;
    const rawKey = m[1].trim();
    const val = m[2].trim().replace(/^["']|["']$/g, "");
    const lower = rawKey.toLowerCase();
    const mapped = ENV_MAP.find(([rx]) => rx.test(lower))?.[1] ?? rawKey.replace(/\W+/g, "_").replace(/^_|_$/g, "").toUpperCase();
    cur.set(mapped, val);
  }
  fs.mkdirSync(path.dirname(path.resolve(dstPath)), { recursive: true });
  fs.writeFileSync(dstPath, [...cur.entries()].map(([k, v]) => `${k}=${v}`).join("\n") + "\n", "utf8");
  ensureGitignoreEnv(path.dirname(path.resolve(dstPath)));
  return [...cur.keys()];
}

function ensureGitignoreEnv(dir: string): void {
  const giPath = path.join(dir, ".gitignore");
  const lines = fs.existsSync(giPath) ? fs.readFileSync(giPath, "utf8").split(/\r?\n/) : [];
  let changed = false;
  for (const pat of [".env", "*.env"]) {
    if (!lines.includes(pat)) {
      lines.push(pat);
      changed = true;
    }
  }
  if (changed) fs.writeFileSync(giPath, `${lines.filter(Boolean).join("\n")}\n`, "utf8");
}

export function runPreflightCli(args: string[]): number {
  const initIdx = args.indexOf("--init-env");
  if (initIdx !== -1) {
    const target = args[initIdx + 1] && !args[initIdx + 1].startsWith("--") ? args[initIdx + 1] : process.cwd();
    const p = createEnvTemplate(target);
    console.log(`Created/updated ${p} (values kept private)`);
    return 0;
  }
  const normIdx = args.indexOf("--normalize-env");
  if (normIdx !== -1) {
    const src = args[normIdx + 1];
    const dst = args[normIdx + 2] ?? path.join(process.cwd(), ".env");
    if (!src) {
      console.error("Usage: studio preflight --normalize-env <source.env> [dest.env]");
      return 1;
    }
    const keys = normalizeEnvFile(src, dst);
    for (const k of keys) console.log(`SET ${k}`);
    return 0;
  }
  const { checks, ok } = runPreflight(process.cwd());
  for (const c of checks) {
    console.log(`${c.status.padEnd(4)} ${c.name.padEnd(28)} ${c.detail}`);
  }
  return ok ? 0 : 1;
}
