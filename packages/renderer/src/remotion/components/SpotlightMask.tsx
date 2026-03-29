import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";

interface SpotlightMaskProps {
  /** Center X of the spotlight hole */
  targetX?: number;
  /** Center Y of the spotlight hole */
  targetY?: number;
  /** Width of the spotlight hole */
  targetWidth?: number;
  /** Height of the spotlight hole */
  targetHeight?: number;
  /** Dim opacity for the surrounding area */
  dimOpacity?: number;
  /** Feather radius for the spotlight edge */
  feather?: number;
}

/**
 * Full-screen dim overlay with a transparent "hole" around the target area.
 * If no target coordinates are provided, falls back to a uniform dim.
 */
export const SpotlightMask: React.FC<SpotlightMaskProps> = ({
  targetX,
  targetY,
  targetWidth,
  targetHeight,
  dimOpacity = 0.5,
  feather = 30,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const opacity = interpolate(frame, [0, 10], [0, dimOpacity], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  // If we have target coordinates, use a radial gradient mask
  if (
    targetX !== undefined &&
    targetY !== undefined &&
    targetWidth !== undefined &&
    targetHeight !== undefined
  ) {
    const cx = targetX + targetWidth / 2;
    const cy = targetY + targetHeight / 2;
    const rx = targetWidth / 2 + feather;
    const ry = targetHeight / 2 + feather;

    return (
      <AbsoluteFill style={{ pointerEvents: "none", zIndex: 70 }}>
        <svg width={width} height={height} style={{ opacity }}>
          <defs>
            <mask id="spotlight-mask">
              <rect width={width} height={height} fill="white" />
              <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="black" />
            </mask>
          </defs>
          <rect
            width={width}
            height={height}
            fill="black"
            mask="url(#spotlight-mask)"
          />
        </svg>
      </AbsoluteFill>
    );
  }

  // Fallback: uniform dim
  return (
    <AbsoluteFill
      style={{
        backgroundColor: `rgba(0, 0, 0, ${opacity})`,
        pointerEvents: "none",
        zIndex: 70,
      }}
    />
  );
};
