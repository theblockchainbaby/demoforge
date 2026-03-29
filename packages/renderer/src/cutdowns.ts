import path from "node:path";
import { mkdir } from "node:fs/promises";
import type { PlannedScene } from "@demoforge/planner";
import type { OutputFormat, BrandConfig } from "@demoforge/parser";
import { renderClip } from "./render.js";

export interface CutdownConfig {
  /** All planned scenes from the full demo */
  scenes: PlannedScene[];
  /** Output format specifications */
  formats: OutputFormat[];
  /** Base output directory */
  outputDir: string;
  /** Per-scene screenshot paths */
  screenshotPaths?: string[];
  /** Brand config */
  brand?: BrandConfig;
  /** Frames per second */
  fps?: number;
}

export interface CutdownResult {
  format: OutputFormat;
  outputPath: string;
  sceneCount: number;
  durationSec: number;
}

/**
 * Generate multiple cutdown versions from a full demo plan.
 *
 * Given an array of output format specs, produces:
 * - Short clips (selected scenes, max duration)
 * - Square crops (1080x1080)
 * - Vertical clips (1080x1920 for mobile/social)
 */
export async function generateCutdowns(
  config: CutdownConfig
): Promise<CutdownResult[]> {
  const results: CutdownResult[] = [];
  const fps = config.fps || 30;

  await mkdir(config.outputDir, { recursive: true });

  for (const format of config.formats) {
    // Skip "full" — that's the main render
    if (format.type === "full") continue;

    console.log(`  Generating ${format.type} cutdown...`);

    const { scenes, sceneIds, duration } = selectScenes(
      config.scenes,
      format
    );

    if (scenes.length === 0) {
      console.log(`  ⚠ No scenes matched for ${format.type}, skipping`);
      continue;
    }

    const dimensions = getDimensions(format.type);
    const filename = `${format.type}_${sceneIds.join("-")}.mp4`;
    const outputPath = path.join(config.outputDir, filename);

    await renderClip({
      scenes,
      includeScenes: sceneIds,
      maxDurationSec: format.maxDurationSec,
      outputPath,
      fps,
      width: dimensions.width,
      height: dimensions.height,
      screenshotPaths: config.screenshotPaths,
      brand: config.brand,
    });

    results.push({
      format,
      outputPath,
      sceneCount: scenes.length,
      durationSec: duration,
    });

    console.log(
      `  ✓ ${format.type}: ${scenes.length} scenes, ${duration.toFixed(1)}s → ${outputPath}`
    );
  }

  return results;
}

/**
 * Select and trim scenes for a cutdown format.
 */
function selectScenes(
  allScenes: PlannedScene[],
  format: OutputFormat
): {
  scenes: PlannedScene[];
  sceneIds: string[];
  duration: number;
} {
  // Filter to specified scenes, or use all
  let scenes = format.includeScenes
    ? allScenes.filter((s) => format.includeScenes!.includes(s.sceneId))
    : [...allScenes];

  // If no explicit scenes and we have a max duration, pick the best scenes
  if (!format.includeScenes && format.maxDurationSec) {
    scenes = selectBestScenes(scenes, format.maxDurationSec);
  }

  // Trim to max duration
  if (format.maxDurationSec) {
    const trimmed: PlannedScene[] = [];
    let total = 0;
    for (const scene of scenes) {
      if (total >= format.maxDurationSec) break;
      const remaining = format.maxDurationSec - total;
      if (scene.estimatedDurationSec <= remaining) {
        trimmed.push(scene);
        total += scene.estimatedDurationSec;
      } else {
        // Truncate last scene
        trimmed.push({
          ...scene,
          estimatedDurationSec: remaining,
        });
        total += remaining;
      }
    }
    scenes = trimmed;
  }

  const duration = scenes.reduce((s, sc) => s + sc.estimatedDurationSec, 0);
  const sceneIds = scenes.map((s) => s.sceneId);

  return { scenes, sceneIds, duration };
}

/**
 * Heuristic: pick the most "interesting" scenes to fill the duration.
 * Scenes with more overlays and camera movement rank higher.
 */
function selectBestScenes(
  scenes: PlannedScene[],
  maxDurationSec: number
): PlannedScene[] {
  // Score each scene
  const scored = scenes.map((scene) => {
    let score = 0;
    // More overlays = more visually interesting
    score += scene.overlays.length * 2;
    // More camera keyframes = more motion
    score += scene.camera.length * 3;
    // Callouts are high value
    score += scene.overlays.filter((o) => o.calloutText).length * 5;
    // Penalize very short or very long scenes
    if (scene.estimatedDurationSec < 3) score -= 5;
    if (scene.estimatedDurationSec > 20) score -= 3;

    return { scene, score };
  });

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  // Greedily pick scenes until we fill the duration
  const selected: PlannedScene[] = [];
  let total = 0;
  for (const { scene } of scored) {
    if (total + scene.estimatedDurationSec > maxDurationSec) continue;
    selected.push(scene);
    total += scene.estimatedDurationSec;
  }

  // Re-sort by original order
  const orderMap = new Map(scenes.map((s, i) => [s.sceneId, i]));
  selected.sort(
    (a, b) => (orderMap.get(a.sceneId) ?? 0) - (orderMap.get(b.sceneId) ?? 0)
  );

  return selected;
}

function getDimensions(
  type: string
): { width: number; height: number } {
  switch (type) {
    case "vertical":
      return { width: 1080, height: 1920 };
    case "square":
      return { width: 1080, height: 1080 };
    case "short_clip":
    default:
      return { width: 1920, height: 1080 };
  }
}
