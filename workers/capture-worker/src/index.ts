import { Worker } from "bullmq";
import IORedis from "ioredis";
import { DemoCaptureEngine } from "@demoforge/capture";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const worker = new Worker(
  "capture",
  async (job) => {
    const { appUrl, credentials, steps, outputDir } = job.data;

    console.log(`[capture-worker] Starting job ${job.id}`);

    const engine = new DemoCaptureEngine({
      appUrl,
      credentials,
      outputDir: outputDir || `./captures/${job.id}`,
    });

    await engine.init();

    if (credentials) {
      await engine.login();
    }

    if (steps?.length) {
      await engine.executeSteps(steps);
    }

    const result = await engine.finish();

    console.log(`[capture-worker] Job ${job.id} complete`);
    return result;
  },
  { connection, concurrency: 2 }
);

worker.on("completed", (job) => {
  console.log(`[capture-worker] Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`[capture-worker] Job ${job?.id} failed:`, err.message);
});

console.log("[capture-worker] Listening for capture jobs...");
