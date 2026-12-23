# 3D Toon World Guide

Everything in `engine/worlds/toon3d/` is 100% deterministic (zero `Math.random()`, `Date.now()`, `performance.now()`, or `new Date()`).

## Modules

- `materials.ts`: procedural canvas textures, wrap toon ramp, `useToon`, `useInk`, `toonMaterial`, `ToonMesh`, `GlowSprite`, `SkyDome`, `LiquidPool`, `LiquidPour`.
- `charParts.ts`: character builds (`STICK_HYBRID`, `DEFAULT_BUILD`, `KID_BUILD`, `ELDER_BUILD`, `SLEEVED_BUILD`), 6 outfits (`shirt`, `vest`, `jacket`, `sweater`, `apron`, `overalls`), hair/hats/glasses, canvas face painter, welded inverted-hull ink outlines (`hullGeo`, `hullMat`).
- `Character3D.tsx`: rigged 3D host with breathing, blinks, 3/4 head tracking (`faceCamera`), walking gait, `HandProp`, and `Inked` wrapper.
- `ik.ts`: analytical arm/hand inverse kinematics helpers.
- `worldKit.tsx` & `vehicleKit.tsx`: reusable world dressing and vehicles.
- `props.tsx`: all 84+ modular props (`Everyday`, `NumberObjects` incl. `LedCounter`, `Gauge`, `Calendar`, `Clock`, `StackedBars`, `Ideas`, `Signals`, `Actions`, `Power`, `BuildUp`, `Dam`, `Farm`, `Market`, `Outdoors`, `Tools`), plus `FaceDecal`, `FACES`, `keyed`, and `faceAt`.
- `places.tsx`: 15 dressed sets via `<Place name="..." />`: `livingRoom`, `street`, `lab`, `space`, `deepSea`, `diner`, `office`, `museum`, `farm`, `reservoir`, `beach`, `desert`, `village`, `market`, `powerPlant`.

## Character Rig & Lip-Sync

```tsx
const mouth = mouthAt(WORDS, t, "smile");
const cam = aim([2.1, 1.82, 3.6], [0, 1.25, 0.4], 46, 0.38);

<View mood="morning" cam={cam} t={t} focus={[0, 1.25, 0.4]} sky={false}>
  <Place name="livingRoom" />
  <Character3D
    position={[0, 0, 0.4]}
    build={STICK_HYBRID}
    t={t}
    faceCamera={cam.pos}
    look={{ outfit: "jacket", hair: "crop" }}
    face={{ eyes: "open", mouth, brows: "raised" }}
    pose={{ armR: [52, -24], armL: [14, 10] }}
  />
</View>
```

Keep `position.z >= 0.35` in `livingRoom` so the torso clears the sofa ink outline cleanly.

## Split-Screen Framing

Inside `SplitScreen2D` `bottom`, pass `height={960}` to `<View>` and frame with:

```tsx
const cam = aimSplit([2.2, 1.68, 3.3], [0, 1.35, 0.4], 48, 0.22);
```

## Mood Presets

Use `MOODS` / `moodOf(id)` from `engine/core/moods.ts` (`morning`, `noon`, `golden`, `dusk`, `night`, `studio`, and more). Each mood bundles key/fill/rim lights, fog, sky stops, toon shadow tint, and post settings.
