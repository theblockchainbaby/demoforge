import { FastifyInstance } from "fastify";
import { join, resolve } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { renderDemo } from "@demoforge/renderer";
import { generateCaptions } from "@demoforge/voice";
import { captionsToSrt, captionsToVtt } from "@demoforge/voice/captions";
import { projects } from "./projects.js";

// ─── Job type (mutable) ──────────────────────────────────────────────

interface JobRecord {
  id: string;
  projectId: string;
  type: "capture" | "render" | "pipeline";
  status: "queued" | "running" | "completed" | "failed";
  format?: string;
  progress: number;
  currentStage?: string;
  options?: any;
  result: any;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
}

// In-memory job store for MVP
export const jobs = new Map<string, JobRecord>();

function createJob(
  projectId: string,
  type: JobRecord["type"],
  extra?: Partial<JobRecord>
): JobRecord {
  const job: JobRecord = {
    id: crypto.randomUUID(),
    projectId,
    type,
    status: "queued",
    progress: 0,
    result: null,
    error: null,
    createdAt: new Date().toISOString(),
    completedAt: null,
    ...extra,
  };
  jobs.set(job.id, job);

  const project = projects.get(projectId);
  if (project) {
    if (!project.jobs) project.jobs = [];
    project.jobs.push(job);
  }

  return job;
}

// ─── Routes ──────────────────────────────────────────────────────────

export async function jobRoutes(app: FastifyInstance) {
  // Start full pipeline
  app.post("/:id/pipeline", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const options = (req.body as any) || {};
    const job = createJob(id, "pipeline", { options });

    // Run async — don't await
    runPipelineAsync(job.id, project);

    return reply.code(202).send(job);
  });

  // Start capture only
  app.post("/:id/capture", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const job = createJob(id, "capture");

    // Capture is done during project setup for now
    job.status = "completed";
    job.progress = 1;
    job.completedAt = new Date().toISOString();
    job.result = { message: "Capture skipped — use pipeline for full flow" };

    return reply.code(202).send(job);
  });

  // Start render only
  app.post("/:id/render", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const { format } = (req.body as any) || {};
    const job = createJob(id, "render", { format: format || "full" });

    // Run async — don't await
    runRenderJob(job.id, project);

    return reply.code(202).send(job);
  });

  // Get all jobs for a project
  app.get("/:id/jobs", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    return (project.jobs || []).sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });

  // Get a specific job
  app.get("/:id/jobs/:jobId", async (req, reply) => {
    const { jobId } = req.params as { id: string; jobId: string };
    const job = jobs.get(jobId);
    if (!job) return reply.code(404).send({ error: "Job not found" });
    return job;
  });

  // Serve rendered video file
  app.get("/:id/output/:filename", async (req, reply) => {
    const { id, filename } = req.params as { id: string; filename: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const filePath = project.latestRender?.outputPath;
    if (!filePath) {
      return reply.code(404).send({ error: "No render output available" });
    }

    const { createReadStream, existsSync } = await import("node:fs");
    if (!existsSync(filePath)) {
      return reply.code(404).send({ error: "Output file not found on disk" });
    }

    const ext = filename.split(".").pop() || "mp4";
    const mimeTypes: Record<string, string> = {
      mp4: "video/mp4",
      webm: "video/webm",
      json: "application/json",
      srt: "text/plain",
    };

    reply.header("Content-Type", mimeTypes[ext] || "application/octet-stream");
    reply.header("Content-Disposition", `inline; filename="${filename}"`);
    return reply.send(createReadStream(filePath));
  });
}

// ─── Real render execution ───────────────────────────────────────────

async function runRenderJob(jobId: string, project: any) {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = "running";
  job.currentStage = "preparing";
  job.progress = 0.05;

  try {
    const outputDir = resolve(".", "output", project.id, "renders");
    await mkdir(outputDir, { recursive: true });

    const outputPath = join(outputDir, `demo_${Date.now()}.mp4`);

    // Generate captions
    job.currentStage = "captions";
    job.progress = 0.1;

    const { captions, srtPath } = await generateProjectCaptions(project, outputDir);

    // Render video
    job.currentStage = "rendering";
    job.progress = 0.2;

    const result = await renderDemo({
      scenes: project.scenes || [],
      outputPath,
      fps: 30,
      width: 1920,
      height: 1080,
      backgroundVideoPath: project.videoPath || undefined,
      screenshotPaths: project.screenshotPaths || undefined,
      brand: project.walkthrough?.brand || undefined,
    });

    job.status = "completed";
    job.progress = 1;
    job.completedAt = new Date().toISOString();
    job.result = {
      outputPath: resolve(result),
      srtPath,
      sceneCount: project.scenes?.length || 0,
    };
    project.status = "completed";
    project.latestRender = job.result;
  } catch (err: any) {
    job.status = "failed";
    job.error = err.message || "Render failed";
    job.completedAt = new Date().toISOString();
    project.status = "failed";
    console.error(`Render job ${jobId} failed:`, err);
  }
}

// ─── Real pipeline execution ─────────────────────────────────────────

async function runPipelineAsync(jobId: string, project: any) {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = "running";

  try {
    // Step 1: Validate
    job.currentStage = "validate";
    job.progress = 0.05;

    if (!project.scenes || project.scenes.length === 0) {
      throw new Error("No scenes to render. Upload images, a video, or create a script first.");
    }

    // Step 2: Captions
    job.currentStage = "captions";
    job.progress = 0.15;

    const outputDir = resolve(".", "output", project.id);
    await mkdir(join(outputDir, "renders"), { recursive: true });

    const { captions, srtPath } = await generateProjectCaptions(project, outputDir);

    // Step 3: Render
    job.currentStage = "rendering";
    job.progress = 0.25;

    const renderOutputPath = join(outputDir, "renders", `demo_${Date.now()}.mp4`);

    const result = await renderDemo({
      scenes: project.scenes,
      outputPath: renderOutputPath,
      fps: 30,
      width: 1920,
      height: 1080,
      backgroundVideoPath: project.videoPath || undefined,
      screenshotPaths: project.screenshotPaths || undefined,
      brand: project.walkthrough?.brand || undefined,
    });

    // Step 4: Write manifest
    job.currentStage = "manifest";
    job.progress = 0.95;

    const manifest = {
      projectId: project.id,
      projectName: project.name,
      sceneCount: project.scenes.length,
      renderOutputPath: resolve(result),
      srtPath,
      captions,
      generatedAt: new Date().toISOString(),
    };
    const manifestPath = join(outputDir, "manifest.json");
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2));

    // Done
    job.status = "completed";
    job.progress = 1;
    job.completedAt = new Date().toISOString();
    job.result = {
      outputPath: resolve(result),
      srtPath,
      sceneCount: project.scenes.length,
      manifestPath: resolve(manifestPath),
    };
    project.status = "completed";
    project.latestRender = job.result;
  } catch (err: any) {
    job.status = "failed";
    job.error = err.message || "Pipeline failed";
    job.completedAt = new Date().toISOString();
    project.status = "failed";
    console.error(`Pipeline job ${jobId} failed:`, err);
  }
}

// ─── Shared helpers ──────────────────────────────────────────────────

async function generateProjectCaptions(project: any, outputDir: string) {
  let captionOffset = 0;
  const captionSegments = (project.scenes || []).map((scene: any) => {
    const seg = {
      text: scene.narration || "",
      sceneDurationSec: scene.estimatedDurationSec || 5,
      sceneStartSec: captionOffset,
    };
    captionOffset += seg.sceneDurationSec;
    return seg;
  });
  const captions = generateCaptions(captionSegments);

  const srtPath = join(outputDir, "captions.srt");
  const vttPath = join(outputDir, "captions.vtt");
  await writeFile(srtPath, captionsToSrt(captions));
  await writeFile(vttPath, captionsToVtt(captions));

  return { captions, srtPath: resolve(srtPath), vttPath: resolve(vttPath) };
}
