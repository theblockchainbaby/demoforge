"use client";

import type { PlannedScene } from "@/lib/types";

interface SceneTimelineProps {
  scenes: PlannedScene[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

const COLORS = [
  "bg-blue-500",
  "bg-indigo-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-cyan-500",
  "bg-rose-500",
];

export function SceneTimeline({
  scenes,
  selectedIndex,
  onSelect,
}: SceneTimelineProps) {
  const totalDuration = scenes.reduce(
    (s, sc) => s + sc.estimatedDurationSec,
    0
  );

  if (scenes.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>Timeline</span>
        <span>{totalDuration.toFixed(1)}s total</span>
      </div>

      {/* Bar timeline */}
      <div className="flex gap-0.5 h-10 rounded-lg overflow-hidden">
        {scenes.map((scene, i) => {
          const widthPercent =
            (scene.estimatedDurationSec / totalDuration) * 100;
          const isSelected = i === selectedIndex;

          return (
            <button
              key={scene.sceneId}
              onClick={() => onSelect(i)}
              className={`relative transition-all ${COLORS[i % COLORS.length]} ${
                isSelected
                  ? "opacity-100 ring-2 ring-white ring-offset-1 ring-offset-gray-950"
                  : "opacity-40 hover:opacity-70"
              }`}
              style={{ width: `${Math.max(widthPercent, 2)}%` }}
              title={`${scene.sceneId} (${scene.estimatedDurationSec.toFixed(1)}s)`}
            >
              {widthPercent > 8 && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-medium text-white/90 truncate px-1">
                  {scene.sceneId.replace(/_/g, " ")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Time markers */}
      <div className="flex justify-between text-[10px] text-gray-600 px-0.5">
        <span>0:00</span>
        <span>
          {Math.floor(totalDuration / 60)}:
          {String(Math.floor(totalDuration % 60)).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}
