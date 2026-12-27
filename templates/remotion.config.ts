import fs from "node:fs";
import path from "node:path";
import { Config } from "@remotion/cli/config";

/**
 * Resolve `engine/index.ts` safely when Remotion CLI bundles this config to CJS
 * inside `node_modules/@remotion/...` (where ESM URL helpers are undefined and
 * module-relative paths point inside `node_modules`).
 */
function resolveEngineEntry(extraRoots: ReadonlyArray<string | undefined> = []): string {
  const envPath = process.env.STUDIO_ENGINE_ENTRY;
  if (envPath && fs.existsSync(envPath)) {
    return path.resolve(envPath);
  }

  const startDirs = [
    ...extraRoots.filter((d): d is string => typeof d === "string" && d.length > 0),
    process.cwd(),
  ];

  for (const startDir of startDirs) {
    let dir = path.resolve(startDir);
    for (let depth = 0; depth < 7; depth++) {
      const candidate = path.join(dir, "engine", "index.ts");
      if (fs.existsSync(candidate)) {
        return candidate;
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }

  return path.resolve(process.cwd(), "engine", "index.ts");
}

// Guard Rspack bundler for Node 18 compatibility
if (typeof (Config as { setRspack?: (v: boolean) => void }).setRspack === "function") {
  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 20) Config.setRspack(true);
}
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
Config.overrideWebpackConfig((current) => {
  const engineEntry = resolveEngineEntry([current.context]);
  return {
    ...current,
    resolve: {
      ...current.resolve,
      alias: {
        ...(current.resolve?.alias ?? {}),
        "@studio/engine": engineEntry,
      },
    },
  };
});
