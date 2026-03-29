"use client";

import type { PlannedScene } from "@/lib/types";

interface SceneCardProps {
  scene: PlannedScene;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
}

export function SceneCard({ scene, index, isSelected, onSelect }: SceneCardProps) {
  const overlayCount = scene.overlays.length;
  const keyframeCount = scene.camera.length;

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left p-4 rounded-lg border transition-all ${
        isSelected
          ? "border-forge-500 bg-forge-500/10"
          : "border-gray-800 bg-gray-900/50 hover:border-gray-700"
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono bg-gray-800 px-2 py-0.5 rounded text-gray-400">
            {index + 1}
          </span>
          <h3 className="font-medium text-sm">{scene.sceneId}</h3>
        </div>
        <span className="text-xs text-gray-500">
          {scene.estimatedDurationSec.toFixed(1)}s
        </span>
      </div>

      <p className="text-xs text-gray-400 mb-3 line-clamp-2">
        {scene.intent}
      </p>

      <div className="flex items-center gap-3 text-xs text-gray-500">
        <span title="Camera keyframes">
          {keyframeCount} kf
        </span>
        <span title="Overlays">
          {overlayCount} ov
        </span>
        {scene.transition && (
          <span className="bg-gray-800 px-1.5 py-0.5 rounded">
            {scene.transition.type}
          </span>
        )}
      </div>
    </button>
  );
}
