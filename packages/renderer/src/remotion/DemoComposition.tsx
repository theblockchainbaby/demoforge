import React from "react";
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  Img,
  OffthreadVideo,
} from "remotion";
import type { PlannedScene } from "@demoforge/planner";
import type { BrandConfig } from "@demoforge/parser";
import { ZoomCamera } from "./components/ZoomCamera.js";
import { CaptionOverlay } from "./components/CaptionOverlay.js";
import { SpotlightMask } from "./components/SpotlightMask.js";
import { CalloutLabel } from "./components/CalloutLabel.js";
import { OutlineBox } from "./components/OutlineBox.js";
import {
  CursorAnimation,
  ClickPulse,
  CursorTrail,
  type CursorPoint,
} from "./components/CursorAnimation.js";
import {
  SceneTransition,
  ExitFade,
  type TransitionType,
} from "./components/SceneTransition.js";
import { BackgroundMusic } from "./components/BackgroundMusic.js";
import { Watermark } from "./components/Watermark.js";

// ─── Props ───────────────────────────────────────────────────────────

interface DemoCompositionProps {
  scenes: PlannedScene[];
  screenshotPaths?: string[];
  backgroundVideoPath?: string | null;
  brand?: BrandConfig | null;
}

// ─── Main Composition ────────────────────────────────────────────────

export const DemoComposition: React.FC<DemoCompositionProps> = ({
  scenes,
  screenshotPaths = [],
  backgroundVideoPath,
  brand,
}) => {
  const { fps } = useVideoConfig();

  let frameOffset = 0;
  const totalDurationSec = scenes.reduce(
    (sum, s) => sum + s.estimatedDurationSec,
    0
  );
  const totalFrames = Math.ceil(totalDurationSec * fps);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0a0a" }}>
      {/* Background music */}
      {brand?.music && brand.music.preset !== "none" && (
        <BackgroundMusic music={brand.music} totalDurationFrames={totalFrames} />
      )}

      {/* Background video layer (full recording) */}
      {backgroundVideoPath && (
        <AbsoluteFill>
          <OffthreadVideo src={backgroundVideoPath} />
        </AbsoluteFill>
      )}

      {/* Scene sequences */}
      {scenes.map((scene, i) => {
        const durationFrames = Math.ceil(scene.estimatedDurationSec * fps);
        const startFrame = frameOffset;
        frameOffset += durationFrames;

        return (
          <Sequence
            key={scene.sceneId}
            from={startFrame}
            durationInFrames={durationFrames}
          >
            <SceneRenderer
              scene={scene}
              durationFrames={durationFrames}
              screenshotPath={screenshotPaths[i]}
              hasBackgroundVideo={!!backgroundVideoPath}
              brand={brand || undefined}
            />
          </Sequence>
        );
      })}

      {/* Watermark */}
      {brand?.logoUrl && <Watermark brand={brand} />}
    </AbsoluteFill>
  );
};

// ─── Scene Renderer ──────────────────────────────────────────────────

const SceneRenderer: React.FC<{
  scene: PlannedScene;
  durationFrames: number;
  screenshotPath?: string;
  hasBackgroundVideo?: boolean;
  brand?: BrandConfig;
}> = ({ scene, durationFrames, screenshotPath, hasBackgroundVideo, brand }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const accentColor = brand?.accentColor || "#3b82f6";
  const captionStyle = brand?.captionStyle || "bottom_bar";
  const dimOpacity = brand?.spotlightDimOpacity ?? 0.5;

  // Resolve current camera keyframe for static fallback
  const currentKf = getCurrentKeyframe(scene.camera, frame, fps);

  // Build cursor path from camera keyframes (approximation)
  const cursorPath = buildCursorPath(scene, fps);

  // Determine transition
  const transitionType: TransitionType =
    (scene.transition?.type as TransitionType) || "fade";
  const transitionMs = scene.transition?.durationMs || 400;

  return (
    <SceneTransition type={transitionType} durationMs={transitionMs}>
      <ExitFade exitFrames={Math.ceil(fps * 0.4)} totalFrames={durationFrames}>
        <AbsoluteFill>
          {/* Camera layer */}
          <ZoomCamera
            x={currentKf.x}
            y={currentKf.y}
            scale={currentKf.scale}
            width={width}
            height={height}
            keyframes={scene.camera}
          >
            {/* Content: screenshot, video, or placeholder */}
            {!hasBackgroundVideo && screenshotPath ? (
              <Img
                src={screenshotPath}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : !hasBackgroundVideo ? (
              <ScenePlaceholder sceneId={scene.sceneId} />
            ) : null}
          </ZoomCamera>

          {/* Overlay layer */}
          <OverlayLayer
            scene={scene}
            fps={fps}
            accentColor={accentColor}
            dimOpacity={dimOpacity}
          />

          {/* Cursor layer */}
          {cursorPath.length > 1 && (
            <>
              <CursorTrail path={cursorPath} color={accentColor} />
              <CursorAnimation
                path={cursorPath}
                color="#ffffff"
                size={18}
              />
            </>
          )}

          {/* Click pulses on cursor_pulse overlays */}
          {scene.overlays
            .filter((o) => o.type === "cursor_pulse")
            .map((overlay, i) => {
              const pulseFrame = Math.floor(overlay.startSec * fps);
              const pulseDuration = Math.ceil(overlay.durationSec * fps);
              const pos = cursorPath.find((p) => p.atFrame >= pulseFrame);
              if (!pos) return null;

              return (
                <Sequence
                  key={`pulse-${i}`}
                  from={pulseFrame}
                  durationInFrames={pulseDuration}
                >
                  <ClickPulse
                    x={pos.x}
                    y={pos.y}
                    color={accentColor}
                    durationFrames={pulseDuration}
                  />
                </Sequence>
              );
            })}

          {/* Caption */}
          <CaptionOverlay
            text={scene.narration}
            style={captionStyle === "floating" ? "floating" : "bottom_bar"}
            accentColor={accentColor}
          />
        </AbsoluteFill>
      </ExitFade>
    </SceneTransition>
  );
};

// ─── Overlay Layer ───────────────────────────────────────────────────

const OverlayLayer: React.FC<{
  scene: PlannedScene;
  fps: number;
  accentColor: string;
  dimOpacity: number;
}> = ({ scene, fps, accentColor, dimOpacity }) => {
  return (
    <>
      {scene.overlays.map((overlay, i) => {
        const startFrame = Math.floor(overlay.startSec * fps);
        const durationFrames = Math.max(
          Math.ceil(overlay.durationSec * fps),
          1
        );

        if (overlay.type === "spotlight") {
          return (
            <Sequence
              key={`overlay-${i}`}
              from={startFrame}
              durationInFrames={durationFrames}
            >
              <SpotlightMask dimOpacity={dimOpacity} />
            </Sequence>
          );
        }

        if (overlay.type === "callout" && overlay.calloutText) {
          return (
            <Sequence
              key={`overlay-${i}`}
              from={startFrame}
              durationInFrames={durationFrames}
            >
              <CalloutLabel
                text={overlay.calloutText}
                x={960}
                y={300}
                color={accentColor}
              />
            </Sequence>
          );
        }

        if (overlay.type === "outline") {
          return (
            <Sequence
              key={`overlay-${i}`}
              from={startFrame}
              durationInFrames={durationFrames}
            >
              <OutlineBox
                x={100}
                y={100}
                width={400}
                height={200}
                color={accentColor}
              />
            </Sequence>
          );
        }

        return null;
      })}
    </>
  );
};

// ─── Placeholder ─────────────────────────────────────────────────────

const ScenePlaceholder: React.FC<{ sceneId: string }> = ({ sceneId }) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#111827",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          color: "#4b5563",
          fontSize: 42,
          fontFamily: "monospace",
          fontWeight: 700,
          marginBottom: 12,
        }}
      >
        {sceneId}
      </div>
      <div
        style={{
          color: "#374151",
          fontSize: 20,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        Screenshot placeholder
      </div>
    </div>
  </AbsoluteFill>
);

// ─── Helpers ─────────────────────────────────────────────────────────

function getCurrentKeyframe(
  keyframes: PlannedScene["camera"],
  frame: number,
  fps: number
) {
  if (keyframes.length === 0)
    return { x: 960, y: 540, scale: 1, durationMs: 0 };

  const timeMs = (frame / fps) * 1000;
  let elapsed = 0;

  for (const kf of keyframes) {
    if (timeMs < elapsed + (kf.durationMs || 1)) {
      return kf;
    }
    elapsed += kf.durationMs || 1;
  }

  return keyframes[keyframes.length - 1];
}

function buildCursorPath(scene: PlannedScene, fps: number): CursorPoint[] {
  const points: CursorPoint[] = [];
  const kfs = scene.camera;

  let frameAcc = 0;
  for (const kf of kfs) {
    points.push({
      x: kf.x,
      y: kf.y,
      atFrame: frameAcc,
    });
    frameAcc += Math.ceil((kf.durationMs / 1000) * fps);
  }

  return points;
}
