# content-skill-v3

Unified **TypeScript + FFmpeg** AI video animation skill built for Remotion 4 and React Three Fiber. Replaces fragmented multi-language toolchains with a single MIT-licensed, 100% deterministic package under 10 MB (excluding `node_modules`).

## Highlights (Tracks 1–4 Pro / Ultra / Apex)

- **Single unified import:** `@studio/engine` (`engine/index.ts`).
- **Universal 17 Animation, Motion Graphics & Camera Principles (`engine/edit/principles.tsx`):** Ease Out (`computeEaseOut`), Overshoot (`computeOvershoot`), Stagger (`StaggerGroup2D`), Cascade (`CascadeGroup2D`), Anticipation (`AnticipationMove2D`), volume-preserving Squash & Stretch (`computeSquashStretch`), Follow-Through (`FollowThrough2D`), Directional Motion Blur (`DirectionalMotionBlur2D`), Parallax (`ParallaxStage2D`), Camera Push In (`CameraPushIn2D`, `orbitPushCam`), Whip Pan (`WhipCutOverlay`), Ken Burns (`KenBurnsStage2D`, 6 presets), Camera Shake/Handheld (`CameraShake2D`, `handheldBreath`), Dolly Zoom / Vertigo (`dollyZoomCam`, `DollyZoom2D`), Match Cut (`MatchCutAnchor`), Speed Ramping (`speedRampTime`), and Mask Reveal (`MaskReveal2D`, 8 modes) — all indexed in `TECHNIQUE_CATALOG`.
- **Track 1 — Editing, Cuts, Camera & Pacing (`engine/edit/`, `engine/fx/colorGrade.tsx`, `cli/edl.ts`):**
  - **28 `<SceneTransition>` kinds**, 6 `TRANSITION_PRESETS`, `focalPoint`, `edgeGlow`, `overshoot`, and `computeTransitionStyle()`.
  - **11 lockstep dual-clip cuts** (`TransitionPair`), `JumpCutZoom`, `ImpactFreeze`, `BeatPulse`, `CutReel`, `PunchCrop2D`, `MatchCutAnchor`, `PictureInPicture2D`, `SplitWipeReveal2D`, `CameraShake2D`, `WhipCutOverlay`, `TimecodeHud2D`, plus upgraded `SplitScreen2D` & 6-layout `MultiSplit2D`.
  - **Camera & Keyframes (`edit/keyframes.ts`):** `DOLLY_ZOOM`, `CRASH_ZOOM`, `DRIFT_ORBIT`, `dollyZoomCam()`, `orbitPushCam()`, `handheldBreath()`, 14 `EASING_CURVES`, `animateKeyframes()`, `animateVec3Keyframes()`.
  - **Pacing & EDL:** `detectWordBeats()`, `buildPacingPlan()`, `auditPacingHealth()`, `computeJLCutOffsets()`, `speedRampTime()`, and **12 FFmpeg `EDL_XFADE_KINDS`** (`buildEdlXfadeGraph()`).
- **Track 2 — 30+ Broadcast Motion Graphics & Data-Viz (`engine/fx/motionCards.tsx`, `motionGraphics.tsx`, `motionUltra.tsx`, `charts.tsx`, `kinetic.tsx`):**
  - **Charts & Metrics:** `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `KpiCard2D`, `DonutChart2D`, `RadarChart2D`, `StackedBarCompare2D`, `SparklineCard2D`, `GaugeMeter2D`, `LeaderboardCard2D`, `AnimatedCounterRoll2D`, `CountdownClock2D`.
  - **Editorial, UI & Social Cards:** `GlassCardFrame2D`, `StatRevealCard2D`, `CompareCard2D`, `TimelineCard2D`, `NewsHeadlineCard2D`, `QuoteCard2D`, `SocialNotificationCard2D`, `SocialPostCard2D`, `PhoneChatThread2D`, `SearchBarReveal2D`, `BrowserWindowCard2D`, `CodeDiffCard2D`, `PollResultCard2D`, `ChecklistCard2D`, `StepFlowCard2D`, `MetricSplitBanner2D`, `CalloutPointer2D`, `LowerThird2D` (5 variants + LIVE), `TickerTape2D`, `ChapterBanner2D`, `BentoGrid2D` (4 layouts), `ParallaxCardStack2D`, `KineticStack2D`, `HighlightSweepText2D`, `computeMotionChoreography()`.
- **Track 3 — VFX, Volumetric 3D Particles & Color (`engine/fx/vfx2d.tsx`, `vfxUltra.tsx`, `particles3d.tsx`, `post3d.tsx`, `cli/fx.ts`):**
  - **22 deterministic 2D VFX overlays:** `ShockwaveRing2D`, `ChromaticHit2D`, `LightLeak2D`, `LensFlare2D`, `ScanlineHud2D`, `FocusBracket2D`, `ConfettiBurst2D`, `EmberDrift2D`, `WeatherOverlay2D`, `AnimeImpactFrame2D`, `LightningFlash2D`, `GlitchOverlay2D`, `HitStopFlash2D`, `SpeedTunnel2D`, `VhsRetroOverlay2D`, `HeatmapPulse2D`, `StarfieldWarp2D`, `FireAura2D`, `SpotlightCone2D`, `WaterRipple2D`, `ComicHalftone2D`, and `VfxLayerStack2D` (6 `VFX_STACK_PRESETS`).
  - **8 volumetric 3D particle systems** (all `userData={{ outline: false }}`): `RainStreaks3D`, `SnowFall3D`, `Fireflies3D`, `EnergyArc3D`, `ShockRing3D`, `AuroraRibbon3D`, `OrbitalSparks3D`, `MistLayer3D`.
  - **Color & Post:** 16 filmic `GRADE_PRESETS`, **11 `postLooks`** (`day`, `night`, `storm`, `dawn`, `interior`, `goldenHour`, `cyberNeon`, `noir`, `pastelDream`, `animeAction`, `documentary`), and **57 deterministic FFmpeg post-FX** (`cli/fx.ts`).
- **Track 4 — 4-Engine Visual Worlds (`engine/worlds/`):**
  - **3D Toon (`toon3d`):** 15 `PLACES` + **6 broadcast 3D stages** (`StudioStage3D`, `PodcastDesk3D`, `CyberRooftop3D`, `NewsroomDesk3D`, `CourtroomStage3D`, `SpaceStationDeck3D`), 14 `MOODS`, 84+ props, rigged `Character3D` with VO lip-sync, **12 `ACTING_PRESETS`** (`actingAt`, `blendPoses`, `stageTwoShot`, `crowdLayout`, `choreographDialogue`), `EmoteBubble3D`, and **5 physics entrances** (`computeCharacterEntrance`: `dropBounce`, `slideLeft`, `slideRight`, `popScale`, `heroLand`).
  - **Animated Maps (`maps`: `mapDirector.ts`, `mapOverlays.tsx`, `mapTactical.tsx`):** `Map2D` (`geoInterpolate` great-circle routes, `INDIA_CROWN_RING`, `MapPin.labelSide`), `Globe3D`, `ReliefPlate`, `CityRoute3D`, **24 `GEO_PRESET_HUBS`**, `evaluateMapCameraTour()`, `evaluateRouteTravel()`, `GeopoliticsHud2D`, `RegionStatCallout2D`, `FlightArcHud2D`, `TacticalZoneRing2D` (`computeRangeRings`), `SplitCountryCompare2D`, `TimelineYearScrubber2D` (`computeTimelineEra`).
  - **Documentary & Story Worlds (`story`: `storyDirector.tsx`, `storyUltra.tsx`, `storyApex.tsx`):** `EvidenceBoard`, `VintageFilm`, `PixelStage`, `LowpolyWorld`, `CosmosSpace`, upgraded `CardDeckStage` (`grid`, `fan3d`, `stack` + `activeIndex`), plus **9 director/editorial stages**: `DossierStage2D`, `ComicPanelStage2D`, `BlueprintStage2D`, `NewspaperFrontPage2D`, `PolaroidWallStage2D`, `SplitBeforeAfterStage2D`, `WhiteboardExplainStage2D`, `TerminalHackerStage2D`, `BookPageFlipStage2D`.
- **Key engineering & isolation guarantees:**
  1. **Skill Lock:** generate videos inside a copied `projects/<video-name>/` directory; keep `engine/`, `cli/`, `assets/`, `templates/`, `references/`, `tests/`, and docs locked unless upgrading the skill.
  2. **100% Determinism:** zero `Math.random()`, `Date.now()`, `performance.now()`, or `new Date()` across `engine/` and `templates/src/`.
  3. **Universal Node 18/20/22/24+ runtime** via `tsx` (`"engines": { "node": ">=18" }`, `tsx --test`, `fileURLToPath(import.meta.url)`, `@studio/engine` alias in `templates/tsconfig.json` and CJS-safe `templates/remotion.config.ts` — no `import.meta.url`/`__dirname`, resolves upward from `current.context` & `process.cwd()` with optional `STUDIO_ENGINE_ENTRY` override).
  4. **Verified Quality:** `0` TypeScript errors (`npm run typecheck`) and **81/81 automated tests passing** across 16 suites (`npm test`).

## Usage

```bash
npm install
npm run preflight
npm run typecheck
npm test
npm run studio -- render DemoHybrid out/hybrid.mp4 --entry templates/src/index.ts --public-dir assets
npm run studio -- qa all out/hybrid.mp4 --sheet out/sheet.jpg
```

See [AGENTS.md](AGENTS.md), [SKILL.md](SKILL.md), and [references/](references/) for full rules, engine routing, and module documentation.
