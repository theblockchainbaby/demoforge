import type { Walkthrough } from "@demoforge/parser";
import { walkthroughToScenes, validateWalkthrough } from "@demoforge/parser";
import { DemoCaptureEngine, type CaptureResult } from "@demoforge/capture";
import { planAllScenes, type PlannedScene } from "@demoforge/planner";
import { renderDemo, generateCutdowns, type CutdownResult } from "@demoforge/renderer";
import { generateVoiceover, generateCaptions, type Caption } from "@demoforge/voice";
import { captionsToSrt } from "@demoforge/voice/captions";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// ─── Pipeline Config ─────────────────────────────────────────────────

export interface PipelineConfig {
  /** Base output directory */
  outputDir: string;
  /** Skip browser capture (use existing screenshots) */
  skipCapture?: boolean;
  /** Skip voiceover generation */
  skipVoice?: boolean;
  /** Skip video rendering */
  skipRender?: boolean;
  /** Run browser in headed mode */
  headed?: boolean;
}

export interface PipelineResult {
  projectId: string;
  captureResult?: CaptureResult;
  plannedScenes: PlannedScene[];
  captions: Caption[];
  voiceoverPaths: string[];
  renderOutputPath?: string;
  cutdowns: CutdownResult[];
  srtPath?: string;
  manifestPath: string;
}

// ─── Pipeline Runner ─────────────────────────────────────────────────

export async function runPipeline(
  walkthrough: Walkthrough,
  config: PipelineConfig
): Promise<PipelineResult> {
  const projectDir = join(config.outputDir, walkthrough.id);
  await mkdir(projectDir, { recursive: true });

  console.log(`\n━━━ DemoForge Pipeline ━━━`);
  console.log(`Project: ${walkthrough.name}`);
  console.log(`Output:  ${projectDir}\n`);

  // ── Step 0: Validate ──────────────────────────────────────────────
  console.log("▸ Validating walkthrough...");
  const errors = validateWalkthrough(walkthrough);
  if (errors.length > 0) {
    console.error("  Validation errors:");
    errors.forEach((e) => console.error(`    ${e.path}: ${e.message}`));
    throw new Error(`Walkthrough validation failed with ${errors.length} errors`);
  }
  console.log("  ✓ Valid\n");

  // ── Step 1: Parse ─────────────────────────────────────────────────
  console.log("▸ Parsing walkthrough into scenes...");
  const parsedScenes = walkthroughToScenes(walkthrough);
  console.log(`  ✓ ${parsedScenes.length} scenes parsed\n`);

  // ── Step 2: Capture ───────────────────────────────────────────────
  let captureResult: CaptureResult | undefined;
  const domBoxesByScene = new Map();

  if (!config.skipCapture) {
    console.log("▸ Running browser capture...");
    const captureDir = join(projectDir, "captures");

    const engine = new DemoCaptureEngine({
      appUrl: walkthrough.appUrl,
      credentials: walkthrough.credentials,
      viewport: {
        width: walkthrough.output.width,
        height: walkthrough.output.height,
      },
      outputDir: captureDir,
      headless: !config.headed,
    });

    await engine.init();

    if (walkthrough.credentials?.username) {
      await engine.login();
    }

    captureResult = await engine.executeWalkthrough(walkthrough);

    // Collect DOM boxes for planner
    for (const sceneResult of captureResult.scenes) {
      domBoxesByScene.set(sceneResult.sceneId, sceneResult.domBoxes);
    }

    console.log(`  ✓ Captured ${captureResult.scenes.length} scenes`);
    console.log(`  ✓ ${captureResult.actionLog.length} actions logged`);
    if (captureResult.videoPath) {
      console.log(`  ✓ Video: ${captureResult.videoPath}`);
    }
    console.log();
  } else {
    console.log("▸ Skipping capture (--skip-capture)\n");
  }

  // ── Step 3: Plan ──────────────────────────────────────────────────
  console.log("▸ Planning scenes (camera, overlays, timing)...");
  const plannedScenes = planAllScenes(
    parsedScenes,
    {
      canvasWidth: walkthrough.output.width,
      canvasHeight: walkthrough.output.height,
    },
    domBoxesByScene.size > 0 ? domBoxesByScene : undefined
  );

  const totalDuration = plannedScenes.reduce(
    (sum, s) => sum + s.estimatedDurationSec,
    0
  );
  console.log(`  ✓ ${plannedScenes.length} scenes planned`);
  console.log(`  ✓ Estimated duration: ${totalDuration.toFixed(1)}s\n`);

  // ── Step 4: Voice ─────────────────────────────────────────────────
  const voiceoverPaths: string[] = [];
  const captions: Caption[] = [];

  if (!config.skipVoice) {
    console.log("▸ Generating voiceover + captions...");
    const voiceDir = join(projectDir, "voice");
    await mkdir(voiceDir, { recursive: true });

    // Generate voiceover for each scene
    let sceneStartSec = 0;
    for (const scene of plannedScenes) {
      const voicePath = join(voiceDir, `${scene.sceneId}.mp3`);
      const result = await generateVoiceover({
        text: scene.narration,
        style: walkthrough.voice.style,
        outputPath: voicePath,
      });
      voiceoverPaths.push(result.audioPath);
      sceneStartSec += scene.estimatedDurationSec;
    }

    // Generate captions
    let captionOffset = 0;
    const captionSegments = plannedScenes.map((scene) => {
      const seg = {
        text: scene.narration,
        sceneDurationSec: scene.estimatedDurationSec,
        sceneStartSec: captionOffset,
      };
      captionOffset += scene.estimatedDurationSec;
      return seg;
    });

    captions.push(...generateCaptions(captionSegments));

    // Write SRT file
    const srtContent = captionsToSrt(captions);
    const srtPath = join(projectDir, "captions.srt");
    await writeFile(srtPath, srtContent);

    console.log(`  ✓ ${voiceoverPaths.length} voiceover files`);
    console.log(`  ✓ ${captions.length} caption segments`);
    console.log(`  ✓ SRT: ${srtPath}\n`);
  } else {
    console.log("▸ Skipping voice (--skip-voice)\n");

    // Still generate captions from narration text
    let captionOffset = 0;
    const captionSegments = plannedScenes.map((scene) => {
      const seg = {
        text: scene.narration,
        sceneDurationSec: scene.estimatedDurationSec,
        sceneStartSec: captionOffset,
      };
      captionOffset += scene.estimatedDurationSec;
      return seg;
    });
    captions.push(...generateCaptions(captionSegments));
  }

  // ── Step 5: Render ────────────────────────────────────────────────
  let renderOutputPath: string | undefined;
  let cutdowns: CutdownResult[] = [];

  // Collect screenshot paths from capture results
  const screenshotPaths = captureResult
    ? captureResult.scenes.map((s) => s.screenshots[0]).filter(Boolean)
    : undefined;

  if (!config.skipRender) {
    console.log("▸ Rendering full demo video...");
    const renderDir = join(projectDir, "renders");
    await mkdir(renderDir, { recursive: true });

    renderOutputPath = join(renderDir, "demo.mp4");
    await renderDemo({
      scenes: plannedScenes,
      outputPath: renderOutputPath,
      fps: walkthrough.output.fps,
      width: walkthrough.output.width,
      height: walkthrough.output.height,
      backgroundVideoPath: captureResult?.videoPath,
      screenshotPaths,
      brand: walkthrough.brand,
    });

    console.log(`  ✓ Full demo: ${renderOutputPath}\n`);

    // ── Step 5b: Cutdowns ───────────────────────────────────────────
    const extraFormats = walkthrough.output.formats.filter(
      (f) => f.type !== "full"
    );
    if (extraFormats.length > 0) {
      console.log(`▸ Generating ${extraFormats.length} cutdown(s)...`);
      const cutdownDir = join(renderDir, "cutdowns");

      cutdowns = await generateCutdowns({
        scenes: plannedScenes,
        formats: walkthrough.output.formats,
        outputDir: cutdownDir,
        screenshotPaths,
        brand: walkthrough.brand,
        fps: walkthrough.output.fps,
      });

      console.log(`  ✓ ${cutdowns.length} cutdown(s) generated\n`);
    }
  } else {
    console.log("▸ Skipping render (--skip-render)\n");
  }

  // ── Step 6: Write manifest ────────────────────────────────────────
  const manifestPath = join(projectDir, "manifest.json");
  const manifest = {
    walkthrough: {
      id: walkthrough.id,
      name: walkthrough.name,
      appUrl: walkthrough.appUrl,
      sceneCount: walkthrough.scenes.length,
    },
    plannedScenes,
    captions,
    voiceoverPaths,
    renderOutputPath,
    cutdowns: cutdowns.map((c) => ({
      format: c.format.type,
      outputPath: c.outputPath,
      sceneCount: c.sceneCount,
      durationSec: c.durationSec,
    })),
    captureResult: captureResult
      ? {
          sceneCount: captureResult.scenes.length,
          totalDurationMs: captureResult.totalDurationMs,
          videoPath: captureResult.videoPath,
          scenes: captureResult.scenes.map((s) => ({
            sceneId: s.sceneId,
            screenshots: s.screenshots,
            domBoxCount: s.domBoxes.length,
          })),
        }
      : undefined,
    generatedAt: new Date().toISOString(),
  };
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2));

  console.log("━━━ Pipeline Complete ━━━");
  console.log(`Manifest: ${manifestPath}\n`);

  return {
    projectId: walkthrough.id,
    captureResult,
    plannedScenes,
    captions,
    voiceoverPaths,
    renderOutputPath,
    cutdowns,
    srtPath: join(projectDir, "captions.srt"),
    manifestPath,
  };
}
