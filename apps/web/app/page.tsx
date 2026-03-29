"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Project } from "@/lib/api";
import { ImageDropzone, type UploadedImage } from "@/components/ImageDropzone";
import { VideoDropzone, type UploadedVideo } from "@/components/VideoDropzone";

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [script, setScript] = useState("");
  const [projectType, setProjectType] = useState<"saas_demo" | "product_showcase">("saas_demo");
  const [mode, setMode] = useState<"url" | "images" | "video">("images");
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [uploadedVideo, setUploadedVideo] = useState<UploadedVideo | null>(null);

  useEffect(() => {
    api
      .listProjects()
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate() {
    if (!name) return;
    if (mode === "url" && !appUrl) return;
    if (mode === "images" && uploadedImages.length === 0) return;
    if (mode === "video" && !uploadedVideo) return;

    setCreating(true);
    try {
      const appUrlValue =
        mode === "url"
          ? appUrl
          : mode === "video"
          ? "uploaded-video"
          : "uploaded-screenshots";

      const project = await api.createProject({ name, appUrl: appUrlValue, projectType });

      // If images were uploaded, attach them to the project
      if (mode === "images" && uploadedImages.length > 0) {
        await api.uploadImages(project.id, uploadedImages);
      }

      // If video was uploaded, upload it to the project
      if (mode === "video" && uploadedVideo) {
        await api.uploadVideo(project.id, uploadedVideo.file);
      }

      // If a script/description was provided, parse it into scenes
      if (script.trim()) {
        await api.uploadScript(project.id, script);
      }

      setProjects((prev) => [project, ...prev]);
      setName("");
      setAppUrl("");
      setScript("");
      setProjectType("saas_demo");
      setUploadedImages([]);
      setUploadedVideo(null);

      // Navigate to project editor
      router.push(`/projects/${project.id}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-2">DemoForge</h1>
        <p className="text-gray-400">
          Turn your product into a high-conversion demo video automatically.
        </p>
      </div>

      {/* New Project */}
      <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6 mb-8">
        <h2 className="text-sm font-medium mb-4 text-gray-300">
          New Project
        </h2>

        {/* Project name */}
        <div className="mb-4">
          <input
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
          />
        </div>

        {/* Project type */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setProjectType("saas_demo")}
            className={`flex-1 py-3 px-4 rounded-lg border text-sm font-medium transition-all ${
              projectType === "saas_demo"
                ? "border-forge-500 bg-forge-500/10 text-white"
                : "border-gray-800 bg-gray-900/30 text-gray-400 hover:border-gray-700"
            }`}
          >
            <div>SaaS Demo</div>
            <div className="text-[10px] mt-0.5 font-normal opacity-60">
              Software walkthroughs, dashboards, features
            </div>
          </button>
          <button
            onClick={() => setProjectType("product_showcase")}
            className={`flex-1 py-3 px-4 rounded-lg border text-sm font-medium transition-all ${
              projectType === "product_showcase"
                ? "border-forge-500 bg-forge-500/10 text-white"
                : "border-gray-800 bg-gray-900/30 text-gray-400 hover:border-gray-700"
            }`}
          >
            <div>Product Showcase</div>
            <div className="text-[10px] mt-0.5 font-normal opacity-60">
              Physical products, e-commerce, hero shots
            </div>
          </button>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-1 mb-4 bg-gray-800 rounded-lg p-1 w-fit">
          <button
            onClick={() => setMode("images")}
            className={`py-1.5 px-4 rounded text-xs font-medium transition-colors ${
              mode === "images"
                ? "bg-gray-700 text-white"
                : "text-gray-400 hover:text-gray-300"
            }`}
          >
            Screenshots
          </button>
          <button
            onClick={() => setMode("video")}
            className={`py-1.5 px-4 rounded text-xs font-medium transition-colors ${
              mode === "video"
                ? "bg-gray-700 text-white"
                : "text-gray-400 hover:text-gray-300"
            }`}
          >
            Screen Recording
          </button>
          <button
            onClick={() => setMode("url")}
            className={`py-1.5 px-4 rounded text-xs font-medium transition-colors ${
              mode === "url"
                ? "bg-gray-700 text-white"
                : "text-gray-400 hover:text-gray-300"
            }`}
          >
            App URL
          </button>
        </div>

        {/* URL mode */}
        {mode === "url" && (
          <div className="mb-4">
            <input
              className="input-field"
              value={appUrl}
              onChange={(e) => setAppUrl(e.target.value)}
              placeholder="App URL (https://...)"
            />
            <p className="text-xs text-gray-600 mt-1">
              DemoForge will capture your app automatically via browser automation.
            </p>
          </div>
        )}

        {/* Image upload mode */}
        {mode === "images" && (
          <div className="mb-4">
            <ImageDropzone
              onUpload={(newImages) =>
                setUploadedImages((prev) => [...prev, ...newImages])
              }
              images={uploadedImages}
              multiple
            />
            {uploadedImages.length > 0 && (
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-gray-500">
                  {uploadedImages.length} screenshot{uploadedImages.length !== 1 ? "s" : ""} —
                  each becomes a scene
                </p>
                <button
                  onClick={() => setUploadedImages([])}
                  className="text-xs text-gray-500 hover:text-gray-300"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>
        )}

        {/* Video upload mode */}
        {mode === "video" && (
          <div className="mb-4">
            <VideoDropzone
              onUpload={setUploadedVideo}
              video={uploadedVideo}
            />
            <p className="text-xs text-gray-600 mt-1">
              Upload a screen recording of your product. DemoForge will add zoom, captions, and polish automatically.
            </p>
          </div>
        )}

        {/* Script / Description */}
        <div className="mb-4">
          <label className="block text-xs text-gray-400 mb-1.5">
            Script / Description
            <span className="text-gray-600 ml-1">(optional)</span>
          </label>
          <textarea
            className="input-field h-32 resize-none font-mono text-xs"
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder={`Describe what each scene should show, or write a full narration script:

Scene: Dashboard Overview
Intent: Show the main dashboard and key metrics
Narration: This is your dashboard — everything you need at a glance.

Scene: Core Feature
Intent: Demonstrate the key workflow
Narration: Watch how easy it is to get started.`}
          />
          <p className="text-xs text-gray-600 mt-1">
            Add narration, scene descriptions, or a walkthrough script. This will be used for voiceover and captions.
          </p>
        </div>

        {/* Create button */}
        <button
          onClick={handleCreate}
          disabled={
            creating ||
            !name ||
            (mode === "url" && !appUrl) ||
            (mode === "images" && uploadedImages.length === 0) ||
            (mode === "video" && !uploadedVideo)
          }
          className="btn-primary"
        >
          {creating ? "Creating..." : "Create Project"}
        </button>
      </div>

      {/* Project list */}
      <div>
        <h2 className="text-sm font-medium mb-4 text-gray-300">Projects</h2>
        {loading ? (
          <div className="text-gray-500 text-sm">Loading...</div>
        ) : projects.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-lg mb-2">No projects yet</p>
            <p className="text-sm">
              Upload screenshots or enter an app URL above to get started.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="bg-gray-900/50 border border-gray-800 rounded-lg p-4 hover:border-gray-700 transition-colors block"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{project.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {project.id.slice(0, 8)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={project.status} />
                    <span className="text-xs text-gray-500">
                      {new Date(project.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    created: "bg-gray-800 text-gray-400",
    scripted: "bg-yellow-900/50 text-yellow-400",
    planned: "bg-blue-900/50 text-blue-400",
    capturing: "bg-purple-900/50 text-purple-400",
    rendering: "bg-indigo-900/50 text-indigo-400",
    completed: "bg-green-900/50 text-green-400",
    failed: "bg-red-900/50 text-red-400",
  };

  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full ${styles[status] || styles.created}`}
    >
      {status}
    </span>
  );
}
