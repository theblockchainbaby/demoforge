import { FastifyInstance } from "fastify";
import { vitrosWalkthrough } from "@demoforge/parser";

// In-memory template store for MVP
const templates = new Map<string, any>();

// Seed with built-in templates
templates.set("vitros", {
  id: "vitros",
  name: "VitrOS Product Demo",
  description: "6-scene SaaS product walkthrough: Dashboard, Vessel Management, Batch Operations, Clone Tracking, Reporting, Closing.",
  category: "saas_demo",
  builtIn: true,
  walkthrough: vitrosWalkthrough,
  createdAt: new Date().toISOString(),
});

templates.set("product-hero", {
  id: "product-hero",
  name: "Product Hero Shot",
  description: "3-scene product showcase: hero zoom, detail scan, and closing wide shot.",
  category: "product_showcase",
  builtIn: true,
  walkthrough: {
    id: "product-hero",
    name: "Product Hero Shot",
    projectType: "product_showcase",
    appUrl: "",
    brand: { preset: "dark", accentColor: "#f59e0b" },
    voice: { provider: "elevenlabs", style: "calm_operator" },
    output: { formats: [{ type: "full" }], fps: 30, width: 1920, height: 1080 },
    scenes: [
      {
        sceneId: "hero",
        intent: "Hero product shot",
        narration: "Introducing the product you've been waiting for.",
        actions: [],
        focusTargets: [],
        cameraBehavior: "hero_zoom",
        durationOverrideSec: 6,
      },
      {
        sceneId: "details",
        intent: "Show product details",
        narration: "Crafted with precision. Every detail matters.",
        actions: [],
        focusTargets: [],
        cameraBehavior: "detail_scan",
        durationOverrideSec: 8,
      },
      {
        sceneId: "closing",
        intent: "Closing wide shot",
        narration: "Available now. See it for yourself.",
        actions: [],
        focusTargets: [],
        cameraBehavior: "ken_burns",
        durationOverrideSec: 5,
      },
    ],
  },
  createdAt: new Date().toISOString(),
});

templates.set("feature-clip", {
  id: "feature-clip",
  name: "Feature Clip (60s)",
  description: "Quick 2-scene feature highlight for social media.",
  category: "saas_demo",
  builtIn: true,
  walkthrough: {
    id: "feature-clip",
    name: "Feature Clip",
    appUrl: "",
    brand: { preset: "dark" },
    voice: { provider: "elevenlabs", style: "founder_walkthrough" },
    output: { formats: [{ type: "short_clip", maxDurationSec: 60 }], fps: 30, width: 1920, height: 1080 },
    scenes: [
      {
        sceneId: "intro",
        intent: "Quick intro",
        narration: "Here's what makes this feature special.",
        actions: [],
        focusTargets: [],
        cameraBehavior: "progressive_push_in",
        durationOverrideSec: 5,
      },
      {
        sceneId: "demo",
        intent: "Show the feature",
        narration: "Watch how easy it is.",
        actions: [],
        focusTargets: [],
        cameraBehavior: "spotlight_focus",
        durationOverrideSec: 10,
      },
    ],
  },
  createdAt: new Date().toISOString(),
});

export async function templateRoutes(app: FastifyInstance) {
  // List all templates
  app.get("/", async () => {
    return Array.from(templates.values()).map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      category: t.category,
      builtIn: t.builtIn || false,
      sceneCount: t.walkthrough?.scenes?.length || 0,
      createdAt: t.createdAt,
    }));
  });

  // Get a template
  app.get("/:templateId", async (req, reply) => {
    const { templateId } = req.params as { templateId: string };
    const template = templates.get(templateId);
    if (!template) return reply.code(404).send({ error: "Template not found" });
    return template;
  });

  // Save current project as template
  app.post("/", async (req, reply) => {
    const body = req.body as {
      name: string;
      description?: string;
      category?: string;
      walkthrough: any;
    };

    const id = `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const template = {
      id,
      name: body.name,
      description: body.description || "",
      category: body.category || "saas_demo",
      builtIn: false,
      walkthrough: body.walkthrough,
      createdAt: new Date().toISOString(),
    };

    templates.set(id, template);
    return reply.code(201).send(template);
  });

  // Delete a custom template
  app.delete("/:templateId", async (req, reply) => {
    const { templateId } = req.params as { templateId: string };
    const template = templates.get(templateId);
    if (!template) return reply.code(404).send({ error: "Template not found" });
    if (template.builtIn) return reply.code(403).send({ error: "Cannot delete built-in templates" });
    templates.delete(templateId);
    return { deleted: true };
  });
}
