"use client";

import { useState, useRef, useCallback } from "react";

interface VideoDropzoneProps {
  onUpload: (video: UploadedVideo) => void;
  video?: UploadedVideo | null;
  maxSizeMb?: number;
}

export interface UploadedVideo {
  id: string;
  name: string;
  file: File;
  objectUrl: string;
  sizeBytes: number;
  durationSec?: number;
  width?: number;
  height?: number;
}

export function VideoDropzone({
  onUpload,
  video = null,
  maxSizeMb = 500,
}: VideoDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      const maxBytes = maxSizeMb * 1024 * 1024;

      // Validate type
      const validTypes = [
        "video/mp4",
        "video/webm",
        "video/quicktime",
        "video/x-msvideo",
        "video/x-matroska",
      ];
      if (!validTypes.includes(file.type) && !file.name.match(/\.(mp4|webm|mov|avi|mkv)$/i)) {
        setError("Unsupported format. Use MP4, WebM, MOV, AVI, or MKV.");
        return;
      }

      // Validate size
      if (file.size > maxBytes) {
        setError(`File exceeds ${maxSizeMb}MB limit`);
        return;
      }

      setProcessing(true);
      setError(null);

      const objectUrl = URL.createObjectURL(file);

      // Get video metadata (duration, dimensions)
      const meta = await getVideoMeta(objectUrl);

      const uploaded: UploadedVideo = {
        id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        file,
        objectUrl,
        sizeBytes: file.size,
        durationSec: meta.duration,
        width: meta.width,
        height: meta.height,
      };

      setProcessing(false);
      onUpload(uploaded);
    },
    [maxSizeMb, onUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleClick = () => inputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
      e.target.value = "";
    }
  };

  // If a video is already uploaded, show the preview
  if (video) {
    return (
      <div className="space-y-3">
        <div className="relative rounded-xl overflow-hidden border border-gray-700 bg-black">
          <video
            src={video.objectUrl}
            className="w-full max-h-64 object-contain"
            controls
            muted
          />
          <div className="absolute top-2 right-2">
            <button
              onClick={() => {
                URL.revokeObjectURL(video.objectUrl);
                onUpload(null as any);
              }}
              className="bg-black/70 hover:bg-red-900/70 text-white text-xs px-2 py-1 rounded transition-colors"
            >
              Remove
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="truncate">{video.name}</span>
          <div className="flex gap-3 shrink-0 ml-2">
            {video.width && video.height && (
              <span>{video.width}x{video.height}</span>
            )}
            {video.durationSec && (
              <span>{formatDuration(video.durationSec)}</span>
            )}
            <span>{formatBytes(video.sizeBytes)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
          transition-all duration-200
          ${
            isDragging
              ? "border-forge-500 bg-forge-500/10"
              : "border-gray-700 hover:border-gray-500 bg-gray-900/30"
          }
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.avi,.mkv"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="space-y-2">
          <div className="text-3xl text-gray-600">
            {processing ? "..." : isDragging ? "+" : ""}
          </div>
          <p className="text-sm text-gray-400">
            {processing
              ? "Processing video..."
              : isDragging
              ? "Drop video here"
              : "Drag & drop a screen recording, or click to browse"}
          </p>
          <p className="text-xs text-gray-600">
            MP4, WebM, MOV up to {maxSizeMb}MB
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="text-xs text-red-400 flex items-center justify-between bg-red-900/20 rounded px-3 py-1.5">
          {error}
          <button
            onClick={() => setError(null)}
            className="text-red-400/60 hover:text-red-400 ml-2"
          >
            x
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────

function getVideoMeta(
  url: string
): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
      });
      URL.revokeObjectURL(url); // don't revoke — we still need it
    };
    video.onerror = () => resolve({ duration: 0, width: 0, height: 0 });
    video.src = url;
  });
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
