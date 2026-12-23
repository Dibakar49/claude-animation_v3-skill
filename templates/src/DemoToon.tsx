import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Captions,
  Character3D,
  Clock,
  CoffeeCup,
  ColorGrade,
  LedCounter,
  Place,
  View,
  STICK_HYBRID,
  aim,
  makeChunks,
  mouthAt,
  useFonts,
  type Word,
} from "../../engine/index.ts";

const WORDS: Word[] = [
  ["Watch", 0.0, 0.35],
  ["how", 0.35, 0.6],
  ["clean", 0.6, 1.0],
  ["V3", 1.0, 1.45],
  ["renders", 1.45, 2.0],
];

export const DemoToon: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mouth = mouthAt(WORDS, t, "smile");
  const push = Math.min(1, t / 2.0) * 0.18;
  const cam = aim([2.1, 1.85, 3.8 - push], [0, 1.25, 0], 46, 0.38);

  const chunks = makeChunks(WORDS, 2.0, fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#141824" }}>
      <ColorGrade preset="cinemaWarm" intensity={0.38} vignette={0.18}>
        <View mood="warmStory" cam={cam} t={t} focus={[0, 1.25, 0]} blur={0.6} sky={false}>
          <Place name="livingRoom" />
          <Character3D
            position={[0, 0, 0]}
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
            pose={{ armR: [55, -25], armL: [14, 12], headNod: -2 }}
          />
          <LedCounter at={0} position={[-0.95, 1.05, -0.5]} value={Math.min(100, Math.round(t * 50) + 42)} caption="FPS" />
          <Clock at={0} to={9} position={[1.05, 1.55, -0.9]} />
          <CoffeeCup at={0} position={[0.72, 0.0, 0.3]} scale={0.9} />
        </View>
      </ColorGrade>
      <Captions chunks={chunks} t={t} />
    </AbsoluteFill>
  );
};
