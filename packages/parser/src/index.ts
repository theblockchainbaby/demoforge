export type {
  Walkthrough,
  WalkthroughScene,
  CaptureAction,
  FocusTarget,
  BrandConfig,
  MusicConfig,
  VoiceConfig,
  OutputConfig,
  CameraBehaviorType,
  ProjectType,
  TransitionConfig,
  Credentials,
} from "./schema.js";

export {
  DEFAULT_BRAND,
  DEFAULT_VOICE,
  DEFAULT_OUTPUT,
  DEFAULT_TRANSITION,
} from "./schema.js";

export { vitrosWalkthrough } from "./walkthroughs/vitros.js";
export { parseScript, type ParsedScene, type CameraBehavior } from "./parse-text.js";
export { walkthroughToScenes } from "./convert.js";
export { validateWalkthrough, type ValidationError } from "./validate.js";
