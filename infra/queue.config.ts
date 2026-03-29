import { Queue } from "bullmq";
import IORedis from "ioredis";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

export const captureQueue = new Queue("capture", { connection });
export const renderQueue = new Queue("render", { connection });

export async function addCaptureJob(projectId: string, data: any) {
  return captureQueue.add(`capture-${projectId}`, {
    projectId,
    ...data,
  });
}

export async function addRenderJob(projectId: string, data: any) {
  return renderQueue.add(`render-${projectId}`, {
    projectId,
    ...data,
  });
}
