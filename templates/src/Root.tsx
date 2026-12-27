import React from "react";
import { Composition } from "remotion";
import { DemoToon } from "./DemoToon.tsx";
import { DemoHybrid } from "./DemoHybrid.tsx";

export const Root: React.FC = () => (
  <>
    <Composition
      id="DemoToon"
      component={DemoToon}
      durationInFrames={60}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="DemoHybrid"
      component={DemoHybrid}
      durationInFrames={180}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
