import type { ParsedScene, CameraBehavior } from "@demoforge/parser";

export interface CameraKeyframe {
  x: number;
  y: number;
  scale: number;
  durationMs: number;
}

export interface PlannedScene {
  sceneId: string;
  intent: string;
  narration: string;
  estimatedDurationSec: number;
  camera: CameraKeyframe[];
  overlays: Overlay[];
  transition?: { type: string; durationMs: number };
}

export interface Overlay {
  type: "spotlight" | "callout" | "cursor_pulse" | "outline";
  target: string;
  startSec: number;
  durationSec: number;
  calloutText?: string;
}

export interface PlanOptions {
  preset?: string;
  canvasWidth?: number;
  canvasHeight?: number;
}

export interface DomBox {
  selector: string;
  description?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const DEFAULTS = {
  canvasWidth: 1920,
  canvasHeight: 1080,
  baseDurationPerAction: 4,
  transitionBuffer: 1.5,
};

/**
 * Plan a single scene: generate camera keyframes and overlays.
 * If DOM boxes from capture are available, use real coordinates.
 */
export function planScene(
  scene: ParsedScene,
  options: PlanOptions = {},
  domBoxes?: DomBox[]
): PlannedScene {
  const width = options.canvasWidth || DEFAULTS.canvasWidth;
  const height = options.canvasHeight || DEFAULTS.canvasHeight;

  const estimatedDurationSec =
    scene.durationOverrideSec ||
    scene.actions.length * DEFAULTS.baseDurationPerAction +
      DEFAULTS.transitionBuffer;

  const camera = domBoxes?.length
    ? generateCameraFromDom(scene.cameraBehavior, domBoxes, width, height)
    : generateCameraKeyframes(scene.cameraBehavior, scene.focusTargets.length, width, height);

  const overlays = generateOverlays(scene, estimatedDurationSec);

  return {
    sceneId: scene.sceneId,
    intent: scene.intent,
    narration: scene.narration,
    estimatedDurationSec,
    camera,
    overlays,
    transition: scene.transition
      ? { type: scene.transition, durationMs: 400 }
      : undefined,
  };
}

/** @deprecated Use planScene instead */
export function planScenes(
  scene: ParsedScene,
  options: PlanOptions = {}
): PlannedScene {
  return planScene(scene, options);
}

/**
 * Plan all scenes from a parsed walkthrough.
 */
export function planAllScenes(
  scenes: ParsedScene[],
  options: PlanOptions = {},
  domBoxesByScene?: Map<string, DomBox[]>
): PlannedScene[] {
  return scenes.map((scene) =>
    planScene(scene, options, domBoxesByScene?.get(scene.sceneId))
  );
}

// ─── Camera from real DOM boxes ──────────────────────────────────────

function generateCameraFromDom(
  behavior: CameraBehavior,
  boxes: DomBox[],
  width: number,
  height: number
): CameraKeyframe[] {
  if (boxes.length === 0) {
    return [{ x: width / 2, y: height / 2, scale: 1.0, durationMs: 0 }];
  }

  switch (behavior) {
    case "progressive_push_in":
      return boxes.map((box, i) => ({
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        scale: 1.0 + i * 0.1,
        durationMs: 500,
      }));

    case "pan_across": {
      const sorted = [...boxes].sort((a, b) => a.x - b.x);
      return sorted.map((box) => ({
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        scale: 1.05,
        durationMs: 700,
      }));
    }

    case "spotlight_focus": {
      const primary = boxes[0];
      const cx = primary.x + primary.width / 2;
      const cy = primary.y + primary.height / 2;
      // Calculate zoom to fill ~60% of canvas with the target
      const zoomScale = Math.min(
        (width * 0.6) / primary.width,
        (height * 0.6) / primary.height,
        1.8
      );
      return [
        { x: cx, y: cy, scale: 1.0, durationMs: 300 },
        { x: cx, y: cy, scale: zoomScale, durationMs: 500 },
        { x: cx, y: cy, scale: zoomScale - 0.05, durationMs: 200 },
      ];
    }

    case "follow_cursor":
      return boxes.map((box) => ({
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        scale: 1.15,
        durationMs: 400,
      }));

    case "steady_hold":
    default:
      return [{ x: width / 2, y: height / 2, scale: 1.0, durationMs: 0 }];
  }
}

// ─── Camera from heuristics (no DOM data) ────────────────────────────

function generateCameraKeyframes(
  behavior: CameraBehavior,
  targetCount: number,
  width: number,
  height: number
): CameraKeyframe[] {
  const cx = width / 2;
  const cy = height / 2;

  switch (behavior) {
    case "progressive_push_in":
      return Array.from({ length: Math.max(targetCount, 2) }, (_, i) => ({
        x: cx + i * 60,
        y: cy + i * 40,
        scale: 1.0 + i * 0.08,
        durationMs: 500,
      }));

    case "pan_across":
      return [
        { x: width * 0.25, y: cy, scale: 1.0, durationMs: 600 },
        { x: cx, y: cy, scale: 1.05, durationMs: 800 },
        { x: width * 0.75, y: cy, scale: 1.0, durationMs: 600 },
      ];

    case "spotlight_focus":
      return [
        { x: cx, y: cy, scale: 1.0, durationMs: 300 },
        { x: cx, y: cy, scale: 1.35, durationMs: 500 },
        { x: cx, y: cy, scale: 1.3, durationMs: 200 },
      ];

    case "follow_cursor":
      return [
        { x: cx, y: cy, scale: 1.1, durationMs: 400 },
        { x: cx + 100, y: cy + 50, scale: 1.15, durationMs: 400 },
      ];

    // ─── Product showcase behaviors ───────────────────────────────

    case "ken_burns":
      // Slow drift + gentle zoom — classic documentary/product feel
      return [
        { x: cx - 80, y: cy - 40, scale: 1.0, durationMs: 2000 },
        { x: cx + 60, y: cy + 30, scale: 1.12, durationMs: 3000 },
        { x: cx + 20, y: cy, scale: 1.08, durationMs: 1500 },
      ];

    case "slow_reveal":
      // Start zoomed in on a detail, slowly pull out to show the full product
      return [
        { x: cx, y: cy * 0.7, scale: 1.6, durationMs: 500 },
        { x: cx, y: cy * 0.8, scale: 1.35, durationMs: 1500 },
        { x: cx, y: cy, scale: 1.0, durationMs: 2000 },
      ];

    case "detail_scan":
      // Pan across the image hitting multiple detail points
      return [
        { x: width * 0.3, y: height * 0.3, scale: 1.4, durationMs: 1200 },
        { x: width * 0.7, y: height * 0.35, scale: 1.45, durationMs: 1200 },
        { x: width * 0.5, y: height * 0.7, scale: 1.4, durationMs: 1200 },
        { x: cx, y: cy, scale: 1.0, durationMs: 1000 },
      ];

    case "hero_zoom":
      // Hold wide, then punch in to center — dramatic product hero shot
      return [
        { x: cx, y: cy, scale: 1.0, durationMs: 1500 },
        { x: cx, y: cy, scale: 1.3, durationMs: 800 },
        { x: cx, y: cy, scale: 1.25, durationMs: 500 },
      ];

    case "orbit":
      // Simulate orbital movement around the subject
      return [
        { x: cx - 100, y: cy, scale: 1.1, durationMs: 1000 },
        { x: cx, y: cy - 60, scale: 1.15, durationMs: 1000 },
        { x: cx + 100, y: cy, scale: 1.1, durationMs: 1000 },
        { x: cx, y: cy + 40, scale: 1.05, durationMs: 1000 },
        { x: cx, y: cy, scale: 1.0, durationMs: 800 },
      ];

    case "steady_hold":
    default:
      return [{ x: cx, y: cy, scale: 1.0, durationMs: 0 }];
  }
}

// ─── Overlays ────────────────────────────────────────────────────────

function generateOverlays(
  scene: ParsedScene,
  totalDuration: number
): Overlay[] {
  const overlays: Overlay[] = [];
  const step = totalDuration / Math.max(scene.focusTargets.length, 1);

  scene.focusTargets.forEach((target, i) => {
    overlays.push({
      type: scene.cameraBehavior === "spotlight_focus" ? "spotlight" : "callout",
      target,
      startSec: i * step,
      durationSec: step * 0.8,
    });
  });

  scene.actions.forEach((_, i) => {
    overlays.push({
      type: "cursor_pulse",
      target: `action_${i}`,
      startSec: i * DEFAULTS.baseDurationPerAction + 1,
      durationSec: 0.4,
    });
  });

  return overlays;
}
