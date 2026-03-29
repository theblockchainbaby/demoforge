import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";

export interface CursorPoint {
  x: number;
  y: number;
  /** Frame at which cursor should arrive at this point */
  atFrame: number;
}

interface CursorAnimationProps {
  /** Path of points the cursor travels through */
  path: CursorPoint[];
  /** Color of the cursor dot */
  color?: string;
  /** Size of the cursor in pixels */
  size?: number;
}

/**
 * Animated cursor that smoothly travels along a path of points
 * with eased interpolation between waypoints.
 */
export const CursorAnimation: React.FC<CursorAnimationProps> = ({
  path,
  color = "#ffffff",
  size = 20,
}) => {
  const frame = useCurrentFrame();

  if (path.length === 0) return null;
  if (path.length === 1) {
    return <CursorDot x={path[0].x} y={path[0].y} color={color} size={size} />;
  }

  // Find which segment we're in
  let segIdx = 0;
  for (let i = 0; i < path.length - 1; i++) {
    if (frame >= path[i].atFrame && frame < path[i + 1].atFrame) {
      segIdx = i;
      break;
    }
    if (frame >= path[path.length - 1].atFrame) {
      segIdx = path.length - 2;
    }
  }

  const from = path[segIdx];
  const to = path[segIdx + 1];
  const segFrames = to.atFrame - from.atFrame;

  const progress = interpolate(
    frame,
    [from.atFrame, to.atFrame],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    }
  );

  const x = from.x + (to.x - from.x) * progress;
  const y = from.y + (to.y - from.y) * progress;

  return <CursorDot x={x} y={y} color={color} size={size} />;
};

/**
 * Static cursor dot with a subtle glow.
 */
const CursorDot: React.FC<{
  x: number;
  y: number;
  color: string;
  size: number;
}> = ({ x, y, color, size }) => {
  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: "50%",
        backgroundColor: color,
        boxShadow: `0 0 ${size * 0.8}px ${size * 0.3}px ${color}44`,
        pointerEvents: "none",
        zIndex: 100,
      }}
    />
  );
};

// ─── Click Pulse ─────────────────────────────────────────────────────

interface ClickPulseProps {
  x: number;
  y: number;
  /** Color of the pulse ring */
  color?: string;
  /** Duration of pulse in frames */
  durationFrames?: number;
}

/**
 * Expanding ring animation for click emphasis.
 * Place inside a <Sequence> to control timing.
 */
export const ClickPulse: React.FC<ClickPulseProps> = ({
  x,
  y,
  color = "#3b82f6",
  durationFrames = 18,
}) => {
  const frame = useCurrentFrame();

  const scale = interpolate(frame, [0, durationFrames], [0.3, 2.5], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const opacity = interpolate(frame, [0, durationFrames * 0.3, durationFrames], [0, 0.8, 0], {
    extrapolateRight: "clamp",
  });

  const ringSize = 40;

  return (
    <>
      {/* Outer expanding ring */}
      <div
        style={{
          position: "absolute",
          left: x - ringSize / 2,
          top: y - ringSize / 2,
          width: ringSize,
          height: ringSize,
          borderRadius: "50%",
          border: `3px solid ${color}`,
          opacity,
          transform: `scale(${scale})`,
          pointerEvents: "none",
          zIndex: 101,
        }}
      />
      {/* Inner dot flash */}
      <div
        style={{
          position: "absolute",
          left: x - 6,
          top: y - 6,
          width: 12,
          height: 12,
          borderRadius: "50%",
          backgroundColor: color,
          opacity: interpolate(frame, [0, 6], [0.9, 0], {
            extrapolateRight: "clamp",
          }),
          pointerEvents: "none",
          zIndex: 102,
        }}
      />
    </>
  );
};

// ─── Cursor Trail ────────────────────────────────────────────────────

interface CursorTrailProps {
  path: CursorPoint[];
  color?: string;
  trailLength?: number;
}

/**
 * Renders a fading trail behind the cursor for visual smoothness.
 */
export const CursorTrail: React.FC<CursorTrailProps> = ({
  path,
  color = "#ffffff",
  trailLength = 8,
}) => {
  const frame = useCurrentFrame();

  if (path.length < 2) return null;

  // Collect recent positions
  const positions: { x: number; y: number }[] = [];
  for (let f = Math.max(0, frame - trailLength); f <= frame; f++) {
    const pos = getPositionAtFrame(path, f);
    if (pos) positions.push(pos);
  }

  return (
    <>
      {positions.map((pos, i) => {
        const age = positions.length - 1 - i;
        const opacity = interpolate(age, [0, trailLength], [0.4, 0], {
          extrapolateRight: "clamp",
        });
        const size = interpolate(age, [0, trailLength], [8, 3], {
          extrapolateRight: "clamp",
        });

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: pos.x - size / 2,
              top: pos.y - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              backgroundColor: color,
              opacity,
              pointerEvents: "none",
              zIndex: 99,
            }}
          />
        );
      })}
    </>
  );
};

function getPositionAtFrame(
  path: CursorPoint[],
  frame: number
): { x: number; y: number } | null {
  if (path.length === 0) return null;
  if (frame <= path[0].atFrame) return { x: path[0].x, y: path[0].y };
  if (frame >= path[path.length - 1].atFrame) {
    const last = path[path.length - 1];
    return { x: last.x, y: last.y };
  }

  for (let i = 0; i < path.length - 1; i++) {
    if (frame >= path[i].atFrame && frame < path[i + 1].atFrame) {
      const t =
        (frame - path[i].atFrame) / (path[i + 1].atFrame - path[i].atFrame);
      const eased = Easing.inOut(Easing.cubic)(t);
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * eased,
        y: path[i].y + (path[i + 1].y - path[i].y) * eased,
      };
    }
  }

  return null;
}
