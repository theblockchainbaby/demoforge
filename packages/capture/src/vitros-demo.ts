/**
 * VitrOS-specific capture runner.
 *
 * Usage:
 *   DEMO_APP_URL=https://... DEMO_APP_USERNAME=... DEMO_APP_PASSWORD=... npx tsx src/vitros-demo.ts
 *
 * This uses the full structured walkthrough definition from @demoforge/parser.
 */
import { DemoCaptureEngine } from "./index.js";
import { vitrosWalkthrough } from "@demoforge/parser";

async function main() {
  const walkthrough = {
    ...vitrosWalkthrough,
    appUrl: process.env.DEMO_APP_URL || vitrosWalkthrough.appUrl,
    credentials: {
      username: process.env.DEMO_APP_USERNAME || vitrosWalkthrough.credentials?.username || "",
      password: process.env.DEMO_APP_PASSWORD || vitrosWalkthrough.credentials?.password || "",
    },
  };

  console.log(`Starting VitrOS capture: ${walkthrough.name}`);
  console.log(`  URL: ${walkthrough.appUrl}`);
  console.log(`  Scenes: ${walkthrough.scenes.length}`);
  console.log();

  const engine = new DemoCaptureEngine({
    appUrl: walkthrough.appUrl,
    credentials: walkthrough.credentials,
    viewport: { width: walkthrough.output.width, height: walkthrough.output.height },
    outputDir: `./captures/${walkthrough.id}`,
    headless: process.env.HEADLESS !== "false",
  });

  await engine.init();
  await engine.login();

  const result = await engine.executeWalkthrough(walkthrough);

  console.log("Capture complete:");
  console.log(`  Total duration: ${(result.totalDurationMs / 1000).toFixed(1)}s`);
  console.log(`  Scenes captured: ${result.scenes.length}`);
  result.scenes.forEach((s) => {
    console.log(`    ${s.sceneId}: ${s.screenshots.length} screenshots, ${s.domBoxes.length} DOM boxes`);
  });
  console.log(`  Action log entries: ${result.actionLog.length}`);
  if (result.videoPath) {
    console.log(`  Video: ${result.videoPath}`);
  }

  // Write result manifest
  const { writeFile } = await import("node:fs/promises");
  await writeFile(
    `./captures/${walkthrough.id}/manifest.json`,
    JSON.stringify(result, null, 2)
  );
  console.log(`  Manifest: ./captures/${walkthrough.id}/manifest.json`);
}

main().catch((err) => {
  console.error("Capture failed:", err);
  process.exit(1);
});
