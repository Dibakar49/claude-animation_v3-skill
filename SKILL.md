---
name: content-skill-v3
description: Unified TypeScript + FFmpeg AI video animation skill for 9:16 vertical Shorts (3D Toon, Maps, Evidence Board, Vintage Film, Pixel, Low-Poly, Cosmos, Card Deck, 57 deterministic Post-FX, EDL, Audio & QA).
license: MIT
---

# content-skill-v3

One package. One language (TypeScript + FFmpeg). One unified import (`@studio/engine`). MIT licensed with zero Python dependencies or external vision SDKs.

## 1. Quick Start

```bash
npm install
npm run preflight          # Node, FFmpeg, RAM, disk, Chrome, packages
npm run typecheck          # tsc --noEmit
npm test                   # unit + CLI + 57-FX + geometry tests
```

## 2. Project Workflow (Every Video)

1. **Plan semantically** — read the full script before choosing a pure engine or multi-engine hybrid (never hardcode topics or keyword-match). Validate with `npm run studio -- plan --validate plan.json`. See [references/direction.md](references/direction.md).
2. **Scaffold (Skill Lock)** — copy `templates/` into a separate `projects/<video-name>/` directory; only edit inside `projects/<video-name>/` (`src/Root.tsx` + scene TSX, `plan/`, `public/broll/`, `public/audio/`, `out/`). Never mutate `engine/`, `cli/`, `assets/`, `templates/`, or docs while producing a video.
3. **Align VO** — generate word timestamps `[word, onsetS, endS]` with `npm run studio -- align --audio vo.wav --script script.txt --out words.json`.
4. **Compose** — import everything from `@studio/engine` (`engine/index.ts`). Drive captions with `Captions` and lip-sync with `mouthAt(WORDS, t, "smile")`.
5. **Audio** — generate procedural SFX/track and normalize VO mix to `-14.0 LUFS / -1.0 dBTP` via `cli/audio.ts`.
6. **Render** — always render via `npm run studio -- render <CompId> out/final.mp4 --entry src/index.ts --public-dir ../assets --audio out/master.wav` (`--gl=angle --timeout=240000`, GPU-locked, `--concurrency <= 4` on 8 GB hosts).
7. **QA & Inspect** — run `npm run studio -- qa all out/final.mp4 --sheet out/sheet.jpg` and visually open `out/sheet.jpg` (or stills) via `read_file` before delivering.

## 3. Core CLI Commands

| Command | Purpose |
|---|---|
| `studio preflight` | Verify Node, FFmpeg, Chrome, RAM, disk, npm deps |
| `studio plan --catalog` / `--validate` | Inspect engines/moods/places and validate plans |
| `studio align --audio vo.wav --script s.txt` | Word timestamps (Whisper fallback to script timing) |
| `studio edl cut.json out.mp4` | Deterministic raw footage / B-roll EDL cutting (8 grade presets) |
| `studio audio sfx\|track\|--vo` | Procedural SFX, backing track (dir or `.wav`), `-14 LUFS` mix |
| `studio fx --list` / `--dry-run` | 57 commercial-safe deterministic post-FX |
| `studio render <Comp> <out> [--still N]` | Typechecked, GPU-locked WebGL render + optional `--sub 4` blur |
| `studio qa loudness\|flicker\|pacing\|sheet\|scan\|all` | Automated broadcast + visual contact-sheet QA |

## 4. Non-Negotiable Rules

- **Skill Lock & Project Isolation:** never edit `SKILL.md`, `AGENTS.md`, `README.md`, `LICENSE`, `references/`, `engine/`, `cli/`, `assets/`, `templates/`, or `tests/` when generating a video unless asked to upgrade the skill. Never write B-roll into `templates/public/broll/` or edit `templates/src/` directly.
- **100% Determinism:** zero `Math.random()`, `Date.now()`, `performance.now()`, or `new Date()` in `engine/`, `templates/src/`, or render-time code.
- **Safe Zones & Split Framing:** use `SAFE_ZONES_SPLIT` inside `SplitScreen2D` (`topHud`/`bottomHud`) and `SAFE_ZONES_9x16` in full-screen. Inside `SplitScreen2D` `bottom`, always use `aimSplit(from, HEAD, 48, 0.22)` so the head and torso sit centered in the lower half (never `offsetY <= 0`). Put `Captions` all-white with no pop/scale on the divider (`yPct={0.49}`) in split mode and `yPct={0.7}` in full-screen.
- **Map Sprites Stay on Maps:** 2D map sprites (`ship`, `plane`, `flag`, `dot`) belong strictly inside `Map2D`/`ReliefPlate`/`Globe3D`. Use `Character3D` for host shots.
- **No Grain Over 3D:** never layer procedural grain over `<View>` scenes.
- **AI Semantic Routing:** never hardcode demo topics or use keyword matching; validate plans with `studio plan --validate`.
- **WebGL, Hygiene & Verification:** always pass `--gl=angle --timeout=240000`, run `npm run typecheck` before bundling and `npm test` before shipping, visually inspect renders, and never commit `.env` or reference frames.
- **Node 18+ Universal Runtime (`tsx`):** `package.json` declares `"engines": { "node": ">=18" }` and uses `tsx` / `tsx --test` (plus `path.dirname(fileURLToPath(import.meta.url))` instead of `import.meta.dirname` in `cli/` and `tests/`). Keep the `typeof Config.setRspack === "function"` guard in `templates/remotion.config.ts`. Run the CLI via `npm run studio` or `tsx cli/index.ts` (not `./cli/index.ts` directly on Node 18/20).
- **Single Asset Store:** keep `assets/data/world.topojson` (232 countries) and `assets/fonts/` (7 OFL TTFs) once under `assets/` with zero external vision SDK deps.

## 5. Engines at a Glance

- **`toon3d`:** `Character3D`, `STICK_HYBRID`, 15 `PLACES` (`PlaceLightingContext` prevents double-lighting inside `<View>`, and `ink === 0` sets `userData={{ outline: false }}` on `Block`/`Cyl`/`KitInked` for clean floors/walls/sand), 14 balanced `MOODS` (`exposure` `+0.08..+0.28`), 84+ props (`LedCounter`, `Gauge`, `Clock`, `Boiler`, `DamWall`, ...), `materials`, `ik`, `worldKit`, `vehicleKit`.
- **`maps`:**
  - `Map2D`: `d3-geo` + `geoInterpolate` great-circle routes, `travelSprite`, per-ring winding normalization, full India northern crown (`INDIA_CROWN_RING` up to `37.08°N` covering J&K, Gilgit-Baltistan, Siachen, Shaksgam & Aksai Chin/Ladakh; filters separate `Siachen Glacier` polygon; `INDIA_CROWN_OUTER` removes interior seam), and `MapPin.labelSide` (`"left"`/`"right"`).
  - `Globe3D`: 3D terminator, progressive great-circle arc, shares `buildIndiaCrownFeature` + `buildIndiaCrownOuterLine`.
  - `ReliefPlate`: 9-band hypsometric bathymetry fills, depth labels (`-1100m` outer to `-7700m` inner), radar crosshairs, sonar sweep, compass rose, and depth elevation legend bar.
  - `CityRoute3D`: procedural glowing window `emissiveMap`, rooftop caps, streetlights, riverbank promenade, glowing bridge rails, dual-layer route ribbon + moving beads, and `2.35` route clearance for buildings and trees.
- **`story`:**
  - `EvidenceBoard`: outer rotated red oval highlight clear of card text, sagging bezier red strings, masking tape, vignette.
  - `VintageFilm`: archival grading/gate treatment.
  - `PixelStage`: stepped `day`/`dawn`/`night` sky with horizontal midpoint blend, glowing sun/moon, flying pixel birds, 3-layer stepped ridges, multi-tier pines, cottage + glowing window + chimney smoke, fence posts, wildflowers, reeds/lily-pad pond, optional `scanlines`.
  - `LowpolyWorld`: sculpted biome vertex-colored terrain, meandering river, arched plank footbridge with posts, cabin with overhanging eaves + mullioned amber window + stone chimney, bright sunlit clouds, watertight faceted snow-capped peaks (`buildAlpinePeakGeo`).
  - `CosmosSpace`: orbital ellipses, asteroid belt, detailed Earth/Mars/Saturn (multi-band gas stripes + Cassini gap rings), optional `meta` diameter subtitles.
  - `CardDeckStage`: spring-driven themed metric cards.
- **`edit` & `fx`:** `View`, `ColorGrade` (16 filmic presets + warmth/contrast/saturation/brightness/lift), `SceneTransition` (12 transitions), `LetterboxBars`, `BeatFlash`, `SpeedLines`, `SunShafts`, `GroundGlow`, `SplitScreen2D`, `BRollCard`, `CutawayWipe`, `BarChart2D` (ranked pills, quarter ticks, gradient glow bars), `LineChart2D` (cubic spline `smoothSplinePath`, dashed gridlines, Y/X `labels`, ringed dots, multi-stop area fill, floating value pill), `ProgressRing2D` (24-tick precision dial, `linearGradient`), `KpiCard2D` (corner glow, inline `spark`), `CARD_THEMES`, `PostFX`, `Captions`.

## 6. Reference Index

- [references/direction.md](references/direction.md) — semantic routing, 4-phase flow, safe zones
- [references/editing-and-edl.md](references/editing-and-edl.md) — Remotion timeline, alignment, EDL, rendering
- [references/effects-and-fx.md](references/effects-and-fx.md) — 57 post-FX & in-engine visual FX
- [references/toon3d.md](references/toon3d.md) — characters, lip-sync, 15 places, 84+ props, moods
- [references/maps-and-story.md](references/maps-and-story.md) — maps, globe, city route, documentary & story worlds
- [references/audio-and-qa.md](references/audio-and-qa.md) — procedural audio, `-14 LUFS`, QA & pre-release checklist
