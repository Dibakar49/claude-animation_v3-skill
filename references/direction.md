# Direction & Semantic Engine Routing Guide

Read the full script semantically before picking a style. Never route by keyword lists. Choose either one pure world or a multi-engine hybrid using `cli/plan.ts`.

## Pure vs Hybrid Engine Routing

| Story shape | Recommended engine & Track 1–4 modules |
|---|---|
| Character explainer, skit, workplace, everyday story | `toon3d` (`Character3D` + `Place` + `ACTING_PRESETS` + `computeCharacterEntrance` + `EmoteBubble3D`) |
| News, debate, legal/court, podcast, sci-fi, cyber host | `toon3d` broadcast stages (`NewsroomDesk3D`, `PodcastDesk3D`, `CourtroomStage3D`, `CyberRooftop3D`, `StudioStage3D`, `SpaceStationDeck3D`, `choreographDialogue`) |
| Borders, corridors, trade routes, defense, geopolitics | `maps` (`Map2D`, `ReliefPlate`, `Globe3D`, `CityRoute3D`, `evaluateMapCameraTour`, `GeopoliticsHud2D`, `TacticalZoneRing2D`, `SplitCountryCompare2D`, `TimelineYearScrubber2D`) |
| Archival case, history, crime, investigation | `story` (`EvidenceBoard`, `VintageFilm`, `DossierStage2D`, `NewspaperFrontPage2D`, `PolaroidWallStage2D`, `BookPageFlipStage2D`) |
| Tech, coding, engineering, system design, tutorials | `story` (`BlueprintStage2D`, `TerminalHackerStage2D`, `WhiteboardExplainStage2D`) + `motionUltra` (`CodeDiffCard2D`, `BrowserWindowCard2D`, `SearchBarReveal2D`) |
| Gaming, retro, allegory, comic action | `story` (`PixelStage`, `ComicPanelStage2D`) + `vfx2d`/`vfxUltra` (`AnimeImpactFrame2D`, `HitStopFlash2D`, `SpeedTunnel2D`, `ComicHalftone2D`) |
| Science scale, space, systems | `story` (`CosmosSpace`, `LowpolyWorld`) + `particles3d` (`AuroraRibbon3D`, `OrbitalSparks3D`, `EnergyArc3D`) |
| SaaS stats, finance, rankings, comparisons, KPIs | `motionCards` / `motionGraphics` / `motionUltra` (`BentoGrid2D`, `CompareCard2D`, `LeaderboardCard2D`, `RadarChart2D`, `DonutChart2D`, `AnimatedCounterRoll2D`, `PollResultCard2D`) + `CardDeckStage` |
| Explainer with host + proof | Hybrid 4-phase flow using `SplitScreen2D` or `MultiSplit2D` + `TransitionPair` |

## 4-Phase Split-Screen Flow

1. **Hook (`0–3s`):** Full-screen `Character3D` in a dressed `Place` or broadcast stage (`NewsroomDesk3D`, `StudioStage3D`) with `computeCharacterEntrance` + `JumpCutZoom` or `BeatPulse`.
2. **Proof:** Full-screen `Map2D` (`TacticalZoneRing2D` / `FlightArcHud2D`), `EvidenceBoard`, `NewspaperFrontPage2D`, `DossierStage2D`, or `BentoGrid2D` / `CompareCard2D` — joined via `TransitionPair`.
3. **Synthesis:** `SplitScreen2D` (or `MultiSplit2D`) with visual proof/chart in `top` and host in `bottom`, accented with `LowerThird2D` or `VfxLayerStack2D`.
4. **Payoff:** Full-screen `Character3D` with `LedCounter`, `AnimatedCounterRoll2D`, or `SplitBeforeAfterStage2D` and `ImpactFreeze` / `ShockwaveRing2D` on the final beat.

Always frame the host inside `SplitScreen2D` `bottom` using `aimSplit(from, HEAD, 48, 0.22)` so the head and torso sit centered in the lower half. Never use full-screen `offsetY <= 0` inside split mode.

## Safe Zones & Captions

- Full-screen (`9:16`): use `SAFE_ZONES_9x16`. Captions render via `Captions` (all-white, bold, black outline, `yPct={0.7}`, no pop/scale).
- Split-screen (`50/50`): use `SAFE_ZONES_SPLIT` inside `topHud` / `bottomHud`. Place `Captions` on the divider with `yPct={0.49}`.
- Keep 2D map sprites (`ship`, `plane`, `flag`, `dot`) strictly on maps. Use `Character3D` for host and dialogue shots.
- Use `buildPacingPlan()` and `auditPacingHealth()` on word timestamps to keep cut rhythm tight (no dead gaps > 3s).

## Plan Validation

Run `npm run studio -- plan --catalog` to inspect supported engines, moods, places, and transition presets. Validate a project plan JSON with `npm run studio -- plan --validate plan.json`.

## 17-Technique Engine Routing Matrix (`engine/edit/principles.tsx`)

| # | Technique | Primary `@studio/engine` API | Best Engine Usage |
|---|---|---|---|
| 1 | Ease Out | `computeEaseOut`, `EASING_CURVES.outCubic/outExpo` | UI cards, captions, smooth text/pop-ups |
| 2 | Overshoot | `computeOvershoot`, `EASING_CURVES.outBack` | Cartoon bounces, badges, playful UI pops |
| 3 | Stagger | `computeStagger`, `StaggerGroup2D` | Lists, Bento grids, multi-card entries |
| 4 | Cascade | `computeCascade`, `CascadeGroup2D` | Domino/wave chain reactions (`down`, `centerOut`) |
| 5 | Anticipation | `computeAnticipation`, `AnticipationMove2D` | Wind-up before launches, jumps, or slams |
| 6 | Squash & Stretch | `computeSquashStretch`, `computeCharacterEntrance` | Cartoon landings, bouncy icons, impact cards |
| 7 | Follow-Through | `computeFollowThrough`, `FollowThrough2D` | Secondary settle on tags, hair, badges, callouts |
| 8 | Motion Blur | `computeMotionBlur`, `DirectionalMotionBlur2D` | Fast slides, whip pans, high-speed sweeps |
| 9 | Parallax | `computeParallaxLayer`, `ParallaxStage2D` | 2D scenes, maps, story boards with 3D depth |
| 10 | Camera Push In | `CameraPushIn2D`, `orbitPushCam` | Key reveals, emotional beats, map/host focus |
| 11 | Whip Pan | `WhipCutOverlay`, `TransitionPair("whip")` | High-energy Shorts/Reels scene cuts |
| 12 | Ken Burns | `computeKenBurns`, `KenBurnsStage2D` | Photos, archival newspapers, dossiers, maps |
| 13 | Camera Shake / Handheld | `CameraShake2D`, `withShake`, `handheldBreath` | Bass drops, slams, explosions, handheld feel |
| 14 | Dolly Zoom (Vertigo) | `dollyZoomCam`, `DOLLY_ZOOM`, `DollyZoom2D` | Plot twists, shock reveals, suspense beats |
| 15 | Match Cut | `MatchCutAnchor`, `TransitionPair("zoomPunch")` | Shape/motion-linked cinematic scene joins |
| 16 | Speed Ramping | `speedRampTime` | Fast-to-slow action peaks & beat-synced edits |
| 17 | Mask Reveal | `computeMaskReveal`, `MaskReveal2D` | Clean title reveals behind invisible lines/pillars |
