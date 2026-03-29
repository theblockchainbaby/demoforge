"use client";

import type { PlannedScene } from "@/lib/types";

interface PlannedSceneEditorProps {
  scene: PlannedScene;
  onChange: (scene: PlannedScene) => void;
  onSave?: (scene: PlannedScene) => void;
}

const CAMERA_BEHAVIORS = [
  "progressive_push_in",
  "steady_hold",
  "pan_across",
  "spotlight_focus",
  "follow_cursor",
  "ken_burns",
  "slow_reveal",
  "detail_scan",
  "hero_zoom",
  "orbit",
];

export function PlannedSceneEditor({
  scene,
  onChange,
  onSave,
}: PlannedSceneEditorProps) {
  const update = (patch: Partial<PlannedScene>) => {
    const updated = { ...scene, ...patch };
    onChange(updated);
  };

  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-300">
          {scene.sceneId.replace(/_/g, " ")}
        </h3>
        {onSave && (
          <button
            onClick={() => onSave(scene)}
            className="text-xs text-forge-500 hover:text-forge-400"
          >
            Save
          </button>
        )}
      </div>

      {/* Narration */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Narration</label>
        <textarea
          className="input-field h-24 resize-none text-sm"
          value={scene.narration}
          onChange={(e) => update({ narration: e.target.value })}
          placeholder="Write what the voiceover should say for this scene..."
        />
      </div>

      {/* Intent */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Intent</label>
        <input
          className="input-field text-sm"
          value={scene.intent}
          onChange={(e) => update({ intent: e.target.value })}
          placeholder="What this scene demonstrates"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Duration */}
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Duration (sec)
          </label>
          <input
            type="number"
            step="0.5"
            min="1"
            className="input-field text-sm"
            value={scene.estimatedDurationSec}
            onChange={(e) =>
              update({
                estimatedDurationSec: parseFloat(e.target.value) || 5,
              })
            }
          />
        </div>

        {/* Camera behavior — show current, not editable here since it's planned */}
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Camera
          </label>
          <select
            className="input-field text-sm"
            value={inferCameraBehavior(scene)}
            onChange={(e) => {
              // Regenerating keyframes would require re-planning,
              // but we store the preference for next re-plan
              (scene as any)._cameraBehavior = e.target.value;
              onChange({ ...scene });
            }}
          >
            {CAMERA_BEHAVIORS.map((b) => (
              <option key={b} value={b}>
                {b.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Info */}
      <div className="text-xs text-gray-600 space-y-0.5">
        <p>
          {scene.camera.length} camera keyframe{scene.camera.length !== 1 ? "s" : ""} &middot;{" "}
          {scene.overlays.length} overlay{scene.overlays.length !== 1 ? "s" : ""}
        </p>
      </div>
    </div>
  );
}

function inferCameraBehavior(scene: PlannedScene): string {
  // Try to infer from keyframe patterns
  if (scene.camera.length === 0) return "steady_hold";
  if (scene.camera.length >= 4) return "detail_scan";
  if (scene.camera.length === 1) return "steady_hold";

  const scales = scene.camera.map((k) => k.scale);
  const maxScale = Math.max(...scales);

  if (maxScale > 1.5) return "slow_reveal";
  if (maxScale > 1.2) return "hero_zoom";

  return (scene as any)._cameraBehavior || "steady_hold";
}
