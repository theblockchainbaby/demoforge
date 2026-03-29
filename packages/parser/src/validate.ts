import type { Walkthrough, WalkthroughScene, CaptureAction } from "./schema.js";

export interface ValidationError {
  path: string;
  message: string;
}

/**
 * Validate a walkthrough definition for completeness and correctness.
 */
export function validateWalkthrough(w: Walkthrough): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!w.id) errors.push({ path: "id", message: "Walkthrough ID is required" });
  if (!w.name) errors.push({ path: "name", message: "Walkthrough name is required" });
  if (!w.appUrl) errors.push({ path: "appUrl", message: "App URL is required" });

  if (!w.scenes || w.scenes.length === 0) {
    errors.push({ path: "scenes", message: "At least one scene is required" });
  }

  // Check for duplicate scene IDs
  const sceneIds = new Set<string>();
  w.scenes.forEach((scene, i) => {
    if (sceneIds.has(scene.sceneId)) {
      errors.push({
        path: `scenes[${i}].sceneId`,
        message: `Duplicate scene ID: "${scene.sceneId}"`,
      });
    }
    sceneIds.add(scene.sceneId);

    errors.push(...validateScene(scene, i));
  });

  // Validate output format scene references
  if (w.output?.formats) {
    w.output.formats.forEach((fmt, i) => {
      if (fmt.includeScenes) {
        fmt.includeScenes.forEach((sid) => {
          if (!sceneIds.has(sid)) {
            errors.push({
              path: `output.formats[${i}].includeScenes`,
              message: `Referenced scene "${sid}" does not exist`,
            });
          }
        });
      }
    });
  }

  return errors;
}

function validateScene(scene: WalkthroughScene, idx: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const prefix = `scenes[${idx}]`;

  if (!scene.sceneId) {
    errors.push({ path: `${prefix}.sceneId`, message: "Scene ID is required" });
  }
  if (!scene.narration) {
    errors.push({ path: `${prefix}.narration`, message: "Narration text is required" });
  }
  if (!scene.actions || scene.actions.length === 0) {
    errors.push({ path: `${prefix}.actions`, message: "At least one action is required" });
  }

  // Validate each action has required fields
  scene.actions.forEach((action, ai) => {
    errors.push(...validateAction(action, `${prefix}.actions[${ai}]`));
  });

  return errors;
}

function validateAction(action: CaptureAction, path: string): ValidationError[] {
  const errors: ValidationError[] = [];

  switch (action.action) {
    case "click":
    case "hover":
      if (!action.target) {
        errors.push({ path, message: `${action.action} requires a target selector` });
      }
      break;
    case "type":
      if (!action.target) {
        errors.push({ path, message: "type requires a target selector" });
      }
      if (!action.value) {
        errors.push({ path, message: "type requires a value" });
      }
      break;
    case "navigate":
      if (!action.url) {
        errors.push({ path, message: "navigate requires a url" });
      }
      break;
    case "select":
      if (!action.target || !action.value) {
        errors.push({ path, message: "select requires target and value" });
      }
      break;
  }

  return errors;
}
