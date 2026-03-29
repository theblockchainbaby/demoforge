import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";
import type { Caption } from "@demoforge/voice";

interface CaptionOverlayProps {
  /** Static text to display (simple mode) */
  text?: string;
  /** Timed caption segments (advanced mode) */
  captions?: Caption[];
  /** Style variant */
  style?: "bottom_bar" | "floating";
  /** Accent color */
  accentColor?: string;
}

/**
 * Caption overlay with two modes:
 * - Simple: static text that fades in
 * - Timed: shows captions in sequence based on frame timing
 */
export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  text,
  captions,
  style = "bottom_bar",
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Determine which text to show
  let displayText = text || "";
  let captionProgress = 1;

  if (captions && captions.length > 0) {
    const timeSec = frame / fps;
    const active = captions.find(
      (c) => timeSec >= c.startSec && timeSec < c.endSec
    );
    if (active) {
      displayText = active.text;
      const captionDuration = active.endSec - active.startSec;
      captionProgress = Math.min(
        (timeSec - active.startSec) / Math.min(captionDuration, 0.3),
        1
      );
    } else {
      displayText = "";
    }
  }

  if (!displayText) return null;

  // Entrance animation
  const enterProgress = captions
    ? captionProgress
    : interpolate(frame, [0, 20, 25], [0, 0, 1], {
        extrapolateRight: "clamp",
      });

  const opacity = interpolate(enterProgress, [0, 1], [0, 1], {
    extrapolateRight: "clamp",
  });

  const translateY = interpolate(enterProgress, [0, 1], [12, 0], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  if (style === "floating") {
    return (
      <div
        style={{
          position: "absolute",
          bottom: 100,
          left: "50%",
          transform: `translateX(-50%) translateY(${translateY}px)`,
          opacity,
          pointerEvents: "none",
          zIndex: 110,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            backdropFilter: "blur(8px)",
            color: "#ffffff",
            padding: "10px 24px",
            borderRadius: 20,
            fontSize: 22,
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            maxWidth: 900,
            textAlign: "center",
            lineHeight: 1.5,
            borderLeft: accentColor
              ? `3px solid ${accentColor}`
              : undefined,
          }}
        >
          {displayText}
        </div>
      </div>
    );
  }

  // Default: bottom_bar
  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: "none",
        zIndex: 110,
      }}
    >
      <div
        style={{
          background:
            "linear-gradient(transparent, rgba(0, 0, 0, 0.85))",
          padding: "40px 80px 36px",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            color: "#ffffff",
            fontSize: 26,
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            maxWidth: "70%",
            textAlign: "center",
            lineHeight: 1.5,
            textShadow: "0 1px 4px rgba(0,0,0,0.5)",
          }}
        >
          {displayText}
        </div>
      </div>
    </div>
  );
};
