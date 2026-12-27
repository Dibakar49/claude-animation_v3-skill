# Editing, Timeline & EDL Guide

All compositions render at `1080×1920` (9:16) and `30 fps` using deterministic frame-driven timing from `remotion` (`useCurrentFrame`, `useVideoConfig`, `interpolate`, `spring`).

## Unified Remotion Imports

Import everything from `@studio/engine` (`engine/index.ts`):

- **Timeline:** `Sequence`, `Series`, `TransitionSeries`, `useFonts`, `SUB`, `subFrame`, `GESTURE_FRAMES`, `GESTURE_LEAD`, `HEAD_TRAIL`, `FACE_LEAD`, `DISSOLVE`, `msToFrame`, `beat`, `easeOut`, `easeInOut`, `easeBack`.
- **Camera:** `aim`, `aimSplit`, `poseAt` (`DOLLY_ZOOM`, `CRASH_ZOOM`, `DRIFT_ORBIT`, `ZOOM_PUNCH`, `SWOOP`, `WHIP`, ...), `withShake`, `handheldBreath`, `dollyZoomCam`, `orbitPushCam`, `near`, `panned`, `snapShadowCenter`, `castLightRig`, `SHOTS`.
- **Cuts & Transitions:** `CutReel`, `computeCutReelLayout`, `TransitionPair` (11 dual-clip lockstep transitions), `WhipCutOverlay`, `TimecodeHud2D`, `SceneTransition` (28 kinds + `TRANSITION_PRESETS`), `JumpCutZoom`, `ImpactFreeze`, `BeatPulse`, `PunchCrop2D`, `MatchCutAnchor`, `PictureInPicture2D`, `SplitWipeReveal2D`, `CameraShake2D`.
- **VO-Driven Pacing & Time:** `detectWordBeats`, `buildPacingPlan` (`viralFast`, `documentary`, `animeImpact`, `explainerClean`), `auditPacingHealth`, `computeJLCutOffsets`, `speedRampTime`, `EASING_CURVES` (14 curves), `animateKeyframes`, `animateVec3Keyframes`, `catmullRomV3`.
- **Split & Motion:** `SplitScreen2D` (`animateRatio`, `dividerLabel`, `neon`/`dashed`/`double`), `MultiSplit2D` (`stack3`, `grid2x2`, `pip`, `lShape`, `split60_40`, `split35_65`), `Badge2D`, `BRollCard`, `CutawayWipe`, `Entrance2D`.
- **View:** `View`, `LookLights`, `LookSky`, `CastLight`, `shotLight`, `applyToon`.

## Pro Shorts Editing Playbook

1. **Drive Cuts from VO Beats (Never Guess Timings):**
   - Call `buildPacingPlan(WORDS, totalDurationS, fps, style)` to auto-snap scene cuts to speech pauses, sentence ends, numbers, and emphasis words (`!`, ALL-CAPS).
   - Feed `plan.jumpCutFrames` into `<JumpCutZoom>`, `plan.pulseFrames` into `<BeatPulse>`, and `plan.impactFrames` into `<ImpactFreeze>` for retention-grade pacing (1.8–2.6s rhythm in `viralFast`, 3.2–4.5s in `documentary`).
2. **Use `CutReel` for Zero-Gap Overlaps:**
   - Wrap multi-scene compositions in `<CutReel clips={[...]} />` instead of hand-calculating `from={45 - 4}`. It enforces clean transition overlaps with zero single-frame black flashes.
3. **J-Cut / L-Cut Audio Flow:**
   - Use `computeJLCutOffsets(clips, fps, 200, 160)` so the next scene's audio leads the visual cut by ~150–260ms (J-cut) or trails past the cut (L-cut).
4. **Transition Pairing Matrix (`TRANSITION_PRESETS`):**
   - **Hook → Body (`viralHook`):** `zoomPunch` (`inFrames: 7`, `overshoot: true`) or `swishBlur`.
   - **Host → Map / Globe (`mapJump`):** `diagonalWipe` with `edgeGlow: "#ffd23f"` or `whipLeft`/`whipUp`.
   - **Map → Evidence / Data (`dataFlip`):** `cardFlip`, `pageTurn`, or `splitOpen`.
   - **Documentary / Flashback (`docReveal`):** `filmFlash`, `flashBurn`, or `lumaDrop`.
   - **Payoff / Anime Hit (`animeHit`):** `zoomThrough` or `spinWhip` + `<ImpactFreeze>` / `<BeatPulse>`.
5. **Speed Ramping (`speedRampTime`):**
   - Pass `const t = speedRampTime(frame, fps, [{ fromFrame: 30, toFrame: 48, speed: 0.25 }])` into 3D scenes, `Character3D`, and camera rigs for smooth slow-mo impacts and 2× speed-whips.

## Word Alignment

Generate word timestamps (`[text, onsetS, endS]`) using:

```bash
npm run studio -- align --audio vo.wav --script script.txt --out words.json
```

When `whisper.cpp` is unavailable, `align` falls back cleanly to proportional script timing from `--script` and the WAV duration.

Drive host lip-sync with `mouthAt(words, t, "smile")` (or `mouthSampleAt(words, t)` for continuous openness). Drive dialogue captions with `Captions` and `makeChunks(words, pictureEnd, fps)`.

## Raw Footage & EDL Cutting

Use `cli/edl.ts` to cut talking-head footage and B-roll deterministically (with optional per-range `transition: { kind, durationS }` for 12 FFmpeg `xfade` + `acrossfade` cuts) from an EDL JSON specification:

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
