import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import { getStorageProvider, type StorageProvider } from "./provider.js";

export interface AssetUploadResult {
  url: string;
  path: string;
  contentType: string;
  sizeBytes: number;
}

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".srt": "text/plain",
  ".vtt": "text/vtt",
  ".json": "application/json",
};

const BUCKET = process.env.STORAGE_BUCKET || "demoforge-assets";

/**
 * High-level asset storage for DemoForge.
 * Handles screenshots, renders, voiceovers, and captions.
 */
export class AssetStorage {
  private provider: StorageProvider;

  constructor(provider?: StorageProvider) {
    this.provider = provider || getStorageProvider();
  }

  /** Upload a screenshot from a local file path */
  async uploadScreenshot(
    projectId: string,
    sceneId: string,
    localPath: string,
    label?: string
  ): Promise<AssetUploadResult> {
    const ext = extname(localPath);
    const filename = label ? `${label}${ext}` : basename(localPath);
    const storagePath = `projects/${projectId}/captures/${sceneId}/${filename}`;
    return this.uploadFile(localPath, storagePath);
  }

  /** Upload a rendered video */
  async uploadRender(
    projectId: string,
    localPath: string,
    format: string = "full"
  ): Promise<AssetUploadResult> {
    const ext = extname(localPath);
    const storagePath = `projects/${projectId}/renders/${format}${ext}`;
    return this.uploadFile(localPath, storagePath);
  }

  /** Upload a voiceover audio file */
  async uploadVoiceover(
    projectId: string,
    sceneId: string,
    localPath: string
  ): Promise<AssetUploadResult> {
    const ext = extname(localPath);
    const storagePath = `projects/${projectId}/voice/${sceneId}${ext}`;
    return this.uploadFile(localPath, storagePath);
  }

  /** Upload a captions file (SRT/VTT) */
  async uploadCaptions(
    projectId: string,
    localPath: string
  ): Promise<AssetUploadResult> {
    const ext = extname(localPath);
    const storagePath = `projects/${projectId}/captions/captions${ext}`;
    return this.uploadFile(localPath, storagePath);
  }

  /** Upload a raw capture video */
  async uploadCaptureVideo(
    projectId: string,
    localPath: string
  ): Promise<AssetUploadResult> {
    const ext = extname(localPath);
    const storagePath = `projects/${projectId}/captures/recording${ext}`;
    return this.uploadFile(localPath, storagePath);
  }

  /** List all assets for a project */
  async listProjectAssets(projectId: string): Promise<string[]> {
    return this.provider.list(BUCKET, `projects/${projectId}`);
  }

  /** Get public URL for an asset */
  getUrl(path: string): string {
    return this.provider.getPublicUrl(BUCKET, path);
  }

  /** Delete an asset */
  async delete(path: string): Promise<void> {
    return this.provider.delete(BUCKET, path);
  }

  // ─── Internal ───────────────────────────────────────────────────

  private async uploadFile(
    localPath: string,
    storagePath: string
  ): Promise<AssetUploadResult> {
    const data = await readFile(localPath);
    const ext = extname(localPath);
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    const { url } = await this.provider.upload(
      BUCKET,
      storagePath,
      data,
      contentType
    );

    return {
      url,
      path: storagePath,
      contentType,
      sizeBytes: data.byteLength,
    };
  }
}
