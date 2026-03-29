// Shared frontend types mirroring the parser schema

export interface WalkthroughScene {
  sceneId: string;
  intent: string;
  narration: string;
  actions: CaptureAction[];
  focusTargets: FocusTarget[];
  cameraBehavior: string;
  transition?: { type: string; durationMs: number };
  durationOverrideSec?: number;
}

export interface CaptureAction {
  action: string;
  target?: string;
  url?: string;
  value?: string;
  durationMs?: number;
  waitAfterMs?: number;
  waitForIdle?: boolean;
  label?: string;
  selector?: string;
  description?: string;
  delayMs?: number;
  holdMs?: number;
  smooth?: boolean;
  deltaY?: number;
  scrollToSelector?: string;
  clickType?: string;
  typeByChar?: boolean;
  charDelayMs?: number;
  waitForSelector?: string;
}

export interface FocusTarget {
  selector: string;
  description?: string;
  emphasis: "zoom" | "spotlight" | "outline" | "callout";
  calloutText?: string;
  activateAt?: number;
}

export interface PlannedScene {
  sceneId: string;
  intent: string;
  narration: string;
  estimatedDurationSec: number;
  camera: CameraKeyframe[];
  overlays: Overlay[];
  transition?: { type: string; durationMs: number };
}

export interface CameraKeyframe {
  x: number;
  y: number;
  scale: number;
  durationMs: number;
}

export interface Overlay {
  type: string;
  target: string;
  startSec: number;
  durationSec: number;
  calloutText?: string;
}

export const CAMERA_BEHAVIORS = [
  "progressive_push_in",
  "steady_hold",
  "pan_across",
  "spotlight_focus",
  "follow_cursor",
] as const;

export const ACTION_TYPES = [
  "navigate",
  "click",
  "type",
  "wait",
  "scroll",
  "hover",
  "select",
  "screenshot",
] as const;

export const EMPHASIS_TYPES = [
  "zoom",
  "spotlight",
  "outline",
  "callout",
] as const;

export const TRANSITION_TYPES = [
  "cut",
  "fade",
  "slide_left",
  "slide_right",
  "zoom_in",
] as const;

export const VOICE_STYLES = [
  "calm_operator",
  "founder_walkthrough",
  "enterprise_narrator",
] as const;
