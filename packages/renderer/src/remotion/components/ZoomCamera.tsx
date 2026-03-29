import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";
import type { CameraKeyframe } from "@demoforge/planner";

interface ZoomCameraProps {
  /** Current target X */
  x: number;
  /** Current target Y */
  y: number;
  /** Current scale */
  scale: number;
  /** Canvas width */
  width: number;
  /** Canvas height */
  height: number;
  /** All keyframes for smooth interpolation */
  keyframes?: CameraKeyframe[];
  children: React.ReactNode;
}

/**
 * Camera container that applies zoom + pan transforms.
 * When keyframes are provided, interpolates smoothly between them.
 * Otherwise uses the static x/y/scale values.
 */
export const ZoomCamera: React.FC<ZoomCameraProps> = ({
  x,
  y,
  scale,
  width,
  height,
  keyframes,
  children,
}) => {
  const frame = useCurrentFrame();

  let currentX = x;
  let currentY = y;
  let currentScale = scale;

  // If we have keyframes, interpolate smoothly between them
  if (keyframes && keyframes.length > 1) {
    const result = interpolateKeyframes(keyframes, frame);
    currentX = result.x;
    currentY = result.y;
    currentScale = result.scale;
  } else {
    // Smooth ease-in from scale 1 to target
    currentScale = interpolate(frame, [0, 25], [1, scale], {
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });

    // Smooth pan from center to target
    currentX = interpolate(frame, [0, 25], [width / 2, x], {
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    currentY = interpolate(frame, [0, 25], [height / 2, y], {
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
  }

  const translateX = -(currentX - width / 2) * (currentScale - 1);
  const translateY = -(currentY - height / 2) * (currentScale - 1);

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${translateX}px, ${translateY}px) scale(${currentScale})`,
        transformOrigin: `${currentX}px ${currentY}px`,
        willChange: "transform",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * Interpolate between camera keyframes at a given frame.
 * Keyframes are sequential — each has a durationMs that determines
 * how long the camera holds/moves to that position.
 */
function interpolateKeyframes(
  keyframes: CameraKeyframe[],
  frame: number
): { x: number; y: number; scale: number } {
  // Convert frame to approximate time (assume 30fps for keyframe timing)
  const fps = 30;
  const timeMs = (frame / fps) * 1000;

  // Find which segment we're in
  let elapsed = 0;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const kf = keyframes[i];
    const next = keyframes[i + 1];
    const segDuration = next.durationMs || 500;

    if (timeMs >= elapsed && timeMs < elapsed + segDuration) {
      const t = (timeMs - elapsed) / segDuration;
      const eased = Easing.inOut(Easing.cubic)(t);

      return {
        x: kf.x + (next.x - kf.x) * eased,
        y: kf.y + (next.y - kf.y) * eased,
        scale: kf.scale + (next.scale - kf.scale) * eased,
      };
    }

    elapsed += segDuration;
  }

  // Past all keyframes — hold last position
  const last = keyframes[keyframes.length - 1];
  return { x: last.x, y: last.y, scale: last.scale };
}
