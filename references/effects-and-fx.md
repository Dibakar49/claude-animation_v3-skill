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

- **`kinetic.tsx`:** `WordReveal2D`, `Typewriter2D`, `BehindTitle2D`, `NeonStatement2D`, `KineticStack2D` (multi-line beat-synced slam typography), and `HighlightSweepText2D` (multi-phrase staggered marker sweep).
- **`callouts.tsx`:** arrow callouts, spotlight rings, and pointer tags.
- **`charts.tsx`:** `Counter2D`, `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `KpiCard2D`, `SparklineCard2D` (+ `computeSparklinePath`), and `CARD_THEMES` (`pop`, `mono`, `glow`, `paper`, `ember`, `editorialLight`, `darkDoc`, `midnight`, `studioBlue`, `warmCream`).
- **`motionCards.tsx`:** `StatRevealCard2D`, `CompareCard2D` (`computeCompareWinner`), `TimelineCard2D`, `NewsHeadlineCard2D`, `QuoteCard2D`, `SocialNotificationCard2D`, `MetricSplitBanner2D`, `DonutChart2D` (`computeDonutArcs`), `CalloutPointer2D`.
- **`motionGraphics.tsx`:** `GlassCardFrame2D` (sheen + 3D tilt + 5 enter/exit presets), `LeaderboardCard2D` (`computeLeaderboardRanks`), `GaugeMeter2D` (`computeGaugeAngle`), `LowerThird2D` (5 broadcast variants + LIVE badge), `TickerTape2D`, `ChecklistCard2D`, `StepFlowCard2D`, `PhoneChatThread2D` (typing dots + bubble pops), `ChapterBanner2D`, `BentoGrid2D` (`computeBentoCells`, 4 layouts).
- **`motionUltra.tsx`:** `AnimatedCounterRoll2D` (mechanical odometer), `RadarChart2D` (`computeRadarPolygon`), `StackedBarCompare2D` (`computeStackedSegments`), `SearchBarReveal2D` (typing + autocomplete), `BrowserWindowCard2D`, `SocialPostCard2D`, `CodeDiffCard2D`, `PollResultCard2D` (`computePollPercentages`), `CountdownClock2D` (`formatCountdownParts`), `ParallaxCardStack2D` (`computeCardStackTransforms`), `computeMotionChoreography`.
- **`vfx2d.tsx`:** 12 deterministic 2D screen VFX overlays (`ShockwaveRing2D`, `ChromaticHit2D`, `LightLeak2D`, `LensFlare2D`, `ScanlineHud2D`, `FocusBracket2D`, `ConfettiBurst2D`, `EmberDrift2D`, `WeatherOverlay2D`, `AnimeImpactFrame2D`, `LightningFlash2D`, `GlitchOverlay2D`).
- **`vfxUltra.tsx`:** `HitStopFlash2D`, `SpeedTunnel2D` (`computeSpeedTunnelRays`), `VhsRetroOverlay2D`, `HeatmapPulse2D`, `StarfieldWarp2D` (`computeStarfieldWarp`), `FireAura2D`, `SpotlightCone2D`, `WaterRipple2D`, `ComicHalftone2D`, and `VfxLayerStack2D` (6 one-line coordinated VFX presets).
- **`particles3d.tsx`:** deterministic 3D `SteamPuffs`, `SmokePlume`, `DustMotes`, `SunShafts`, `GroundGlow`, `RainStreaks3D`, `SnowFall3D`, `Fireflies3D`, `EnergyArc3D`, `ShockRing3D`, `AuroraRibbon3D`, `OrbitalSparks3D`, `MistLayer3D` (all `outline: false`).
- **`post3d.tsx`:** `PostFX` WebGL pipeline + 11 `postLooks` (`day`, `night`, `storm`, `dawn`, `interior`, `goldenHour`, `cyberNeon`, `noir`, `pastelDream`, `animeAction`, `documentary`).

Never layer procedural film grain over 3D `<View>` scenes because it smears inverted-hull ink outlines.
