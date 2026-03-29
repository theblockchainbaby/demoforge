import type { Walkthrough, WalkthroughScene } from "./schema.js";
import type { ParsedScene, CameraBehavior } from "./parse-text.js";

/**
 * Convert a full Walkthrough definition into ParsedScene[] format
 * so it can be fed into the planner.
 *
 * This bridges the structured JSON walkthrough format with the
 * planner's input interface.
 */
export function walkthroughToScenes(walkthrough: Walkthrough): ParsedScene[] {
  return walkthrough.scenes.map(sceneToParsed);
}

function sceneToParsed(scene: WalkthroughScene): ParsedScene {
  // Extract action descriptions as simple string list
  const actions = scene.actions.map(
    (a) => a.description || `${a.action}`
  );

  // Extract focus target descriptions
  const focusTargets = scene.focusTargets.map(
    (ft) => ft.description || ft.selector
  );

  return {
    sceneId: scene.sceneId,
    intent: scene.intent,
    actions,
    focusTargets,
    narration: scene.narration,
    cameraBehavior: scene.cameraBehavior as CameraBehavior,
    transition: scene.transition?.type,
    durationOverrideSec: scene.durationOverrideSec,
  };
}
