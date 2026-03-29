import React from "react";
import {
  Img,
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";
import type { BrandConfig } from "@demoforge/parser";

interface WatermarkProps {
  brand: BrandConfig;
}

/**
 * Logo watermark overlay.
 * Fades in after a short delay and stays visible.
 */
export const Watermark: React.FC<WatermarkProps> = ({ brand }) => {
  const frame = useCurrentFrame();

  if (!brand.logoUrl) return null;

  const position = brand.logoPosition || "bottom_right";
  const opacity = brand.logoOpacity ?? 0.6;

  // Fade in over ~1 second
  const fadeIn = interpolate(frame, [15, 45], [0, opacity], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const positionStyles = getPositionStyles(position);

  return (
    <div
      style={{
        position: "absolute",
        ...positionStyles,
        opacity: fadeIn,
        pointerEvents: "none",
        zIndex: 100,
      }}
    >
      <Img
        src={brand.logoUrl}
        style={{
          maxWidth: 120,
          maxHeight: 40,
          objectFit: "contain",
        }}
      />
    </div>
  );
};

function getPositionStyles(
  position: string
): React.CSSProperties {
  switch (position) {
    case "top_left":
      return { top: 24, left: 32 };
    case "top_right":
      return { top: 24, right: 32 };
    case "bottom_left":
      return { bottom: 24, left: 32 };
    case "bottom_right":
    default:
      return { bottom: 24, right: 32 };
  }
}
