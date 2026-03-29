"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

interface RenderOutputProps {
  projectId: string;
  result: {
    outputPath: string;
    srtPath?: string;
    sceneCount?: number;
    manifestPath?: string;
  };
}

export function RenderOutput({ projectId, result }: RenderOutputProps) {
  const [downloading, setDownloading] = useState(false);

  // Build the streaming URL from the API
  const videoUrl = `${API_URL}/projects/${projectId}/output/demo.mp4`;
  const srtUrl = result.srtPath
    ? `${API_URL}/projects/${projectId}/output/captions.srt`
    : null;

  async function handleDownload(url: string, filename: string) {
    setDownloading(true);
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(blobUrl);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-300">Render Output</h3>
        {result.sceneCount && (
          <span className="text-xs text-gray-500">
            {result.sceneCount} scene{result.sceneCount !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Video player */}
      <div className="rounded-xl overflow-hidden border border-gray-800 bg-black">
        <video
          src={videoUrl}
          controls
          className="w-full aspect-video"
          poster=""
        />
      </div>

      {/* Download buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => handleDownload(videoUrl, `${projectId}_demo.mp4`)}
          disabled={downloading}
          className="btn-primary flex-1"
        >
          {downloading ? "Downloading..." : "Download MP4"}
        </button>

        {srtUrl && (
          <button
            onClick={() =>
              handleDownload(srtUrl, `${projectId}_captions.srt`)
            }
            disabled={downloading}
            className="btn-secondary"
          >
            SRT
          </button>
        )}

        {srtUrl && (
          <button
            onClick={() =>
              handleDownload(
                srtUrl.replace("captions.srt", "captions.vtt"),
                `${projectId}_captions.vtt`
              )
            }
            disabled={downloading}
            className="btn-secondary"
          >
            VTT
          </button>
        )}
      </div>

      {/* File info */}
      <div className="text-xs text-gray-600 space-y-0.5">
        <p>Output: {result.outputPath.split("/").pop()}</p>
        {result.srtPath && (
          <p>Captions: {result.srtPath.split("/").pop()}</p>
        )}
      </div>
    </div>
  );
}
