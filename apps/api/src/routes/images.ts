import { FastifyInstance } from "fastify";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { projects } from "./projects.js";
import { planAllScenes } from "@demoforge/planner";
import type { ParsedScene } from "@demoforge/parser";

export async function imageRoutes(app: FastifyInstance) {
  // Upload images as scene screenshots
  app.post("/:id/images", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const { images } = req.body as {
      images: {
        id: string;
        name: string;
        dataUrl: string;
        width?: number;
        height?: number;
        position: number;
      }[];
    };

    if (!images || images.length === 0) {
      return reply.code(400).send({ error: "No images provided" });
    }

    // Save images to disk
    const outputDir = join(".", "uploads", id);
    await mkdir(outputDir, { recursive: true });

    const savedPaths: string[] = [];
    for (const img of images) {
      // Extract base64 data from data URL
      const matches = img.dataUrl.match(/^data:image\/\w+;base64,(.+)$/);
      if (!matches) continue;

      const buffer = Buffer.from(matches[1], "base64");
      const ext = img.name.split(".").pop() || "png";
      const filename = `scene_${img.position + 1}.${ext}`;
      const filepath = join(outputDir, filename);

      await writeFile(filepath, buffer);
      savedPaths.push(filepath);
    }

    // Auto-generate scenes from uploaded images
    const isShowcase = project.projectType === "product_showcase";
    const showcaseCameras = [
      "ken_burns",
      "slow_reveal",
      "detail_scan",
      "hero_zoom",
      "orbit",
    ] as const;

    const parsedScenes: ParsedScene[] = images
      .sort((a, b) => a.position - b.position)
      .map((img, i) => {
        const sceneName = img.name
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9]+/g, "_")
          .toLowerCase();

        // Showcase mode: cycle through cinematic camera behaviors
        // First image gets hero_zoom, rest cycle through ken_burns, detail_scan, etc.
        const showcaseBehavior =
          i === 0
            ? ("hero_zoom" as const)
            : showcaseCameras[i % showcaseCameras.length];

        return {
          sceneId: sceneName || `scene_${i + 1}`,
          intent: isShowcase
            ? `Showcase ${img.name.replace(/\.[^.]+$/, "")}`
            : `Show ${img.name.replace(/\.[^.]+$/, "")}`,
          actions: [`display ${img.name}`],
          focusTargets: [],
          narration: "",
          cameraBehavior: isShowcase ? showcaseBehavior : ("steady_hold" as const),
          // Showcase scenes get longer duration for cinematic feel
          durationOverrideSec: isShowcase ? 6 : undefined,
        };
      });

    // Plan scenes
    const plannedScenes = planAllScenes(parsedScenes, {
      canvasWidth: images[0]?.width || 1920,
      canvasHeight: images[0]?.height || 1080,
    });

    // Update project
    project.scenes = plannedScenes;
    project.images = images.map((img, i) => ({
      id: img.id,
      name: img.name,
      path: savedPaths[i],
      width: img.width,
      height: img.height,
      position: img.position,
      sceneId: parsedScenes[i].sceneId,
    }));
    project.screenshotPaths = savedPaths;
    project.status = "planned";

    return {
      projectId: id,
      imageCount: savedPaths.length,
      scenes: plannedScenes,
    };
  });

  // Upload video (screen recording)
  app.post("/:id/video", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const data = await req.file();
    if (!data) {
      return reply.code(400).send({ error: "No video file provided" });
    }

    // Save video to disk
    const outputDir = join(".", "uploads", id);
    await mkdir(outputDir, { recursive: true });

    const ext = data.filename.split(".").pop() || "mp4";
    const filename = `recording.${ext}`;
    const filepath = join(outputDir, filename);

    const writeStream = createWriteStream(filepath);
    await pipeline(data.file, writeStream);

    const absolutePath = resolve(filepath);

    // Update project with video path
    project.videoPath = absolutePath;
    project.sourceType = "video";
    project.status = "planned";

    return {
      projectId: id,
      videoPath: absolutePath,
    };
  });

  // Get project images
  app.get("/:id/images", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    return { projectId: id, images: project.images || [] };
  });
}
