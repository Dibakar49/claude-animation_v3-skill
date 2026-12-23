// Gate 4 + End-to-End 4-phase hybrid Short demo:
//   Phase 1 (0..45f):    Full 3D Toon (Character3D + Place, smooth camera push + warmStory mood)
//   Phase 2 (45..90f):   Map2D (real spherical great-circle route + traveling plane + zoomTo)
//   Phase 3 (90..135f):  SplitScreen2D (EvidenceBoard top with sagging strings + 3D host bottom aimSplit offsetY=0.22)
//   Phase 4 (135..180f): Full 3D payoff (Character3D + LedCounter + golden mood)
// All transitions overlap by 8 frames using SceneTransition and share one subtle ColorGrade wash.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BeatFlash,
  Captions,
  Character3D,
  ColorGrade,
  EvidenceBoard,
  GroundGlow,
  LedCounter,
  Map2D,
  Place,
  SceneTransition,
  SplitScreen2D,
  View,
  STICK_HYBRID,
  aim,
  aimSplit,
  makeChunks,
  mouthAt,
  useFonts,
  type Word,
} from "../../engine/index.ts";

const WORDS: Word[] = [
  ["One", 0.0, 0.35],
  ["engine", 0.35, 0.8],
  ["switches", 0.8, 1.3],
  ["from", 1.3, 1.65],
  ["maps", 1.65, 2.2],
  ["to", 2.2, 2.5],
  ["evidence", 2.5, 3.1],
  ["boards", 3.1, 3.8],
  ["to", 3.8, 4.15],
  ["full", 4.15, 4.55],
  ["3D", 4.55, 5.1],
  ["payoff", 5.1, 5.85],
];

const HEAD: [number, number, number] = [0, 1.35, 0.4];
const XF = 8; // overlap frames between phases

const HostScene: React.FC<{
  split?: boolean;
  mood?: string;
  t: number;
  drift?: number; // 0..1 progress inside this phase
  mouth: ReturnType<typeof mouthAt>;
  counter?: number;
}> = ({ split = false, mood = "warmStory", t, drift = 0, mouth, counter }) => {
  const push = drift * 0.24;
  const yaw = Math.sin(drift * Math.PI) * 0.14;
  const cam = split
    ? aimSplit([2.2 - yaw, 1.68, 3.3 - push * 0.6], HEAD, 48, 0.22)
    : aim([2.1 - yaw, 1.82, 3.65 - push], [0, 1.25, 0.4], 46, 0.38);

  return (
    <View
      mood={mood}
      cam={cam}
      t={t}
      focus={HEAD}
      blur={0.45}
      sky={false}
      width={1080}
      height={split ? 960 : 1920}
    >
      <Place name="livingRoom" />
      <Character3D
        position={[0, 0, 0.4]}
        height={1.7}
        build={STICK_HYBRID}
        t={t}
        faceCamera={cam.pos}
        look={{
          hair: "crop",
          outfit: "jacket",
          colors: { top: "#2f7ef2", inner: "#f4ebda", bottom: "#222b3d", shoes: "#e54c43" },
        }}
        face={{ eyes: "open", mouth, brows: "raised" }}
        pose={{ armR: [50 + Math.sin(t * 2.4) * 5, -24], armL: [14, 10], headNod: -2 + Math.sin(t * 1.8) * 1.6 }}
      />
      {counter !== undefined && <GroundGlow position={[0, 0.015, 0.4]} radius={1.35} color="#ffd080" opacity={0.22} />}
      {counter !== undefined && <LedCounter at={0} position={[-1.0, 1.82, -0.2]} value={counter} caption="V3" />}
    </View>
  );
};

export const DemoHybrid: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mouth = mouthAt(WORDS, t, "smile");
  const chunks = makeChunks(WORDS, 6.0, fps);
  const inSplit = frame >= 90 && frame < 135;

  const p1Drift = Math.max(0, Math.min(1, frame / 52));
  const p3Drift = Math.max(0, Math.min(1, (frame - 86) / 53));
  const p4Drift = Math.max(0, Math.min(1, (frame - 131) / 49));

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a101a" }}>
      <ColorGrade preset="cinemaWarm" intensity={0.2} vignette={0.12}>
        {/* Phase 1: Full 3D Toon intro with subtle push */}
        <Sequence from={0} durationInFrames={45 + XF}>
          <SceneTransition kind="dissolve" inFrames={6} outFrames={XF} pushScale={0.025}>
            <HostScene mood="warmStory" t={t} drift={p1Drift} mouth={mouth} />
          </SceneTransition>
        </Sequence>

        {/* Phase 2: Great-circle Map2D with traveling plane & smooth camera zoom */}
        <Sequence from={45 - 4} durationInFrames={45 + XF}>
          <SceneTransition kind="wipeLeft" inFrames={XF} outFrames={XF}>
            <Map2D
              width={1080}
              height={1920}
              projection="naturalEarth"
              center={[42, 34]}
              zoom={2.85}
              zoomTo={{ center: [40, 35], zoom: 3.35, startAt: 0.0, dur: 1.65 }}
              title="GLOBAL PIPELINE"
              subtitle="Delhi → Paris great-circle corridor"
              highlights={[
                { name: "India", color: "#f39a1e", style: "solid", appearAt: 0.0 },
                { name: "France", color: "#5fb6f2", style: "glow", appearAt: 0.25 },
              ]}
              routes={[
                {
                  from: [77.2, 28.6],
                  to: [2.35, 48.85],
                  color: "#ffd23f",
                  width: 6,
                  startAt: 0.08,
                  dur: 1.1,
                  travelSprite: "plane",
                },
              ]}
              pins={[
                { lon: 77.2, lat: 28.6, label: "DELHI", color: "#f39a1e", sprite: "dot", appearAt: 0.0 },
                { lon: 2.35, lat: 48.85, label: "PARIS", color: "#5fb6f2", sprite: "flag", appearAt: 0.25 },
              ]}
            />
          </SceneTransition>
        </Sequence>

        {/* Phase 3: SplitScreen2D (EvidenceBoard top + 3D host bottom) */}
        <Sequence from={90 - 4} durationInFrames={45 + XF}>
          <SceneTransition kind="dissolve" inFrames={XF} outFrames={XF}>
            <SplitScreen2D
              dividerColor="#ffd23f"
              dividerStyle="glow"
              top={
                <EvidenceBoard
                  width={1080}
                  height={960}
                  heading="CASE FILE V3"
                  subhead="Unified TypeScript Engine"
                  panX={18}
                  cards={[
                    { id: "a", x: 30, y: 46, w: 340, rot: -4, title: "ONE PACKAGE", lines: ["TypeScript + FFmpeg", "Zero Python drift", "57 deterministic FX"], appearAt: 0.0 },
                    { id: "b", x: 70, y: 54, w: 340, rot: 3, title: "SAFE SPLIT", lines: ["aimSplit offsetY 0.22", "Divider captions", "Zero face crop"], circle: true, appearAt: 0.14 },
                  ]}
                  strings={[{ from: [36, 46], to: [64, 54], startAt: 0.12, dur: 0.5, sag: 42 }]}
                  stamp={{ text: "VERIFIED", x: 52, y: 80, appearAt: 0.42 }}
                />
              }
              bottom={<HostScene split mood="warmStory" t={t} drift={p3Drift} mouth={mouth} />}
            />
          </SceneTransition>
        </Sequence>

        {/* Phase 4: Full 3D payoff with golden hour key & zoom-punch entry */}
        <Sequence from={135 - 4} durationInFrames={49}>
          <SceneTransition kind="zoomPunch" inFrames={XF} outFrames={0} pushScale={0.03}>
            <HostScene mood="golden" t={t} drift={p4Drift} mouth={mouth} counter={57} />
          </SceneTransition>
        </Sequence>
      </ColorGrade>

      {/* Subtle beat hit flash on the Phase 4 payoff transition */}
      <BeatFlash atFrame={131} dur={7} color="#fff5e0" intensity={0.22} />

      {/* Captions stay ungraded & razor-sharp above all transitions */}
      <Captions chunks={chunks} t={t} yPct={inSplit ? 0.49 : 0.7} />
    </AbsoluteFill>
  );
};
