"use client";

import type { CaptureAction } from "@/lib/types";
import { ACTION_TYPES } from "@/lib/types";

interface ActionEditorProps {
  action: CaptureAction;
  index: number;
  onChange: (action: CaptureAction) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export function ActionEditor({
  action,
  index,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: ActionEditorProps) {
  const update = (patch: Partial<CaptureAction>) => {
    onChange({ ...action, ...patch });
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 font-mono w-5">{index + 1}</span>
          <select
            className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white"
            value={action.action}
            onChange={(e) => update({ action: e.target.value })}
          >
            {ACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            className="bg-transparent text-xs text-gray-400 border-none outline-none flex-1"
            value={action.description || ""}
            onChange={(e) => update({ description: e.target.value })}
            placeholder="Description..."
          />
        </div>
        <div className="flex items-center gap-1">
          {onMoveUp && (
            <button
              onClick={onMoveUp}
              className="text-gray-500 hover:text-gray-300 text-xs px-1"
              title="Move up"
            >
              ^
            </button>
          )}
          {onMoveDown && (
            <button
              onClick={onMoveDown}
              className="text-gray-500 hover:text-gray-300 text-xs px-1"
              title="Move down"
            >
              v
            </button>
          )}
          <button
            onClick={onRemove}
            className="text-red-400/60 hover:text-red-400 text-xs px-1"
            title="Remove"
          >
            x
          </button>
        </div>
      </div>

      {/* Action-specific fields */}
      <div className="grid grid-cols-2 gap-2">
        {(action.action === "click" ||
          action.action === "hover" ||
          action.action === "select" ||
          action.action === "type") && (
          <input
            className="input-field text-xs col-span-2"
            value={action.target || ""}
            onChange={(e) => update({ target: e.target.value })}
            placeholder="CSS selector or target"
          />
        )}

        {action.action === "navigate" && (
          <input
            className="input-field text-xs col-span-2"
            value={action.url || ""}
            onChange={(e) => update({ url: e.target.value })}
            placeholder="URL or path"
          />
        )}

        {action.action === "type" && (
          <input
            className="input-field text-xs col-span-2"
            value={action.value || ""}
            onChange={(e) => update({ value: e.target.value })}
            placeholder="Text to type"
          />
        )}

        {action.action === "wait" && (
          <input
            type="number"
            className="input-field text-xs"
            value={action.durationMs || ""}
            onChange={(e) =>
              update({ durationMs: parseInt(e.target.value) || undefined })
            }
            placeholder="Duration (ms)"
          />
        )}

        {action.action === "scroll" && (
          <input
            type="number"
            className="input-field text-xs"
            value={action.deltaY || ""}
            onChange={(e) =>
              update({ deltaY: parseInt(e.target.value) || undefined })
            }
            placeholder="Scroll pixels"
          />
        )}

        {action.action === "screenshot" && (
          <input
            className="input-field text-xs"
            value={action.label || ""}
            onChange={(e) => update({ label: e.target.value })}
            placeholder="Screenshot label"
          />
        )}

        {(action.action === "click" || action.action === "hover") && (
          <input
            type="number"
            className="input-field text-xs"
            value={action.waitAfterMs || action.holdMs || ""}
            onChange={(e) => {
              const val = parseInt(e.target.value) || undefined;
              update(
                action.action === "hover"
                  ? { holdMs: val }
                  : { waitAfterMs: val }
              );
            }}
            placeholder={action.action === "hover" ? "Hold (ms)" : "Wait after (ms)"}
          />
        )}
      </div>
    </div>
  );
}
