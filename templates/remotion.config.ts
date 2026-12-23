import { Config } from "@remotion/cli/config";

// Guard Rspack bundler for Node 18 compatibility
if (typeof (Config as { setRspack?: (v: boolean) => void }).setRspack === "function") {
  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 20) Config.setRspack(true);
}
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
