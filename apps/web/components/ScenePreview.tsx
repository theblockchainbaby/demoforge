"use client";

import { useMemo } from "react";
import type { PlannedScene } from "@/lib/types";

interface ScenePreviewProps {
  scene: PlannedScene;
}

export function ScenePreview({ scene }: ScenePreviewProps) {
  const viewBox = "0 0 1920 1080";

  // Compute camera path visualization
  const cameraPath = useMemo(() => {
    if (scene.camera.length < 2) return null;
    const points = scene.camera.map((kf) => `${kf.x},${kf.y}`).join(" ");
    return points;
  }, [scene.camera]);

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">
        Preview
      </h3>

      {/* Canvas preview */}
      <div className="relative bg-gray-900 rounded-lg border border-gray-800 overflow-hidden aspect-video">
        <svg viewBox={viewBox} className="w-full h-full">
          {/* Grid */}
          <defs>
            <pattern
              id="grid"
              width="192"
              height="108"
              patternUnits="userSpaceOnUse"
            >
              <rect width="192" height="108" fill="none" stroke="#1f2937" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="1920" height="1080" fill="url(#grid)" />

          {/* Center crosshair */}
          <line x1="960" y1="0" x2="960" y2="1080" stroke="#374151" strokeWidth="1" strokeDasharray="8,8" />
          <line x1="0" y1="540" x2="1920" y2="540" stroke="#374151" strokeWidth="1" strokeDasharray="8,8" />

          {/* Camera path */}
          {cameraPath && (
            <polyline
              points={cameraPath}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.6"
            />
          )}

          {/* Camera keyframe dots */}
          {scene.camera.map((kf, i) => (
            <g key={i}>
              <circle
                cx={kf.x}
                cy={kf.y}
                r={12 + kf.scale * 8}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                opacity="0.4"
              />
              <circle cx={kf.x} cy={kf.y} r="8" fill="#3b82f6" opacity="0.8" />
              <text
                x={kf.x}
                y={kf.y + 4}
                textAnchor="middle"
                fill="white"
                fontSize="10"
                fontWeight="bold"
              >
                {i + 1}
              </text>
              {/* Scale label */}
              <text
                x={kf.x + 18}
                y={kf.y - 5}
                fill="#6b7280"
                fontSize="9"
              >
                {kf.scale.toFixed(2)}x
              </text>
            </g>
          ))}

          {/* Overlay indicators */}
          {scene.overlays
            .filter((o) => o.type === "callout" || o.type === "spotlight")
            .map((overlay, i) => (
              <g key={`ov-${i}`}>
                <rect
                  x={200 + i * 180}
                  y={50}
                  width={160}
                  height={28}
                  rx="4"
                  fill={overlay.type === "spotlight" ? "#7c3aed" : "#f59e0b"}
                  opacity="0.3"
                />
                <text
                  x={280 + i * 180}
                  y={68}
                  textAnchor="middle"
                  fill={overlay.type === "spotlight" ? "#a78bfa" : "#fbbf24"}
                  fontSize="10"
                >
                  {overlay.type}: {overlay.target.slice(0, 20)}
                </text>
              </g>
            ))}
        </svg>

        {/* Scene label */}
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm rounded px-2 py-1">
          <span className="text-xs font-mono text-gray-300">
            {scene.sceneId}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2">
        <Stat label="Duration" value={`${scene.estimatedDurationSec.toFixed(1)}s`} />
        <Stat label="Keyframes" value={String(scene.camera.length)} />
        <Stat label="Overlays" value={String(scene.overlays.length)} />
        <Stat
          label="Transition"
          value={scene.transition?.type || "none"}
        />
      </div>

      {/* Narration */}
      <div>
        <h4 className="text-xs text-gray-500 mb-1">Narration</h4>
        <p className="text-sm text-gray-300 bg-gray-900 rounded p-3 border border-gray-800 leading-relaxed">
          {scene.narration}
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-900 rounded p-2 border border-gray-800">
      <div className="text-[10px] text-gray-500 uppercase">{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}
