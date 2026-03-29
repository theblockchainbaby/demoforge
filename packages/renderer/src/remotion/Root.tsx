import React from "react";
import { Composition } from "remotion";
import { DemoComposition } from "./DemoComposition.js";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DemoComposition"
        component={DemoComposition}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          scenes: [],
          screenshotPaths: [],
          backgroundVideoPath: null,
          brand: null,
        }}
      />
      <Composition
        id="ClipComposition"
        component={DemoComposition}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          scenes: [],
          screenshotPaths: [],
          backgroundVideoPath: null,
          brand: null,
        }}
      />
      <Composition
        id="VerticalClip"
        component={DemoComposition}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          scenes: [],
          screenshotPaths: [],
          backgroundVideoPath: null,
          brand: null,
        }}
      />
      <Composition
        id="SquareClip"
        component={DemoComposition}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1080}
        defaultProps={{
          scenes: [],
          screenshotPaths: [],
          backgroundVideoPath: null,
          brand: null,
        }}
      />
    </>
  );
};
