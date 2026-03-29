"use client";

import type { FocusTarget } from "@/lib/types";
import { EMPHASIS_TYPES } from "@/lib/types";

interface FocusTargetEditorProps {
  target: FocusTarget;
  index: number;
  onChange: (target: FocusTarget) => void;
  onRemove: () => void;
}

export function FocusTargetEditor({
  target,
  index,
  onChange,
  onRemove,
}: FocusTargetEditorProps) {
  const update = (patch: Partial<FocusTarget>) => {
    onChange({ ...target, ...patch });
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 font-mono w-5">
            {index + 1}
          </span>
          <select
            className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white"
            value={target.emphasis}
            onChange={(e) => update({ emphasis: e.target.value as any })}
          >
            {EMPHASIS_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={onRemove}
          className="text-red-400/60 hover:text-red-400 text-xs px-1"
        >
          x
        </button>
      </div>

      <input
        className="input-field text-xs w-full"
        value={target.selector}
        onChange={(e) => update({ selector: e.target.value })}
        placeholder="CSS selector (comma-separated fallbacks)"
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          className="input-field text-xs"
          value={target.description || ""}
          onChange={(e) => update({ description: e.target.value })}
          placeholder="Description"
        />
        {target.emphasis === "callout" && (
          <input
            className="input-field text-xs"
            value={target.calloutText || ""}
            onChange={(e) => update({ calloutText: e.target.value })}
            placeholder="Callout label text"
          />
        )}
        <input
          type="number"
          step="0.1"
          min="0"
          max="1"
          className="input-field text-xs"
          value={target.activateAt ?? ""}
          onChange={(e) =>
            update({
              activateAt: e.target.value
                ? parseFloat(e.target.value)
                : undefined,
            })
          }
          placeholder="Activate at (0-1)"
        />
      </div>
    </div>
  );
}
