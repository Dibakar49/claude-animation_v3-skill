# content-skill-v3

Unified **TypeScript + FFmpeg** AI video animation skill built for Remotion 4 and React Three Fiber. Replaces fragmented multi-language toolchains with a single MIT-licensed package under 10 MB (excluding `node_modules`).

## Highlights

- **Single unified import:** `@studio/engine` (`engine/index.ts`).
- **4-engine visual system:**
  - **3D Toon:** 15 `PLACES` (`PlaceLightingContext` mood isolation + `ink === 0` `outline: false` for clean floors/walls/sand), 14 balanced `MOODS` (`exposure` `+0.08..+0.28`), 84+ props, and rigged `Character3D` with VO lip-sync.
  - **Animated Maps:** `Map2D` (`geoInterpolate` great-circle routes, `travelSprite`, full India J&K/Ladakh crown via `INDIA_CROWN_RING`, `MapPin.labelSide`), `Globe3D` (shared India crown + terminator + progressive arc), `ReliefPlate` (9-band bathymetry + sonar sweep + depth legend), and `CityRoute3D` (lit procedural window `emissiveMap`, rooftop caps, streetlights, bridges, dual-layer route ribbon, `2.35` clearance).
  - **Documentary & Story Worlds:** `EvidenceBoard` (outer red highlight loop + sagging bezier strings), `VintageFilm`, `PixelStage` (stepped sky blend + glowing sun + pines + cottage + lily-pad pond), `LowpolyWorld` (sculpted biome terrain + arched plank footbridge + detailed cabin + watertight faceted alpine peaks), `CosmosSpace` (detailed Earth/Mars/Saturn + Cassini gap + `meta` diameter labels), and `CardDeckStage`.
  - **2D Motion & Data-Viz:** `BarChart2D` (ranked pills + quarter ticks + gradient glow), `LineChart2D` (cubic spline + dashed grid + Y/X `labels` + floating value pill), `ProgressRing2D` (24-tick dial + gradient stroke), and `KpiCard2D` (inline `spark` bars).
- **Color grading & smooth editing:** 16 filmic `GRADE_PRESETS` (`ColorGrade` with warmth/contrast/saturation/brightness/lift, zero grain over 3D `<View>` scenes), 12 `<SceneTransition>` kinds, `LetterboxBars`, `BeatFlash`, `SpeedLines`, `SunShafts`, `GroundGlow`, and 8 FFmpeg EDL grade presets.
- **57 deterministic post-FX** (`cli/fx.ts`) — MIT licensed with deterministic hashing (`detRand`) and filmic `colorbalance` / `curves` / `unsharp` chains.
- **Key engineering & isolation guarantees:**
  1. **Skill Lock:** generate videos inside a copied `projects/<video-name>/` directory; keep `engine/`, `cli/`, `assets/`, `templates/`, `references/`, `tests/`, and docs locked unless upgrading the skill.
  2. `cli/audio.ts` handles both directory and `.wav` file paths safely via `path.extname`.
  3. Universal **Node 18/20/22/24+** runtime via `tsx` (`"engines": { "node": ">=18" }`, `tsx --test`, `fileURLToPath(import.meta.url)`, plus `Config.setRspack` guard in `templates/remotion.config.ts`). Run CLI via `npm run studio` or `tsx cli/index.ts`.
  4. `engine/core/lipsync.ts` exports `mouthAt` and `mouthSampleAt` for VO-synced animation.
  5. `engine/index.ts` exports `aimSplit` (`offsetY = 0.22`) for split-screen 3D framing with divider `Captions` at `yPct={0.49}`.
  6. `normalizeFeatures()` in `Map2D.tsx` fixes per-ring winding on `world.topojson` (232 countries), filters separate `Siachen Glacier`, and stitches `INDIA_CROWN_RING` seamlessly in both `Map2D` and `Globe3D`.
  7. `PlaceLightingContext` disables duplicate built-in lights inside `<View>` so calibrated `MOODS` exposure stays bright and clean without clipping.

## Usage

```bash
npm install
npm run preflight
npm run typecheck
npm test
npm run studio -- render DemoHybrid out/hybrid.mp4 --entry templates/src/index.ts --public-dir assets
npm run studio -- qa all out/hybrid.mp4 --sheet out/sheet.jpg
```

See [AGENTS.md](AGENTS.md), [SKILL.md](SKILL.md), and [references/](references/) for full rules and documentation.
