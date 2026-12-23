# Editing, Timeline & EDL Guide

All compositions render at `1080×1920` (9:16) and `30 fps` using deterministic frame-driven timing from `remotion` (`useCurrentFrame`, `useVideoConfig`, `interpolate`, `spring`).

## Unified Remotion Imports

Import everything from `@studio/engine` (`engine/index.ts`):

- **Timeline:** `Sequence`, `Series`, `TransitionSeries`, `useFonts`, `SUB`, `subFrame`, `GESTURE_FRAMES`, `GESTURE_LEAD`, `HEAD_TRAIL`, `FACE_LEAD`, `DISSOLVE`, `msToFrame`, `beat`, `easeOut`, `easeInOut`, `easeBack`.
- **Camera:** `aim`, `aimSplit`, `poseAt`, `withShake`, `near`, `panned`, `snapShadowCenter`, `castLightRig`, `SHOTS`.
- **Split & Motion:** `SplitScreen2D`, `Badge2D`, `BRollCard`, `CutawayWipe`, `Entrance2D`.
- **View:** `View`, `LookLights`, `LookSky`, `CastLight`, `shotLight`, `applyToon`.

## Word Alignment

Generate word timestamps (`[text, onsetS, endS]`) using:

```bash
npm run studio -- align --audio vo.wav --script script.txt --out words.json
```

When `whisper.cpp` is unavailable, `align` falls back cleanly to proportional script timing from `--script` and the WAV duration.

Drive host lip-sync with `mouthAt(words, t, "smile")` (or `mouthSampleAt(words, t)` for continuous openness). Drive dialogue captions with `Captions` and `makeChunks(words, pictureEnd, fps)`.

## Raw Footage & EDL Cutting

Use `cli/edl.ts` to cut talking-head footage and B-roll deterministically from an EDL JSON specification:

```bash
npm run studio -- edl cut.json out/cut.mp4
```

Key options live in `npm run studio -- edl --help`. Never hand-edit frame offsets without updating the EDL file so cuts remain repeatable.

## Rendering & Motion Blur

```bash
npm run studio -- render DemoHybrid out/demo.mp4 --entry templates/src/index.ts --public-dir assets --audio out/master.wav
```

- Always renders with `--gl=angle --timeout=240000`.
- Runs `npx tsc --noEmit` first unless `--skip-typecheck` is passed.
- Uses an OS-backed GPU lock (`remotion-gpu.lock`) so concurrent WebGL renders cannot corrupt frames.
- Pass `--sub 4` for 4× subframe `tmix` motion blur on fast camera whips.
- Keep `--concurrency <= 4` on 8 GB RAM machines.
