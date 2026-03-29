import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import { projectRoutes } from "./routes/projects.js";
import { jobRoutes } from "./routes/jobs.js";
import { imageRoutes } from "./routes/images.js";
import { templateRoutes } from "./routes/templates.js";

const app = Fastify({
  logger: true,
  bodyLimit: 50 * 1024 * 1024, // 50MB for image uploads
});

await app.register(cors, { origin: true });
await app.register(multipart, {
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB for video uploads
});

app.register(projectRoutes, { prefix: "/projects" });
app.register(jobRoutes, { prefix: "/projects" });
app.register(imageRoutes, { prefix: "/projects" });
app.register(templateRoutes, { prefix: "/templates" });

app.get("/health", async () => ({ status: "ok", service: "demoforge-api" }));

const port = parseInt(process.env.API_PORT || "3001", 10);

try {
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`DemoForge API running on http://localhost:${port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
