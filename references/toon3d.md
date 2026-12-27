# 3D Toon World Guide

Everything in `engine/worlds/toon3d/` is 100% deterministic (zero `Math.random()`, `Date.now()`, `performance.now()`, or `new Date()`). All floors, backdrops, glows, and volumetric particles set `userData={{ outline: false }}` so inverted-hull toon ink outlines remain clean.

## Core Modules

- `materials.ts`: procedural canvas textures, wrap toon ramp, `useToon`, `useInk`, `toonMaterial`, `ToonMesh`, `GlowSprite`, `SkyDome`, `LiquidPool`, `LiquidPour`.
- `charParts.ts`: character builds (`STICK_HYBRID`, `DEFAULT_BUILD`, `KID_BUILD`, `ELDER_BUILD`, `SLEEVED_BUILD`), 6 outfits (`shirt`, `vest`, `jacket`, `sweater`, `apron`, `overalls`), hair/hats/glasses, canvas face painter, welded inverted-hull ink outlines (`hullGeo`, `hullMat`).
- `Character3D.tsx`: rigged 3D host with breathing, blinks, 3/4 head tracking (`faceCamera`), walking gait, `HandProp`, and `Inked` wrapper.
- `ik.ts`: analytical arm/hand inverse kinematics helpers.
- `worldKit.tsx` & `vehicleKit.tsx`: reusable world dressing and vehicles.
- `props.tsx`: all 84+ modular props (`Everyday`, `NumberObjects` incl. `LedCounter`, `Gauge`, `Calendar`, `Clock`, `StackedBars`, `Ideas`, `Signals`, `Actions`, `Power`, `BuildUp`, `Dam`, `Farm`, `Market`, `Outdoors`, `Tools`), plus `FaceDecal`, `FACES`, `keyed`, and `faceAt`.
- `places.tsx`: 15 dressed sets via `<Place name="..." />`: `livingRoom`, `street`, `lab`, `space`, `deepSea`, `diner`, `office`, `museum`, `farm`, `reservoir`, `beach`, `desert`, `village`, `market`, `powerPlant`.

## Track 4 Director, StageCraft & Apex Modules

- **`director.ts` (Pro Acting & Staging):**
  - **12 `ACTING_PRESETS`:** `explain`, `shock`, `celebrate`, `think`, `pointRight`, `pointLeft`, `shrug`, `angry`, `whisper`, `heroic`, `exhausted`, `present`.
  - `actingAt(preset, t)`: returns synchronized `{ face, pose }` driven by deterministic breathing and gesture cycles.
  - `blendPoses(a, b, alpha)`: smooth arm/lean interpolation between poses.
  - `stageTwoShot(speaker, camMode)` & `crowdLayout(count, radius)`: instant two-character dialogue blocking and semi-circle crowd coordinates.
- **`stageCraft.tsx` (Ultra Broadcast Sets & Dialogue):**
  - **3D Sets:** `StudioStage3D` (cyclorama studio + key light trusses), `PodcastDesk3D` (two-host mic desk + neon studio backdrop), `CyberRooftop3D` (neon skyline ledge + glowing railings).
  - `EmoteBubble3D`: floating 3D comic reaction bubble (`idea`, `shock`, `fire`, `money`, `question`, `check`) above a character's head.
  - `choreographDialogue(lines, t)`: automatically assigns active speaker, listener reaction preset, and camera cut target per timestamped dialogue line.
- **`apexStage.tsx` (Apex Broadcast Sets & Physics Entrances):**
  - **3D Sets:** `NewsroomDesk3D` (breaking-news anchor desk + studio walls), `CourtroomStage3D` (judge bench, witness stand, gavel desk), `SpaceStationDeck3D` (sci-fi command bridge + viewport glows).
  - `computeCharacterEntrance(style, progress)`: 5 deterministic physics entrances (`dropBounce`, `slideLeft`, `slideRight`, `popScale`, `heroLand`) returning `{ offset, scale, landingImpact }` — hook `landingImpact` directly into `ShockwaveRing2D` or `CameraShake2D`.

## Character Rig, Acting & Lip-Sync

```tsx
const mouth = mouthAt(WORDS, t, "smile");
const act = actingAt("explain", t);
const ent = computeCharacterEntrance("heroLand", Math.min(1, t / 0.6));
const cam = aim([2.1, 1.82, 3.6], [0, 1.25, 0.4], 46, 0.38);

<View mood="studio" cam={cam} t={t} focus={[0, 1.25, 0.4]} sky={false}>
  <NewsroomDesk3D />
  <Character3D
    position={[ent.offset[0], ent.offset[1], 0.4 + ent.offset[2]]}
    build={STICK_HYBRID}
    t={t}
    faceCamera={cam.pos}
    look={{ outfit: "jacket", hair: "crop" }}
    face={{ ...act.face, mouth }}
    pose={act.pose}
  />
</View>
```

Keep `position.z >= 0.35` in `livingRoom` so the torso clears the sofa ink outline cleanly.

## Split-Screen Framing

Inside `SplitScreen2D` `bottom`, pass `height={960}` to `<View>` and frame with:

```tsx
const cam = aimSplit([2.2, 1.68, 3.3], [0, 1.35, 0.4], 48, 0.22);
```

## Mood & Post Looks

Use `MOODS` / `moodOf(id)` from `engine/core/moods.ts` (14 moods) and `postLooks` from `engine/fx/post3d.tsx` (11 looks: `day`, `night`, `storm`, `dawn`, `interior`, `goldenHour`, `cyberNeon`, `noir`, `pastelDream`, `animeAction`, `documentary`).
