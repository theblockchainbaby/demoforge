"use client";

import { useState } from "react";
import type {
  WalkthroughScene,
  CaptureAction,
  FocusTarget,
} from "@/lib/types";
import {
  CAMERA_BEHAVIORS,
  ACTION_TYPES,
  EMPHASIS_TYPES,
  TRANSITION_TYPES,
} from "@/lib/types";
import { ActionEditor } from "./ActionEditor";
import { FocusTargetEditor } from "./FocusTargetEditor";

interface SceneEditorProps {
  scene: WalkthroughScene;
  onChange: (scene: WalkthroughScene) => void;
}

export function SceneEditor({ scene, onChange }: SceneEditorProps) {
  const [activeTab, setActiveTab] = useState<"general" | "actions" | "focus" | "camera">("general");

  const update = (patch: Partial<WalkthroughScene>) => {
    onChange({ ...scene, ...patch });
  };

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 bg-gray-900 rounded-lg p-1">
        {(["general", "actions", "focus", "camera"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-1.5 px-3 rounded text-xs font-medium transition-colors ${
              activeTab === tab
                ? "bg-gray-800 text-white"
                : "text-gray-400 hover:text-gray-300"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === "actions" && ` (${scene.actions.length})`}
            {tab === "focus" && ` (${scene.focusTargets.length})`}
          </button>
        ))}
      </div>

      {/* General */}
      {activeTab === "general" && (
        <div className="space-y-3">
          <Field label="Scene ID">
            <input
              className="input-field"
              value={scene.sceneId}
              onChange={(e) => update({ sceneId: e.target.value })}
            />
          </Field>
          <Field label="Intent">
            <input
              className="input-field"
              value={scene.intent}
              onChange={(e) => update({ intent: e.target.value })}
            />
          </Field>
          <Field label="Narration">
            <textarea
              className="input-field h-24 resize-none"
              value={scene.narration}
              onChange={(e) => update({ narration: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Camera Behavior">
              <select
                className="input-field"
                value={scene.cameraBehavior}
                onChange={(e) => update({ cameraBehavior: e.target.value })}
              >
                {CAMERA_BEHAVIORS.map((b) => (
                  <option key={b} value={b}>
                    {b.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Transition">
              <select
                className="input-field"
                value={scene.transition?.type || "fade"}
                onChange={(e) =>
                  update({
                    transition: {
                      type: e.target.value,
                      durationMs: scene.transition?.durationMs || 400,
                    },
                  })
                }
              >
                {TRANSITION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Duration Override (seconds)">
            <input
              type="number"
              step="0.5"
              className="input-field"
              value={scene.durationOverrideSec || ""}
              placeholder="Auto"
              onChange={(e) =>
                update({
                  durationOverrideSec: e.target.value
                    ? parseFloat(e.target.value)
                    : undefined,
                })
              }
            />
          </Field>
        </div>
      )}

      {/* Actions */}
      {activeTab === "actions" && (
        <div className="space-y-2">
          {scene.actions.map((action, i) => (
            <ActionEditor
              key={i}
              action={action}
              index={i}
              onChange={(updated) => {
                const actions = [...scene.actions];
                actions[i] = updated;
                update({ actions });
              }}
              onRemove={() => {
                update({ actions: scene.actions.filter((_, j) => j !== i) });
              }}
              onMoveUp={
                i > 0
                  ? () => {
                      const actions = [...scene.actions];
                      [actions[i - 1], actions[i]] = [actions[i], actions[i - 1]];
                      update({ actions });
                    }
                  : undefined
              }
              onMoveDown={
                i < scene.actions.length - 1
                  ? () => {
                      const actions = [...scene.actions];
                      [actions[i], actions[i + 1]] = [actions[i + 1], actions[i]];
                      update({ actions });
                    }
                  : undefined
              }
            />
          ))}
          <button
            onClick={() =>
              update({
                actions: [
                  ...scene.actions,
                  { action: "click", target: "", description: "" },
                ],
              })
            }
            className="w-full py-2 border border-dashed border-gray-700 rounded-lg text-sm text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
          >
            + Add Action
          </button>
        </div>
      )}

      {/* Focus Targets */}
      {activeTab === "focus" && (
        <div className="space-y-2">
          {scene.focusTargets.map((target, i) => (
            <FocusTargetEditor
              key={i}
              target={target}
              index={i}
              onChange={(updated) => {
                const focusTargets = [...scene.focusTargets];
                focusTargets[i] = updated;
                update({ focusTargets });
              }}
              onRemove={() => {
                update({
                  focusTargets: scene.focusTargets.filter((_, j) => j !== i),
                });
              }}
            />
          ))}
          <button
            onClick={() =>
              update({
                focusTargets: [
                  ...scene.focusTargets,
                  { selector: "", emphasis: "zoom" as const },
                ],
              })
            }
            className="w-full py-2 border border-dashed border-gray-700 rounded-lg text-sm text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
          >
            + Add Focus Target
          </button>
        </div>
      )}

      {/* Camera (read-only preview of planned keyframes) */}
      {activeTab === "camera" && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">
            Camera keyframes are generated from the scene plan. Edit camera
            behavior and focus targets to change them.
          </p>
          <Field label="Camera Behavior">
            <select
              className="input-field"
              value={scene.cameraBehavior}
              onChange={(e) => update({ cameraBehavior: e.target.value })}
            >
              {CAMERA_BEHAVIORS.map((b) => (
                <option key={b} value={b}>
                  {b.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Transition Duration (ms)">
            <input
              type="number"
              step="50"
              className="input-field"
              value={scene.transition?.durationMs || 400}
              onChange={(e) =>
                update({
                  transition: {
                    type: scene.transition?.type || "fade",
                    durationMs: parseInt(e.target.value) || 400,
                  },
                })
              }
            />
          </Field>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1">{label}</label>
      {children}
    </div>
  );
}
