# Audio & QA Guide

Every Short ships with synthesized/mixed audio normalized to broadcast loudness (`-14.0 LUFS` integrated, `-1.0 dBTP` true peak) and verified by automated QA plus visual contact-sheet inspection.

## Procedural SFX & Backing Track (`cli/audio.ts`)

```bash
# Generate 10 procedural UI/transition SFX WAVs
npm run studio -- audio sfx out/sfx

# Generate a backing track (accepts either a directory or .wav path)
npm run studio -- audio track out/track.wav
npm run studio -- audio track out/audio-dir/

# Mix VO + backing track + normalize to -14 LUFS / -1 dBTP
npm run studio -- audio --vo vo.wav --out out/master.wav
```

`cli/audio.ts` handles both directory outputs (`out/audio-dir/` → `out/audio-dir/track.wav`) and explicit `.wav` file paths (`out/track.wav`) safely via `path.extname`.

## Automated QA (`cli/qa.ts`)

```bash
# Loudness check (integrated LUFS & true peak dBTP)
npm run studio -- qa loudness out/master.wav

# Flicker / dark-frame scan
npm run studio -- qa flicker out/final.mp4

# Pacing / cut rhythm check
npm run studio -- qa pacing out/final.mp4

# 2 fps contact sheet JPEG for visual inspection
npm run studio -- qa sheet out/final.mp4 out/sheet.jpg

# Reference clip scan (duration, fps, loudness, shot rhythm)
npm run studio -- qa scan reference.mp4

# Run all checks together
npm run studio -- qa all out/final.mp4 --sheet out/sheet.jpg
```

Always open `out/sheet.jpg` with your image viewer (`read_file`) to confirm zero caption overlap, zero face cropping in `SplitScreen2D`, and clean scene transitions before shipping.

## Pre-Release Checklist

1. `npm run typecheck` exits `0`.
2. `npm test` passes 100%.
3. Determinism grep shows zero `Math.random()`, `Date.now()`, `performance.now()`, or `new Date(` in `engine/`.
4. `qa all` passes loudness (`-14 LUFS` target), flicker, and pacing.
5. Contact sheet inspected visually.
