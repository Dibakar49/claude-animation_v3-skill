# Maps & Storytelling Worlds Guide

All map and documentary/story worlds run natively inside Remotion 4 using TypeScript, SVG, `d3-geo`, `topojson-client`, and Three.js.

## Map Components (`engine/worlds/maps/`)

All map components read the single bundled Natural Earth TopoJSON (`assets/data/world.topojson`, 232 named countries, 411 KB) via `staticFile("data/world.topojson")` or an optional `topology` prop for synchronous tests.

- **`Map2D`:** `equirect`, `mercator`, or `naturalEarth` projections; smooth log-space `zoomTo`; country highlights (`tint`, `solid`, `zone`, `glow`, `outline`); animated arc routes; pulsing pins with map-only sprites (`ship`, `plane`, `flag`, `dot`).
- **`ReliefPlate`:** procedural bathymetry contour isolines, graticule grid, rotating compass rose, vignette, and coordinate ticks.
- **`Globe3D`:** orthographic globe reveal (`deepOcean`, `earth`, `monochrome`), animated longitude rotation, atmosphere halo, pulsing danger rings, dashed great-circle route arcs, and pins.
- **`CityRoute3D`:** Three.js instanced isometric city blocks (`white`, `night`, `editorial`), winding river, animated glowing route tube, destination pin, and ETA card.

Rule: 2D map sprites (`ship`, `plane`, `flag`, `dot`) stay strictly on maps. Never use 2D map sprites as host characters.

## Storytelling Components (`engine/worlds/story/`)

- **`EvidenceBoard`:** dark slate board with faint map grid, archival photo/paper cards, red push pins, animated red string links, hand-drawn wobble ellipse highlight, red ink stamp, and typewriter heading tag.
- **`VintageFilm`:** sepia-toned archival frame with 12 fps boiling-line gate weave, flicker, vertical scratches, dust specks, vignette, optional silent-film intertitle layout, and circular iris in/out transition.
- **`PixelStage`:** crisp `384×216` nearest-neighbor pixel-art canvas with stepped sky bands (`day`, `dawn`, `night`), drifting clouds, twinkling stars, hills, pixel tags, and outlined gold caption.
- **`LowpolyWorld`:** flat-shaded Three.js `outdoor` (mountain, trees, sunlit fog) and `space` (starfield, faceted planet, glowing ring) scenes.
- **`CosmosSpace`:** deep-indigo glowing backdrop, twinkling stars, banded/ringed planets with shadow terminator, halo glow, pop-in labels, and pill badge.
- **`CardDeckStage`:** closed-form spring-animated UI card deck styled directly by `CARD_THEMES`.
