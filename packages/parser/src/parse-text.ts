/**
 * Free-text script parser.
 *
 * Parses human-written walkthrough scripts into structured scenes.
 * This is the "easy mode" input — for quick demos without full JSON definitions.
 *
 * Expected format (newline-separated blocks):
 *   Scene: <name>
 *   Intent: <what to show>
 *   Actions: <comma-separated steps>
 *   Focus: <comma-separated UI targets>
 *   Narration: <voiceover text>
 *   Camera: <behavior preset>  (optional)
 *   Transition: <type>  (optional)
 *   Duration: <seconds>  (optional)
 *
 * Blocks are separated by blank lines.
 */

export interface ParsedScene {
  sceneId: string;
  intent: string;
  actions: string[];
  focusTargets: string[];
  narration: string;
  cameraBehavior: CameraBehavior;
  transition?: string;
  durationOverrideSec?: number;
}

export type CameraBehavior =
  | "progressive_push_in"
  | "steady_hold"
  | "pan_across"
  | "spotlight_focus"
  | "follow_cursor"
  | "ken_burns"
  | "slow_reveal"
  | "detail_scan"
  | "hero_zoom"
  | "orbit";

export function parseScript(raw: string): ParsedScene[] {
  const blocks = raw
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    const lines = block.split("\n").map((l) => l.trim());
    const get = (prefix: string) =>
      lines
        .find((l) => l.toLowerCase().startsWith(prefix.toLowerCase()))
        ?.replace(new RegExp(`^${prefix}:?\\s*`, "i"), "") || "";

    const sceneName = get("Scene") || `scene_${idx + 1}`;
    const intent = get("Intent") || "show feature";
    const actionsRaw = get("Actions");
    const focusRaw = get("Focus");
    const narration = get("Narration") || intent;
    const cameraRaw = get("Camera");
    const transitionRaw = get("Transition");
    const durationRaw = get("Duration");

    const actions = actionsRaw
      ? actionsRaw.split(",").map((a) => a.trim())
      : [];
    const focusTargets = focusRaw
      ? focusRaw.split(",").map((f) => f.trim())
      : [];

    const cameraBehavior = cameraRaw
      ? (cameraRaw as CameraBehavior)
      : inferCameraBehavior(actions, focusTargets);

    const durationOverrideSec = durationRaw
      ? parseFloat(durationRaw)
      : undefined;

    return {
      sceneId: toSnakeCase(sceneName),
      intent,
      actions,
      focusTargets,
      narration,
      cameraBehavior,
      transition: transitionRaw || undefined,
      durationOverrideSec,
    };
  });
}

function inferCameraBehavior(
  actions: string[],
  focusTargets: string[]
): CameraBehavior {
  const allText = [...actions, ...focusTargets].join(" ").toLowerCase();

  if (allText.includes("scroll") || allText.includes("pan"))
    return "pan_across";
  if (allText.includes("highlight") || allText.includes("badge"))
    return "spotlight_focus";
  if (focusTargets.length >= 3) return "progressive_push_in";
  return "steady_hold";
}

function toSnakeCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}
