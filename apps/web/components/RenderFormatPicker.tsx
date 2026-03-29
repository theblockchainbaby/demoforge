"use client";

import { useState } from "react";

export interface RenderFormat {
  type: "full" | "short_clip" | "vertical" | "square";
  label: string;
  description: string;
  dimensions: string;
  maxDurationSec?: number;
}

const FORMATS: RenderFormat[] = [
  {
    type: "full",
    label: "Full Demo",
    description: "Complete walkthrough video",
    dimensions: "1920x1080",
  },
  {
    type: "short_clip",
    label: "Short Clip",
    description: "60-second highlight reel",
    dimensions: "1920x1080",
    maxDurationSec: 60,
  },
  {
    type: "vertical",
    label: "Vertical",
    description: "For TikTok, Reels, Shorts",
    dimensions: "1080x1920",
    maxDurationSec: 60,
  },
  {
    type: "square",
    label: "Square",
    description: "For Instagram, LinkedIn",
    dimensions: "1080x1080",
    maxDurationSec: 60,
  },
];

interface RenderFormatPickerProps {
  selected: string[];
  onChange: (selected: string[]) => void;
  onRender: (formats: string[]) => void;
  rendering?: boolean;
}

export function RenderFormatPicker({
  selected,
  onChange,
  onRender,
  rendering = false,
}: RenderFormatPickerProps) {
  const toggle = (type: string) => {
    if (selected.includes(type)) {
      onChange(selected.filter((s) => s !== type));
    } else {
      onChange([...selected, type]);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs text-gray-400">Output Formats</label>
      <div className="grid grid-cols-2 gap-2">
        {FORMATS.map((fmt) => (
          <button
            key={fmt.type}
            onClick={() => toggle(fmt.type)}
            className={`text-left p-3 rounded-lg border transition-all ${
              selected.includes(fmt.type)
                ? "border-forge-500 bg-forge-500/10"
                : "border-gray-800 bg-gray-900/30 hover:border-gray-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white">
                {fmt.label}
              </span>
              <span className="text-[10px] text-gray-500 font-mono">
                {fmt.dimensions}
              </span>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5">
              {fmt.description}
            </p>
          </button>
        ))}
      </div>
      <button
        onClick={() => onRender(selected)}
        disabled={rendering || selected.length === 0}
        className="btn-primary w-full"
      >
        {rendering
          ? "Rendering..."
          : `Render ${selected.length} format${selected.length !== 1 ? "s" : ""}`}
      </button>
    </div>
  );
}
