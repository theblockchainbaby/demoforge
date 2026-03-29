import { FastifyInstance } from "fastify";
import {
  parseScript,
  walkthroughToScenes,
  validateWalkthrough,
  vitrosWalkthrough,
  type Walkthrough,
} from "@demoforge/parser";
import { planAllScenes } from "@demoforge/planner";

// In-memory store for MVP — replace with Postgres/Supabase
export const projects = new Map<string, any>();

export async function projectRoutes(app: FastifyInstance) {
  // Create project
  app.post("/", async (req, reply) => {
    const body = req.body as {
      name: string;
      appUrl: string;
      brandPreset?: string;
      projectType?: "saas_demo" | "product_showcase";
    };

    const id = crypto.randomUUID();
    const project = {
      id,
      name: body.name,
      appUrl: body.appUrl,
      brandPreset: body.brandPreset || "default",
      projectType: body.projectType || "saas_demo",
      status: "created",
      createdAt: new Date().toISOString(),
      scenes: [],
      walkthrough: null,
      jobs: [],
      renders: [],
    };

    projects.set(id, project);
    return reply.code(201).send(project);
  });

  // Upload free-text script and parse into scenes
  app.post("/:id/script", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const { script, voiceStyle } = req.body as {
      script: string;
      voiceStyle?: string;
    };

    const parsedScenes = parseScript(script);
    const plannedScenes = planAllScenes(parsedScenes, {
      canvasWidth: 1920,
      canvasHeight: 1080,
    });

    project.scenes = plannedScenes;
    project.voiceStyle = voiceStyle || "calm_operator";
    project.status = "scripted";

    return {
      projectId: id,
      sceneCount: plannedScenes.length,
      scenes: plannedScenes,
    };
  });

  // Upload a full walkthrough JSON definition
  app.post("/:id/walkthrough", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const walkthrough = req.body as Walkthrough;

    const errors = validateWalkthrough(walkthrough);
    if (errors.length > 0) {
      return reply.code(400).send({ errors });
    }

    const parsedScenes = walkthroughToScenes(walkthrough);
    const plannedScenes = planAllScenes(parsedScenes, {
      canvasWidth: walkthrough.output.width,
      canvasHeight: walkthrough.output.height,
    });

    project.walkthrough = walkthrough;
    project.scenes = plannedScenes;
    project.status = "planned";

    return {
      projectId: id,
      sceneCount: plannedScenes.length,
      totalDurationSec: plannedScenes.reduce(
        (sum: number, s: any) => sum + s.estimatedDurationSec,
        0
      ),
      scenes: plannedScenes,
    };
  });

  // Update a single scene
  app.put("/:id/scenes/:sceneId", async (req, reply) => {
    const { id, sceneId } = req.params as { id: string; sceneId: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const updatedScene = req.body;

    if (project.walkthrough?.scenes) {
      const idx = project.walkthrough.scenes.findIndex(
        (s: any) => s.sceneId === sceneId
      );
      if (idx !== -1) {
        project.walkthrough.scenes[idx] = updatedScene;

        // Re-plan
        const parsedScenes = walkthroughToScenes(project.walkthrough);
        project.scenes = planAllScenes(parsedScenes, {
          canvasWidth: project.walkthrough.output?.width || 1920,
          canvasHeight: project.walkthrough.output?.height || 1080,
        });
      }
    }

    return { scene: updatedScene };
  });

  // Get the built-in VitrOS walkthrough definition
  app.get("/templates/vitros", async () => {
    return vitrosWalkthrough;
  });

  // Validate a walkthrough definition
  app.post("/validate", async (req) => {
    const walkthrough = req.body as Walkthrough;
    const errors = validateWalkthrough(walkthrough);
    return { valid: errors.length === 0, errors };
  });

  // Get project
  app.get("/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });
    return project;
  });

  // List projects
  app.get("/", async () => {
    return Array.from(projects.values()).map((p) => ({
      id: p.id,
      name: p.name,
      status: p.status,
      createdAt: p.createdAt,
    }));
  });

  // Get rendered output
  app.get("/:id/output", async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = projects.get(id);
    if (!project) return reply.code(404).send({ error: "Project not found" });
    if (!project.renders?.length)
      return reply.code(404).send({ error: "No renders yet" });

    return { projectId: id, renders: project.renders };
  });
}
