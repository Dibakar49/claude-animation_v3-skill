# Maps & Storytelling Worlds Guide

All map and documentary/story worlds run natively inside Remotion 4 using TypeScript, SVG, `d3-geo`, `topojson-client`, and Three.js — 100% deterministic.

## Map Components (`engine/worlds/maps/`)

All map components read the single bundled Natural Earth TopoJSON (`assets/data/world.topojson`, 232 named countries, 411 KB) via `staticFile("data/world.topojson")` or an optional `topology` prop for synchronous tests.

- **`Map2D`:** `equirect`, `mercator`, or `naturalEarth` projections; smooth log-space `zoomTo`; country highlights (`tint`, `solid`, `zone`, `glow`, `outline`); animated arc routes; pulsing pins with map-only sprites (`ship`, `plane`, `flag`, `dot`); seamless `INDIA_CROWN_RING`.
- **`ReliefPlate`:** procedural bathymetry contour isolines, graticule grid, rotating compass rose, vignette, and coordinate ticks.
- **`Globe3D`:** orthographic globe reveal (`deepOcean`, `earth`, `monochrome`), animated longitude rotation, atmosphere halo, pulsing danger rings, dashed great-circle route arcs, and pins.
- **`CityRoute3D`:** Three.js instanced isometric city blocks (`white`, `night`, `editorial`), winding river, animated glowing route tube, destination pin, and ETA card.
- **`mapDirector.ts` (Track 4 Pro):**
  - **24 `GEO_PRESET_HUBS`** (Delhi, Mumbai, Kolkata, London, NYC, Tokyo, Beijing, Washington, Dubai, Singapore, Suez, Hormuz, Malacca, Panama, Taiwan Strait, etc.).
  - `haversineKm()`, `formatDistanceKm()`, `routeHeadingDeg()`, `evaluateMapCameraTour(stops, t)` (smooth multi-stop camera keyframes), and `evaluateRouteTravel(from, to, progress)`.
- **`mapOverlays.tsx` (Track 4 Ultra):**
  - `GeopoliticsHud2D`: tactical corner telemetry bar (coordinates, active region, alert badge, live timestamp).
  - `RegionStatCallout2D`: anchored glassmorphic stat card for GDP, population, trade volume, or troop count.
  - `FlightArcHud2D`: live distance, heading, ETA, and progress strip synced with `evaluateRouteTravel()`.
  - `computeGeoClusterBounds()`: auto-fits map zoom and center to any list of coordinates.
- **`mapTactical.tsx` (Track 4 Apex):**
  - `TacticalZoneRing2D` + `computeRangeRings()`: concentric dashed km range rings with rotating radar sweep for defense, missile radius, or logistics hubs.
  - `SplitCountryCompare2D`: head-to-head nation/region comparison card with metric bars and flags.
  - `TimelineYearScrubber2D` + `computeTimelineEra()`: animated historical year scrubber and era badge for multi-decade geopolitical shifts.

Rule: 2D map sprites (`ship`, `plane`, `flag`, `dot`) stay strictly on maps. Never use 2D map sprites as host characters.

## Storytelling Components (`engine/worlds/story/`)

### Core Worlds
- **`EvidenceBoard`:** dark slate board with faint map grid, archival photo/paper cards, red push pins, animated red string links, hand-drawn wobble ellipse highlight, red ink stamp, and typewriter heading tag.
- **`VintageFilm`:** sepia-toned archival frame with 12 fps boiling-line gate weave, flicker, vertical scratches, dust specks, vignette, optional silent-film intertitle layout, and circular iris in/out transition.
- **`PixelStage`:** crisp `384×216` nearest-neighbor pixel-art canvas with stepped sky bands (`day`, `dawn`, `night`), drifting clouds, twinkling stars, hills, pixel tags, and outlined gold caption.
- **`LowpolyWorld`:** flat-shaded Three.js `outdoor` (mountain, trees, sunlit fog) and `space` (starfield, faceted planet, glowing ring) scenes.
- **`CosmosSpace`:** deep-indigo glowing backdrop, twinkling stars, banded/ringed planets with shadow terminator, halo glow, pop-in labels, and pill badge.
- **`CardDeckStage`:** closed-form spring-animated UI card deck with `grid`, `fan3d`, and `stack` layouts + `activeIndex` focus, styled directly by `CARD_THEMES`.

### Track 4 Editorial & Documentary Stages
- **`storyDirector.tsx` (Pro):** `DossierStage2D` (classified manila folder + redacted text reveal + stamp), `ComicPanelStage2D` + `computeComicPanels()` (dynamic multi-panel comic page with speech bubbles), `BlueprintStage2D` (architectural cyan grid + progressive vector spec callouts).
- **`storyUltra.tsx` (Ultra):** `NewspaperFrontPage2D` (animated broadsheet headline + column reveal + highlight sweep), `PolaroidWallStage2D` + `computePolaroidLayout()` (corkboard/wall photo collage with drop-in physics), `SplitBeforeAfterStage2D` (animated vertical wipe slider comparing before vs. after states).
- **`storyApex.tsx` (Apex):** `WhiteboardExplainStage2D` (marker-style progressive step canvas), `TerminalHackerStage2D` + `computeTerminalLines()` (deterministic command-line typing + blinking cursor), `BookPageFlipStage2D` (3D perspective chapter page-turn transition).
