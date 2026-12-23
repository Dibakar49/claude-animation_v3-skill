# Direction Guide

Read the full script semantically before picking a style. Never route by keyword lists. Choose either one pure world or a multi-engine hybrid using `cli/plan.ts`.

## Pure vs Hybrid Routing

| Story shape | Recommended engine |
|---|---|
| Character explainer, skit, workplace, everyday story | `toon3d` (`Character3D` + `Place` + `props`) |
| Borders, corridors, trade routes, geopolitics | `maps` (`Map2D`, `ReliefPlate`, `Globe3D`, `CityRoute3D`) |
| Archival case, history, crime, investigation | `story` (`EvidenceBoard`, `VintageFilm`) |
| Gaming, retro, allegory, self-improvement | `story` (`PixelStage`) |
| Science scale, space, systems | `story` (`CosmosSpace`, `LowpolyWorld`) |
| SaaS stats, lists, KPIs, product demos | `story` (`CardDeckStage`) + `fx/charts.tsx` |
| Explainer with host + proof | Hybrid 4-phase flow using `SplitScreen2D` |

## 4-Phase Split-Screen Flow

1. Hook (`0–3s`): full-screen `Character3D` in a dressed `Place`.
2. Proof: full-screen `Map2D`, `EvidenceBoard`, `Globe3D`, or `CardDeckStage`.
3. Synthesis: `SplitScreen2D` with visual proof in `top` and host in `bottom`.
4. Payoff: full-screen `Character3D` with `LedCounter` or `BarChart2D`.

Always frame the host inside `SplitScreen2D` `bottom` using `aimSplit(from, HEAD, 48, 0.22)` so the head and torso sit centered in the lower half. Never use full-screen `offsetY <= 0` inside split mode.

## Safe Zones & Captions

- Full-screen (`9:16`): use `SAFE_ZONES_9x16`. Captions render via `Captions` (all-white, bold, black outline, `yPct={0.7}`, no pop/scale).
- Split-screen (`50/50`): use `SAFE_ZONES_SPLIT` inside `topHud` / `bottomHud`. Place `Captions` on the divider with `yPct={0.49}`.
- Keep 2D map sprites (`ship`, `plane`, `flag`, `dot`) strictly on maps. Use `Character3D` for host and dialogue shots.

## Plan Validation

Run `npm run studio -- plan --catalog` to inspect supported engines, moods, places, and transition presets. Validate a project plan JSON with `npm run studio -- plan --validate plan.json`.
