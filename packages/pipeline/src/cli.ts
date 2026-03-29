#!/usr/bin/env tsx
/**
 * DemoForge CLI
 *
 * Usage:
 *   npx tsx packages/pipeline/src/cli.ts [options]
 *
 * Options:
 *   --walkthrough <name>   Walkthrough to run (default: vitros)
 *   --output <dir>         Output directory (default: ./output)
 *   --skip-capture         Skip browser capture step
 *   --skip-voice           Skip voiceover generation
 *   --skip-render          Skip video rendering
 *   --headed               Run browser in visible mode
 *   --dry-run              Validate + plan only, no capture/voice/render
 */
import { runPipeline } from "./index.js";
import {
  vitrosWalkthrough,
  validateWalkthrough,
  walkthroughToScenes,
  type Walkthrough,
} from "@demoforge/parser";
import { planAllScenes } from "@demoforge/planner";
import { readFile } from "node:fs/promises";

async function main() {
  const args = process.argv.slice(2);
  const getFlag = (flag: string) => args.includes(flag);
  const getArg = (flag: string) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
  };

  const walkthroughName = getArg("--walkthrough") || "vitros";
  const outputDir = getArg("--output") || "./output";
  const skipCapture = getFlag("--skip-capture");
  const skipVoice = getFlag("--skip-voice");
  const skipRender = getFlag("--skip-render");
  const headed = getFlag("--headed");
  const dryRun = getFlag("--dry-run");

  // Load walkthrough
  let walkthrough: Walkthrough;

  if (walkthroughName === "vitros") {
    walkthrough = {
      ...vitrosWalkthrough,
      appUrl: process.env.DEMO_APP_URL || vitrosWalkthrough.appUrl,
      credentials: {
        username: process.env.DEMO_APP_USERNAME || vitrosWalkthrough.credentials?.username || "",
        password: process.env.DEMO_APP_PASSWORD || vitrosWalkthrough.credentials?.password || "",
      },
    };
  } else if (walkthroughName.endsWith(".json")) {
    // Load custom walkthrough from JSON file
    const content = await readFile(walkthroughName, "utf-8");
    walkthrough = JSON.parse(content) as Walkthrough;
  } else {
    console.error(`Unknown walkthrough: ${walkthroughName}`);
    console.error("Available: vitros, or provide a path to a .json file");
    process.exit(1);
  }

  // Dry run: validate + plan only
  if (dryRun) {
    console.log("\n━━━ DemoForge Dry Run ━━━\n");

    const errors = validateWalkthrough(walkthrough);
    if (errors.length > 0) {
      console.error("Validation errors:");
      errors.forEach((e) => console.error(`  ${e.path}: ${e.message}`));
      process.exit(1);
    }
    console.log("✓ Walkthrough is valid\n");

    const scenes = walkthroughToScenes(walkthrough);
    const planned = planAllScenes(scenes, {
      canvasWidth: walkthrough.output.width,
      canvasHeight: walkthrough.output.height,
    });

    console.log(`Scenes (${planned.length}):`);
    let totalSec = 0;
    planned.forEach((s) => {
      console.log(
        `  ${s.sceneId.padEnd(25)} ${s.estimatedDurationSec.toFixed(1)}s  ${s.camera.length} keyframes  ${s.overlays.length} overlays`
      );
      totalSec += s.estimatedDurationSec;
    });
    console.log(`\nTotal estimated duration: ${totalSec.toFixed(1)}s`);
    console.log(`Output: ${walkthrough.output.width}x${walkthrough.output.height} @ ${walkthrough.output.fps}fps`);
    console.log(`Voice: ${walkthrough.voice.provider} / ${walkthrough.voice.style}`);
    console.log(`Formats: ${walkthrough.output.formats.map((f) => f.type).join(", ")}`);
    console.log("\n━━━ Dry Run Complete ━━━\n");
    return;
  }

  // Full pipeline run
  const result = await runPipeline(walkthrough, {
    outputDir,
    skipCapture,
    skipVoice,
    skipRender,
    headed,
  });

  console.log("Result summary:");
  console.log(`  Scenes planned: ${result.plannedScenes.length}`);
  console.log(`  Captions: ${result.captions.length}`);
  console.log(`  Voiceovers: ${result.voiceoverPaths.length}`);
  if (result.renderOutputPath) {
    console.log(`  Full demo: ${result.renderOutputPath}`);
  }
  if (result.cutdowns.length > 0) {
    console.log(`  Cutdowns: ${result.cutdowns.length}`);
    result.cutdowns.forEach((c) => {
      console.log(`    ${c.format}: ${c.sceneCount} scenes, ${c.durationSec.toFixed(1)}s → ${c.outputPath}`);
    });
  }
  console.log(`  Manifest: ${result.manifestPath}`);
}

main().catch((err) => {
  console.error("\nPipeline failed:", err.message);
  process.exit(1);
});
