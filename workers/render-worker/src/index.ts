import { Worker } from "bullmq";
import IORedis from "ioredis";
import { renderDemo } from "@demoforge/renderer";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const worker = new Worker(
  "render",
  async (job) => {
    const { scenes, outputPath, format } = job.data;

    console.log(`[render-worker] Starting job ${job.id} (${format})`);

    const result = await renderDemo({
      scenes,
      outputPath: outputPath || `./renders/${job.id}.mp4`,
    });

    console.log(`[render-worker] Job ${job.id} complete: ${result}`);
    return { outputPath: result };
  },
  { connection, concurrency: 1 }
);

worker.on("completed", (job) => {
  console.log(`[render-worker] Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`[render-worker] Job ${job?.id} failed:`, err.message);
});

console.log("[render-worker] Listening for render jobs...");
