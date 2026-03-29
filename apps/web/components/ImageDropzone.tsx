"use client";

import { useState, useRef, useCallback } from "react";

interface ImageDropzoneProps {
  /** Called with uploaded files (as data URLs) */
  onUpload: (files: UploadedImage[]) => void;
  /** Existing images */
  images?: UploadedImage[];
  /** Allow multiple files */
  multiple?: boolean;
  /** Max file size in MB */
  maxSizeMb?: number;
}

export interface UploadedImage {
  id: string;
  name: string;
  dataUrl: string;
  file?: File;
  width?: number;
  height?: number;
  sizeBytes: number;
}

export function ImageDropzone({
  onUpload,
  images = [],
  multiple = true,
  maxSizeMb = 10,
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      const maxBytes = maxSizeMb * 1024 * 1024;
      const results: UploadedImage[] = [];

      for (const file of files) {
        // Validate type
        if (!file.type.startsWith("image/")) {
          setError(`${file.name} is not an image`);
          continue;
        }

        // Validate size
        if (file.size > maxBytes) {
          setError(`${file.name} exceeds ${maxSizeMb}MB limit`);
          continue;
        }

        // Read as data URL
        const dataUrl = await readFileAsDataUrl(file);

        // Get dimensions
        const dims = await getImageDimensions(dataUrl);

        results.push({
          id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          dataUrl,
          file,
          width: dims.width,
          height: dims.height,
          sizeBytes: file.size,
        });
      }

      if (results.length > 0) {
        setError(null);
        onUpload(results);
      }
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

      if (e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files);
      }
    },
    [processFiles]
  );

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset so same file can be selected again
      e.target.value = "";
    }
  };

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
          accept="image/*"
          multiple={multiple}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="space-y-2">
          <div className="text-3xl text-gray-600">
            {isDragging ? "+" : ""}
          </div>
          <p className="text-sm text-gray-400">
            {isDragging
              ? "Drop images here"
              : "Drag & drop screenshots here, or click to browse"}
          </p>
          <p className="text-xs text-gray-600">
            PNG, JPG, WebP up to {maxSizeMb}MB
            {multiple ? " each" : ""}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="text-xs text-red-400 flex items-center justify-between bg-red-900/20 rounded px-3 py-1.5">
          {error}
          <button onClick={() => setError(null)} className="text-red-400/60 hover:text-red-400 ml-2">
            x
          </button>
        </div>
      )}

      {/* Image previews */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((img) => (
            <ImageThumb key={img.id} image={img} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Thumbnail ───────────────────────────────────────────────────────

function ImageThumb({ image }: { image: UploadedImage }) {
  return (
    <div className="relative group rounded-lg overflow-hidden border border-gray-800 bg-gray-900">
      <img
        src={image.dataUrl}
        alt={image.name}
        className="w-full aspect-video object-cover"
      />
      <div className="absolute bottom-0 left-0 right-0 bg-black/70 px-2 py-1">
        <p className="text-[10px] text-gray-300 truncate">{image.name}</p>
        {image.width && image.height && (
          <p className="text-[9px] text-gray-500">
            {image.width}x{image.height}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Sortable image list (for scene ordering) ────────────────────────

interface SortableImageListProps {
  images: UploadedImage[];
  onReorder: (images: UploadedImage[]) => void;
  onRemove: (id: string) => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
}

export function SortableImageList({
  images,
  onReorder,
  onRemove,
  selectedId,
  onSelect,
}: SortableImageListProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const handleDragStart = (idx: number) => {
    setDragIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;

    const reordered = [...images];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(idx, 0, moved);
    onReorder(reordered);
    setDragIdx(idx);
  };

  const handleDragEnd = () => {
    setDragIdx(null);
  };

  return (
    <div className="space-y-1.5">
      {images.map((img, i) => (
        <div
          key={img.id}
          draggable
          onDragStart={() => handleDragStart(i)}
          onDragOver={(e) => handleDragOver(e, i)}
          onDragEnd={handleDragEnd}
          onClick={() => onSelect?.(img.id)}
          className={`
            flex items-center gap-3 p-2 rounded-lg cursor-grab active:cursor-grabbing
            transition-all border
            ${
              selectedId === img.id
                ? "border-forge-500 bg-forge-500/10"
                : "border-gray-800 bg-gray-900/50 hover:border-gray-700"
            }
            ${dragIdx === i ? "opacity-50" : ""}
          `}
        >
          {/* Drag handle */}
          <span className="text-gray-600 text-xs select-none">::</span>

          {/* Thumbnail */}
          <img
            src={img.dataUrl}
            alt={img.name}
            className="w-16 h-9 object-cover rounded"
          />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-300 truncate">{img.name}</p>
            <p className="text-[10px] text-gray-500">
              {img.width && img.height
                ? `${img.width}x${img.height}`
                : formatBytes(img.sizeBytes)}
            </p>
          </div>

          {/* Scene number */}
          <span className="text-xs text-gray-500 font-mono">{i + 1}</span>

          {/* Remove */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(img.id);
            }}
            className="text-red-400/40 hover:text-red-400 text-xs px-1"
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
