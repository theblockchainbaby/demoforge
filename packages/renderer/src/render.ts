import path from "node:path";
import { mkdir } from "node:fs/promises";
import type { PlannedScene } from "@demoforge/planner";
import type { BrandConfig } from "@demoforge/parser";

export interface RenderConfig {
  scenes: PlannedScene[];
  outputPath: string;
  fps?: number;
  width?: number;
  height?: number;
  /** Path to background screen recording video */
  backgroundVideoPath?: string;
  /** Paths to per-scene screenshots (ordered by scene) */
  screenshotPaths?: string[];
  /** Brand configuration for visual styling */
  brand?: BrandConfig;
}

export interface ClipConfig extends RenderConfig {
  /** Scene IDs to include in the clip */
  includeScenes: string[];
  /** Max duration in seconds */
  maxDurationSec?: number;
}

/**
 * Render a full demo video using Remotion.
 */
export async function renderDemo(config: RenderConfig): Promise<string> {
  const fps = config.fps || 30;
  const width = config.width || 1920;
  const height = config.height || 1080;
  const totalDuration = config.scenes.reduce(
    (sum, s) => sum + s.estimatedDurationSec,
    0
  );
  const totalFrames = Math.ceil(totalDuration * fps);

  // Ensure output directory exists
  await mkdir(path.dirname(config.outputPath), { recursive: true });

  console.log(
    `  Rendering ${config.scenes.length} scenes, ${totalDuration.toFixed(1)}s, ${totalFrames} frames @ ${fps}fps`
  );

  try {
    // Dynamic imports — these are heavy dependencies
    const { bundle } = await import("@remotion/bundler");
    const { renderMedia, selectComposition } = await import(
      "@remotion/renderer"
    );

    const entryPoint = path.resolve(
      import.meta.dirname,
      "remotion",
      "index.ts"
    );

    console.log("  Bundling Remotion project...");
    const bundled = await bundle({
      entryPoint,
      onProgress: (progress: number) => {
        if (progress % 25 === 0) {
          process.stdout.write(`  Bundle: ${progress}%\r`);
        }
      },
    });

    const inputProps = {
      scenes: config.scenes,
      screenshotPaths: config.screenshotPaths || [],
      backgroundVideoPath: config.backgroundVideoPath || null,
      brand: config.brand || null,
    };

    console.log("  Selecting composition...");
    const composition = await selectComposition({
      serveUrl: bundled,
      id: "DemoComposition",
      inputProps,
    });

    // Override duration based on actual scene data
    composition.durationInFrames = totalFrames;
    composition.fps = fps;
    composition.width = width;
    composition.height = height;

    console.log("  Rendering frames...");
    await renderMedia({
      composition,
      serveUrl: bundled,
      codec: "h264",
      outputLocation: config.outputPath,
      inputProps,
      onProgress: ({ progress }: { progress: number }) => {
        const pct = Math.round(progress * 100);
        if (pct % 10 === 0) {
          process.stdout.write(`  Render: ${pct}%\r`);
        }
      },
    });

    console.log(`  ✓ Rendered: ${config.outputPath}`);
    return config.outputPath;
  } catch (err: any) {
    // Fallback if Remotion packages aren't installed yet
    if (
      err.code === "ERR_MODULE_NOT_FOUND" ||
      err.code === "MODULE_NOT_FOUND"
    ) {
      console.log(
        "  ⚠ Remotion renderer not installed. Run: npm install @remotion/bundler @remotion/renderer"
      );
      console.log("  Writing scene plan as JSON instead...");

      const { writeFile } = await import("node:fs/promises");
      const planPath = config.outputPath.replace(/\.mp4$/, ".plan.json");
      await writeFile(
        planPath,
        JSON.stringify(
          {
            fps,
            width,
            height,
            totalFrames,
            totalDurationSec: totalDuration,
            scenes: config.scenes,
            screenshotPaths: config.screenshotPaths,
          },
          null,
          2
        )
      );
      console.log(`  ✓ Plan written: ${planPath}`);
      return planPath;
    }
    throw err;
  }
}

/**
 * Render a clip (subset of scenes) from a full demo.
 */
export async function renderClip(config: ClipConfig): Promise<string> {
  const filteredScenes = config.scenes.filter((s) =>
    config.includeScenes.includes(s.sceneId)
  );

  // Trim to max duration if specified
  let scenes = filteredScenes;
  if (config.maxDurationSec) {
    const trimmed: PlannedScene[] = [];
    let totalSec = 0;
    for (const scene of filteredScenes) {
      if (totalSec + scene.estimatedDurationSec > config.maxDurationSec) {
        // Truncate last scene
        trimmed.push({
          ...scene,
          estimatedDurationSec: config.maxDurationSec - totalSec,
        });
        break;
      }
      trimmed.push(scene);
      totalSec += scene.estimatedDurationSec;
    }
    scenes = trimmed;
  }

  // Filter screenshot paths to match included scenes
  const sceneIndexMap = new Map(
    config.scenes.map((s, i) => [s.sceneId, i])
  );
  const filteredScreenshots = config.screenshotPaths
    ? scenes.map(
        (s) => config.screenshotPaths![sceneIndexMap.get(s.sceneId) ?? 0]
      )
    : undefined;

  return renderDemo({
    ...config,
    scenes,
    screenshotPaths: filteredScreenshots,
  });
}
