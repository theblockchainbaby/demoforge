import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";

export type TransitionType =
  | "cut"
  | "fade"
  | "slide_left"
  | "slide_right"
  | "zoom_in";

interface SceneTransitionProps {
  type: TransitionType;
  durationMs: number;
  children: React.ReactNode;
}

/**
 * Wraps scene content with an enter transition.
 * The transition plays at the start of the sequence.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  type,
  durationMs,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const durationFrames = Math.ceil((durationMs / 1000) * fps);

  if (type === "cut" || durationFrames === 0) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const progress = interpolate(frame, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const style = getTransitionStyle(type, progress);

  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

function getTransitionStyle(
  type: TransitionType,
  progress: number
): React.CSSProperties {
  switch (type) {
    case "fade":
      return { opacity: progress };

    case "slide_left":
      return {
        opacity: progress,
        transform: `translateX(${(1 - progress) * 100}px)`,
      };

    case "slide_right":
      return {
        opacity: progress,
        transform: `translateX(${-(1 - progress) * 100}px)`,
      };

    case "zoom_in":
      return {
        opacity: progress,
        transform: `scale(${0.9 + 0.1 * progress})`,
      };

    default:
      return {};
  }
}

// ─── Exit Transition ─────────────────────────────────────────────────

interface ExitTransitionProps {
  /** Frames before end of sequence to start exit */
  exitFrames: number;
  /** Total frames in this sequence */
  totalFrames: number;
  children: React.ReactNode;
}

/**
 * Applies a fade-out at the end of a scene.
 */
export const ExitFade: React.FC<ExitTransitionProps> = ({
  exitFrames,
  totalFrames,
  children,
}) => {
  const frame = useCurrentFrame();

  const fadeStart = totalFrames - exitFrames;
  const opacity = interpolate(frame, [fadeStart, totalFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};
