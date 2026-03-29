import React from "react";
import {
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

interface OutlineBoxProps {
  /** Bounding box coordinates */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Border color */
  color?: string;
  /** Border width */
  borderWidth?: number;
  /** Corner radius */
  borderRadius?: number;
  /** Animate the border drawing in */
  animated?: boolean;
}

/**
 * Animated outline box that draws itself around a UI element.
 * Used for "outline" emphasis on focus targets.
 */
export const OutlineBox: React.FC<OutlineBoxProps> = ({
  x,
  y,
  width,
  height,
  color = "#3b82f6",
  borderWidth = 3,
  borderRadius = 8,
  animated = true,
}) => {
  const frame = useCurrentFrame();

  const perimeter = 2 * (width + height);

  // Animated border draw-in
  const dashProgress = animated
    ? interpolate(frame, [0, 20], [0, 1], {
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 1;

  const opacity = interpolate(frame, [0, 6], [0, 1], {
    extrapolateRight: "clamp",
  });

  // Glow pulse
  const glowOpacity = interpolate(
    frame % 60,
    [0, 30, 60],
    [0.3, 0.6, 0.3],
    { extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        position: "absolute",
        left: x - borderWidth - 4,
        top: y - borderWidth - 4,
        width: width + (borderWidth + 4) * 2,
        height: height + (borderWidth + 4) * 2,
        pointerEvents: "none",
        zIndex: 80,
        opacity,
      }}
    >
      <svg
        width="100%"
        height="100%"
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        <rect
          x={borderWidth / 2 + 4}
          y={borderWidth / 2 + 4}
          width={width + borderWidth + 4}
          height={height + borderWidth + 4}
          rx={borderRadius}
          ry={borderRadius}
          fill="none"
          stroke={color}
          strokeWidth={borderWidth}
          strokeDasharray={perimeter}
          strokeDashoffset={perimeter * (1 - dashProgress)}
          style={{
            filter: `drop-shadow(0 0 ${6 * glowOpacity}px ${color})`,
          }}
        />
      </svg>
    </div>
  );
};
