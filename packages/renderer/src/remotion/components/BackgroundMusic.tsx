import React from "react";
import {
  Audio,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
} from "remotion";
import type { MusicConfig } from "@demoforge/parser";

interface BackgroundMusicProps {
  music: MusicConfig;
  totalDurationFrames: number;
}

/**
 * Background music layer with fade-in/fade-out.
 * Supports preset URLs or custom audio file paths.
 */
export const BackgroundMusic: React.FC<BackgroundMusicProps> = ({
  music,
  totalDurationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (music.preset === "none" || (!music.preset && !music.url)) {
    return null;
  }

  const src = music.url || getPresetUrl(music.preset);
  if (!src) return null;

  const volume = music.volume ?? 0.15;
  const fadeInFrames = Math.ceil((music.fadeInSec ?? 2) * fps);
  const fadeOutFrames = Math.ceil((music.fadeOutSec ?? 3) * fps);

  const fadeInVolume = interpolate(frame, [0, fadeInFrames], [0, volume], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  const fadeOutVolume = interpolate(
    frame,
    [totalDurationFrames - fadeOutFrames, totalDurationFrames],
    [volume, 0],
    {
      extrapolateRight: "clamp",
      extrapolateLeft: "clamp",
    }
  );

  // Use whichever is lower (handles overlap at start/end of very short videos)
  const currentVolume = Math.min(fadeInVolume, fadeOutVolume);

  return (
    <Audio
      src={src}
      volume={currentVolume}
      loop
    />
  );
};

/**
 * Map preset names to placeholder URLs.
 * In production, these would point to licensed audio files in storage.
 */
function getPresetUrl(preset?: string): string | null {
  // These are placeholder paths — replace with real licensed audio
  const presets: Record<string, string> = {
    upbeat: "/music/upbeat.mp3",
    calm: "/music/calm.mp3",
    corporate: "/music/corporate.mp3",
    cinematic: "/music/cinematic.mp3",
  };
  return presets[preset || ""] || null;
}
