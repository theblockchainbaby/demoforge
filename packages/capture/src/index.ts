import { chromium, type Browser, type Page, type BrowserContext } from "playwright";
import type {
  CaptureAction,
  FocusTarget,
  WalkthroughScene,
  Walkthrough,
} from "@demoforge/parser";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

// ─── Config & Result types ───────────────────────────────────────────

export interface CaptureConfig {
  appUrl: string;
  credentials?: {
    username: string;
    password: string;
    loginSteps?: CaptureAction[];
  };
  viewport?: { width: number; height: number };
  outputDir: string;
  headless?: boolean;
}

export interface SceneCaptureResult {
  sceneId: string;
  screenshots: string[];
  domBoxes: DomBox[];
  startTime: number;
  endTime: number;
}

export interface CaptureResult {
  scenes: SceneCaptureResult[];
  videoPath?: string;
  actionLog: ActionLogEntry[];
  totalDurationMs: number;
}

export interface DomBox {
  selector: string;
  description?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ActionLogEntry {
  sceneId: string;
  action: string;
  description: string;
  timestamp: number;
  screenshotPath?: string;
  domBoxes?: DomBox[];
}

// ─── Capture Engine ──────────────────────────────────────────────────

export class DemoCaptureEngine {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private config: CaptureConfig;
  private actionLog: ActionLogEntry[] = [];
  private currentSceneId = "";

  constructor(config: CaptureConfig) {
    this.config = config;
  }

  async init(): Promise<void> {
    const viewport = this.config.viewport || { width: 1920, height: 1080 };

    await mkdir(this.config.outputDir, { recursive: true });

    this.browser = await chromium.launch({
      headless: this.config.headless !== false,
      args: [`--window-size=${viewport.width},${viewport.height}`],
    });

    this.context = await this.browser.newContext({
      viewport,
      recordVideo: {
        dir: this.config.outputDir,
        size: viewport,
      },
    });

    this.page = await this.context.newPage();
  }

  /** Run the generic login flow or custom login steps */
  async login(): Promise<void> {
    if (!this.page || !this.config.credentials) return;

    const { username, password, loginSteps } = this.config.credentials;

    // If custom login steps are provided, use those
    if (loginSteps?.length) {
      await this.page.goto(this.config.appUrl);
      await this.executeActions("login", loginSteps);
      return;
    }

    // Generic login flow
    await this.page.goto(this.config.appUrl);
    this.log("login", "navigate", "Navigate to app");

    const emailInput = this.page.locator(
      'input[type="email"], input[name="email"], input[name="username"]'
    );
    const passInput = this.page.locator('input[type="password"]');

    if ((await emailInput.count()) > 0) {
      await emailInput.first().fill(username);
      await passInput.first().fill(password);
      await this.page.locator('button[type="submit"]').first().click();
      await this.page.waitForLoadState("networkidle");
      this.log("login", "submit", "Login submitted");
    }
  }

  /** Execute a full walkthrough: all scenes in order */
  async executeWalkthrough(walkthrough: Walkthrough): Promise<CaptureResult> {
    const sceneResults: SceneCaptureResult[] = [];
    const totalStart = Date.now();

    for (const scene of walkthrough.scenes) {
      const result = await this.executeScene(scene);
      sceneResults.push(result);
    }

    const videoPath = await this.page?.video()?.path();
    await this.page?.close();
    await this.browser?.close();

    return {
      scenes: sceneResults,
      videoPath: videoPath || undefined,
      actionLog: this.actionLog,
      totalDurationMs: Date.now() - totalStart,
    };
  }

  /** Execute a single scene */
  async executeScene(scene: WalkthroughScene): Promise<SceneCaptureResult> {
    this.currentSceneId = scene.sceneId;
    const startTime = Date.now();
    const screenshots: string[] = [];

    // Execute all actions for this scene
    for (const action of scene.actions) {
      const result = await this.executeAction(scene.sceneId, action);
      if (result?.screenshotPath) {
        screenshots.push(result.screenshotPath);
      }
    }

    // Extract DOM boxes for focus targets
    const domBoxes = await this.extractDomBoxes(scene.focusTargets);

    return {
      sceneId: scene.sceneId,
      screenshots,
      domBoxes,
      startTime,
      endTime: Date.now(),
    };
  }

  /** Execute a single capture action */
  private async executeAction(
    sceneId: string,
    action: CaptureAction
  ): Promise<{ screenshotPath?: string } | void> {
    if (!this.page) throw new Error("Engine not initialized");

    // Pre-action delay
    if (action.delayMs) {
      await this.page.waitForTimeout(action.delayMs);
    }

    const desc = action.description || action.action;

    switch (action.action) {
      case "navigate": {
        const url = action.url.startsWith("http")
          ? action.url
          : `${this.config.appUrl}${action.url}`;
        await this.page.goto(url);
        if (action.waitForIdle !== false) {
          await this.page.waitForLoadState("networkidle");
        }
        this.log(sceneId, "navigate", desc);
        break;
      }

      case "click": {
        const el = await this.resolveTarget(action.target);
        if (el) {
          switch (action.clickType) {
            case "double":
              await el.dblclick();
              break;
            case "right":
              await el.click({ button: "right" });
              break;
            default:
              await el.click();
          }
          await this.page.waitForTimeout(action.waitAfterMs || 300);
        }
        this.log(sceneId, "click", desc);
        break;
      }

      case "type": {
        const input = await this.resolveTarget(action.target);
        if (input) {
          if (action.typeByChar) {
            for (const char of action.value) {
              await input.pressSequentially(char, {
                delay: action.charDelayMs || 50,
              });
            }
          } else {
            await input.fill(action.value);
          }
        }
        this.log(sceneId, "type", desc);
        break;
      }

      case "hover": {
        const target = await this.resolveTarget(action.target);
        if (target) {
          await target.hover();
          if (action.holdMs) {
            await this.page.waitForTimeout(action.holdMs);
          }
        }
        this.log(sceneId, "hover", desc);
        break;
      }

      case "select": {
        const select = await this.resolveTarget(action.target);
        if (select) {
          await select.selectOption(action.value);
        }
        this.log(sceneId, "select", desc);
        break;
      }

      case "scroll": {
        if (action.scrollToSelector) {
          const el = await this.resolveTarget(action.scrollToSelector);
          if (el) {
            await el.scrollIntoViewIfNeeded();
          }
        } else {
          await this.page.evaluate(
            ({ dy, smooth }) => {
              window.scrollBy({
                top: dy,
                behavior: smooth ? "smooth" : "auto",
              });
            },
            { dy: action.deltaY, smooth: action.smooth || false }
          );
        }
        await this.page.waitForTimeout(400);
        this.log(sceneId, "scroll", desc);
        break;
      }

      case "wait": {
        if (action.waitForSelector) {
          await this.page.locator(action.waitForSelector).waitFor({
            state: "visible",
            timeout: action.durationMs || 5000,
          });
        } else {
          await this.page.waitForTimeout(action.durationMs);
        }
        this.log(sceneId, "wait", desc);
        break;
      }

      case "screenshot": {
        const sceneDir = join(this.config.outputDir, sceneId);
        await mkdir(sceneDir, { recursive: true });

        const filename = `${action.label || `shot_${Date.now()}`}.png`;
        const path = join(sceneDir, filename);

        if (action.selector) {
          const el = await this.resolveTarget(action.selector);
          if (el) {
            await el.screenshot({ path });
          }
        } else {
          await this.page.screenshot({ path, fullPage: false });
        }

        this.log(sceneId, "screenshot", desc, path);
        return { screenshotPath: path };
      }
    }
  }

  /**
   * Resolve a target string to a Playwright locator.
   * Supports comma-separated fallback selectors (tries each in order).
   */
  private async resolveTarget(target: string) {
    if (!this.page) return null;

    // Split comma-separated selectors and try each
    const selectors = target.split(",").map((s) => s.trim());

    for (const sel of selectors) {
      try {
        // Handle text-based selectors
        if (sel.startsWith("text=") || sel.includes(":has-text(")) {
          const loc = this.page.locator(sel);
          if ((await loc.count()) > 0) return loc.first();
          continue;
        }

        const loc = this.page.locator(sel);
        if ((await loc.count()) > 0) return loc.first();
      } catch {
        // Selector syntax error, try next
        continue;
      }
    }

    console.warn(`[capture] No element found for: ${target}`);
    return null;
  }

  /** Extract bounding boxes for focus targets */
  async extractDomBoxes(targets: FocusTarget[]): Promise<DomBox[]> {
    if (!this.page) return [];

    const boxes: DomBox[] = [];
    for (const target of targets) {
      const el = await this.resolveTarget(target.selector);
      if (el) {
        const box = await el.boundingBox();
        if (box) {
          boxes.push({
            selector: target.selector,
            description: target.description,
            x: box.x,
            y: box.y,
            width: box.width,
            height: box.height,
          });
        }
      }
    }
    return boxes;
  }

  private log(
    sceneId: string,
    action: string,
    description: string,
    screenshotPath?: string
  ) {
    this.actionLog.push({
      sceneId,
      action,
      description,
      timestamp: Date.now(),
      screenshotPath,
    });
  }
}
