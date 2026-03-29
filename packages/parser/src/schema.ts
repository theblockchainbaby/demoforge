/**
 * DemoForge Walkthrough Schema
 *
 * This is the structured JSON format that drives the entire pipeline.
 * A walkthrough is the single source of truth: it defines what the capture
 * engine does, what the planner targets, and what the renderer produces.
 */

// ─── Top-level walkthrough definition ───────────────────────────────

export interface Walkthrough {
  /** Unique walkthrough identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Project type — determines default camera/scene behaviors */
  projectType?: ProjectType;
  /** Target product URL */
  appUrl: string;
  /** Login credentials for the target app */
  credentials?: Credentials;
  /** Brand / style configuration */
  brand: BrandConfig;
  /** Voice configuration for narration */
  voice: VoiceConfig;
  /** Output specifications */
  output: OutputConfig;
  /** Ordered list of scenes */
  scenes: WalkthroughScene[];
}

// ─── Auth ────────────────────────────────────────────────────────────

export interface Credentials {
  username: string;
  password: string;
  /** Optional: custom login flow steps (for non-standard login pages) */
  loginSteps?: CaptureAction[];
}

// ─── Brand ───────────────────────────────────────────────────────────

export interface BrandConfig {
  /** Preset name or "custom" */
  preset: "default" | "dark" | "light" | "custom";
  /** Primary accent color (hex) */
  accentColor?: string;
  /** Logo URL or path for watermark */
  logoUrl?: string;
  /** Watermark position */
  logoPosition?: "top_left" | "top_right" | "bottom_left" | "bottom_right";
  /** Watermark opacity 0-1 */
  logoOpacity?: number;
  /** Caption style */
  captionStyle?: "bottom_bar" | "floating" | "none";
  /** Spotlight dim opacity 0-1 */
  spotlightDimOpacity?: number;
  /** Background music */
  music?: MusicConfig;
}

export interface MusicConfig {
  /** Music preset or custom URL */
  preset?: "upbeat" | "calm" | "corporate" | "cinematic" | "none";
  /** Custom music file URL or path */
  url?: string;
  /** Volume 0-1 (default 0.15) */
  volume?: number;
  /** Fade in duration in seconds */
  fadeInSec?: number;
  /** Fade out duration in seconds */
  fadeOutSec?: number;
}

// ─── Voice ───────────────────────────────────────────────────────────

export interface VoiceConfig {
  /** TTS provider */
  provider: "elevenlabs" | "cartesia" | "none";
  /** Voice style preset */
  style: "calm_operator" | "founder_walkthrough" | "enterprise_narrator";
  /** Custom voice ID override */
  voiceId?: string;
  /** Speaking speed multiplier (1.0 = normal) */
  speed?: number;
}

// ─── Output ──────────────────────────────────────────────────────────

export interface OutputConfig {
  /** Output formats to generate */
  formats: OutputFormat[];
  /** Frames per second */
  fps: number;
  /** Canvas dimensions */
  width: number;
  height: number;
}

export interface OutputFormat {
  type: "full" | "short_clip" | "square" | "vertical";
  /** Max duration in seconds (for clips) */
  maxDurationSec?: number;
  /** Which scenes to include (by sceneId). Omit for all. */
  includeScenes?: string[];
}

// ─── Scene ───────────────────────────────────────────────────────────

export interface WalkthroughScene {
  /** Unique scene identifier */
  sceneId: string;
  /** What this scene demonstrates */
  intent: string;
  /** Voiceover narration text */
  narration: string;
  /** Browser actions to execute during this scene */
  actions: CaptureAction[];
  /** UI elements to focus on (CSS selectors or descriptions) */
  focusTargets: FocusTarget[];
  /** Camera behavior preset */
  cameraBehavior: CameraBehaviorType;
  /** Transition into this scene */
  transition?: TransitionConfig;
  /** Explicit duration override in seconds */
  durationOverrideSec?: number;
}

// ─── Capture Actions ─────────────────────────────────────────────────

export type CaptureAction =
  | NavigateAction
  | ClickAction
  | TypeAction
  | WaitAction
  | ScrollAction
  | HoverAction
  | SelectAction
  | ScreenshotAction;

interface BaseAction {
  /** Human-readable description of this step */
  description?: string;
  /** Delay before executing this action (ms) */
  delayMs?: number;
}

export interface NavigateAction extends BaseAction {
  action: "navigate";
  /** URL or path to navigate to */
  url: string;
  /** Wait for network idle after navigation */
  waitForIdle?: boolean;
}

export interface ClickAction extends BaseAction {
  action: "click";
  /** CSS selector, text content, or data-testid */
  target: string;
  /** Click variant */
  clickType?: "single" | "double" | "right";
  /** Wait after click (ms) */
  waitAfterMs?: number;
}

export interface TypeAction extends BaseAction {
  action: "type";
  /** Target input selector */
  target: string;
  /** Text to type */
  value: string;
  /** Type character by character (for visual effect) */
  typeByChar?: boolean;
  /** Delay between characters (ms) */
  charDelayMs?: number;
}

export interface WaitAction extends BaseAction {
  action: "wait";
  /** Wait duration in ms */
  durationMs: number;
  /** Or wait for a selector to appear */
  waitForSelector?: string;
}

export interface ScrollAction extends BaseAction {
  action: "scroll";
  /** Pixels to scroll (positive = down) */
  deltaY: number;
  /** Smooth scroll animation */
  smooth?: boolean;
  /** Or scroll to a specific element */
  scrollToSelector?: string;
}

export interface HoverAction extends BaseAction {
  action: "hover";
  /** CSS selector to hover over */
  target: string;
  /** How long to hold the hover (ms) */
  holdMs?: number;
}

export interface SelectAction extends BaseAction {
  action: "select";
  /** Dropdown/select selector */
  target: string;
  /** Option value to select */
  value: string;
}

export interface ScreenshotAction extends BaseAction {
  action: "screenshot";
  /** Label for this screenshot */
  label?: string;
  /** Capture a specific element only */
  selector?: string;
}

// ─── Focus Targets ───────────────────────────────────────────────────

export interface FocusTarget {
  /** CSS selector for the UI element */
  selector: string;
  /** Fallback: human-readable description for CV-based detection */
  description?: string;
  /** How to visually emphasize this target */
  emphasis: "zoom" | "spotlight" | "outline" | "callout";
  /** Optional callout label text */
  calloutText?: string;
  /** When in the scene to activate (0-1 normalized) */
  activateAt?: number;
}

// ─── Camera ──────────────────────────────────────────────────────────

export type CameraBehaviorType =
  // SaaS demo behaviors
  | "progressive_push_in"
  | "steady_hold"
  | "pan_across"
  | "spotlight_focus"
  | "follow_cursor"
  // Product showcase behaviors
  | "ken_burns"
  | "slow_reveal"
  | "detail_scan"
  | "hero_zoom"
  | "orbit";

/** Project type determines default behaviors and scene generation */
export type ProjectType = "saas_demo" | "product_showcase";

// ─── Transitions ─────────────────────────────────────────────────────

export interface TransitionConfig {
  type: "cut" | "fade" | "slide_left" | "slide_right" | "zoom_in";
  durationMs: number;
}

// ─── Defaults ────────────────────────────────────────────────────────

export const DEFAULT_BRAND: BrandConfig = {
  preset: "dark",
  accentColor: "#3b82f6",
  captionStyle: "bottom_bar",
  spotlightDimOpacity: 0.5,
};

export const DEFAULT_VOICE: VoiceConfig = {
  provider: "elevenlabs",
  style: "calm_operator",
  speed: 1.0,
};

export const DEFAULT_OUTPUT: OutputConfig = {
  formats: [{ type: "full" }],
  fps: 30,
  width: 1920,
  height: 1080,
};

export const DEFAULT_TRANSITION: TransitionConfig = {
  type: "fade",
  durationMs: 400,
};
