import React from "react";
import {
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

interface CalloutLabelProps {
  /** Label text */
  text: string;
  /** X position (center of callout) */
  x: number;
  /** Y position (top of callout, points down to target) */
  y: number;
  /** Accent color */
  color?: string;
  /** Position relative to target */
  position?: "above" | "below" | "left" | "right";
}

/**
 * Animated callout label that slides in and points to a target.
 */
export const CalloutLabel: React.FC<CalloutLabelProps> = ({
  text,
  x,
  y,
  color = "#3b82f6",
  position = "above",
}) => {
  const frame = useCurrentFrame();

  // Slide in + fade
  const progress = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.back(1.5)),
  });

  const opacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateRight: "clamp",
  });

  const offsetMap = {
    above: { tx: 0, ty: -20 * (1 - progress) },
    below: { tx: 0, ty: 20 * (1 - progress) },
    left: { tx: -20 * (1 - progress), ty: 0 },
    right: { tx: 20 * (1 - progress), ty: 0 },
  };

  const { tx, ty } = offsetMap[position];

  // Arrow direction
  const arrowStyle = getArrowStyle(position, color);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -100%) translate(${tx}px, ${ty}px)`,
        opacity,
        pointerEvents: "none",
        zIndex: 90,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          backgroundColor: color,
          color: "#ffffff",
          padding: "8px 16px",
          borderRadius: 6,
          fontSize: 18,
          fontWeight: 600,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          whiteSpace: "nowrap",
          boxShadow: `0 4px 12px ${color}33`,
        }}
      >
        {text}
      </div>
      <div style={arrowStyle} />
    </div>
  );
};

function getArrowStyle(
  position: string,
  color: string
): React.CSSProperties {
  const base: React.CSSProperties = {
    width: 0,
    height: 0,
  };

  switch (position) {
    case "above":
      return {
        ...base,
        borderLeft: "8px solid transparent",
        borderRight: "8px solid transparent",
        borderTop: `8px solid ${color}`,
      };
    case "below":
      return {
        ...base,
        borderLeft: "8px solid transparent",
        borderRight: "8px solid transparent",
        borderBottom: `8px solid ${color}`,
        order: -1,
      };
    case "left":
      return {
        ...base,
        borderTop: "8px solid transparent",
        borderBottom: "8px solid transparent",
        borderLeft: `8px solid ${color}`,
        alignSelf: "flex-end",
      };
    case "right":
      return {
        ...base,
        borderTop: "8px solid transparent",
        borderBottom: "8px solid transparent",
        borderRight: `8px solid ${color}`,
        alignSelf: "flex-start",
        order: -1,
      };
    default:
      return base;
  }
}
