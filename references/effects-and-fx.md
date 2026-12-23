# Effects & Post-FX Guide

`content-skill-v3` includes **57 commercial-safe deterministic post-FX** in `cli/fx.ts` plus in-engine 2D/3D overlays in `engine/fx/`.

## 57 Deterministic Post-FX (`cli/fx.ts`)

Categories:
- **Camera (11):** push, whip, shake, drift, dolly, dutch, zoom-burst, pan, snap, parallax, breathe.
- **Type (12):** kinetic slam, typewriter, highlight wipe, underline draw, stamp, counter roll, mask reveal, subtitle card, callout tag, ticker, chapter card, lower-third.
- **UI (23):** pop cards, pills, badges, progress bars, notification toasts, checklists, comparison splits, pointer rings, search bars, metric deltas, timeline pins, and related HUD widgets.
- **Grade (11):** warm cinema, teal-orange, moody dusk, archive sepia, monochrome, crisp studio, neon night, faded film, soft pastel, punchy social, clean neutral.

Inspect or verify all 57 effects without rendering:

```bash
npm run studio -- fx --list
npm run studio -- fx --dry-run
```

Every effect uses pure deterministic hashing (`detRand`) with MIT-licensed FFmpeg filters.

## In-Engine FX (`engine/fx/`)

- **`kinetic.tsx`:** frame-synced kinetic headline overlays.
- **`callouts.tsx`:** arrow callouts, spotlight rings, and pointer tags.
- **`charts.tsx`:** `Counter2D`, `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `KpiCard2D`, and `CARD_THEMES` (`pop`, `mono`, `glow`, `paper`, `ember`, `editorialLight`, `darkDoc`, `midnight`, `studioBlue`, `warmCream`).
- **`particles3d.tsx`:** deterministic 3D steam, sparks, dust motes, and snow.
- **`post3d.tsx`:** `PostFX` WebGL pipeline for `View` scenes.

Never layer procedural film grain over 3D `<View>` scenes because it smears inverted-hull ink outlines.
