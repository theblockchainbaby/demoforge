"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, type Project, type Job } from "@/lib/api";
import { SceneCard } from "@/components/SceneCard";
import { SceneEditor } from "@/components/SceneEditor";
import { ScenePreview } from "@/components/ScenePreview";
import { SceneTimeline } from "@/components/SceneTimeline";
import { JobStatus, JobList } from "@/components/JobStatus";
import { ImageDropzone, SortableImageList, type UploadedImage } from "@/components/ImageDropzone";
import { RenderOutput } from "@/components/RenderOutput";
import { PlannedSceneEditor } from "@/components/PlannedSceneEditor";
import { RenderFormatPicker } from "@/components/RenderFormatPicker";
import type { WalkthroughScene, PlannedScene } from "@/lib/types";

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Editor state
  const [selectedScene, setSelectedScene] = useState(0);
  const [editScenes, setEditScenes] = useState<WalkthroughScene[]>([]);
  const [plannedScenes, setPlannedScenes] = useState<PlannedScene[]>([]);
  const [activeTab, setActiveTab] = useState<"editor" | "preview" | "jobs" | "output">(
    "editor"
  );
  const [renderResult, setRenderResult] = useState<any>(null);

  // Script input mode
  const [inputMode, setInputMode] = useState<"images" | "text" | "template">("images");
  const [scriptText, setScriptText] = useState("");
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);

  // Job tracking
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(["full"]);

  // Load project
  useEffect(() => {
    api
      .getProject(projectId)
      .then((p) => {
        setProject(p);
        if (p.scenes?.length) {
          setPlannedScenes(p.scenes);
        }
        if (p.walkthrough?.scenes) {
          setEditScenes(p.walkthrough.scenes);
        }
        if ((p as any).latestRender) {
          setRenderResult((p as any).latestRender);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [projectId]);

  // Upload images and auto-generate scenes
  const handleUploadImages = useCallback(async () => {
    if (uploadedImages.length === 0) return;
    try {
      const result = await api.uploadImages(projectId, uploadedImages);
      setPlannedScenes(result.scenes);
      setProject((p) => (p ? { ...p, status: "planned" } : p));
    } catch (err: any) {
      setError(err.message);
    }
  }, [projectId, uploadedImages]);

  // Parse text script
  const handleParseScript = useCallback(async () => {
    if (!scriptText.trim()) return;
    try {
      const result = await api.uploadScript(projectId, scriptText);
      setPlannedScenes(result.scenes);
      setProject((p) => (p ? { ...p, status: "scripted" } : p));
    } catch (err: any) {
      setError(err.message);
    }
  }, [projectId, scriptText]);

  // Load VitrOS template
  const handleLoadTemplate = useCallback(async () => {
    try {
      const template = await api.getVitrosTemplate();
      setEditScenes(template.scenes);

      // Upload to project
      const result = await api.uploadWalkthrough(projectId, template);
      setPlannedScenes(result.scenes);
      setProject((p) => (p ? { ...p, status: "planned", walkthrough: template } : p));
    } catch (err: any) {
      setError(err.message);
    }
  }, [projectId]);

  // Update a scene in the editor
  const handleSceneChange = useCallback(
    (index: number, scene: WalkthroughScene) => {
      setEditScenes((prev) => {
        const updated = [...prev];
        updated[index] = scene;
        return updated;
      });
    },
    []
  );

  // Add new scene
  const handleAddScene = useCallback(() => {
    const newScene: WalkthroughScene = {
      sceneId: `scene_${editScenes.length + 1}`,
      intent: "",
      narration: "",
      actions: [],
      focusTargets: [],
      cameraBehavior: "steady_hold",
      transition: { type: "fade", durationMs: 400 },
    };
    setEditScenes((prev) => [...prev, newScene]);
    setSelectedScene(editScenes.length);
  }, [editScenes.length]);

  // Remove scene
  const handleRemoveScene = useCallback(
    (index: number) => {
      setEditScenes((prev) => prev.filter((_, i) => i !== index));
      if (selectedScene >= editScenes.length - 1) {
        setSelectedScene(Math.max(0, editScenes.length - 2));
      }
    },
    [editScenes.length, selectedScene]
  );

  // Re-plan scenes after editing
  const handleReplan = useCallback(async () => {
    if (editScenes.length === 0) return;
    try {
      const walkthrough = {
        ...project?.walkthrough,
        id: projectId,
        name: project?.name || "Project",
        appUrl: project?.appUrl || "",
        scenes: editScenes,
        brand: project?.walkthrough?.brand || { preset: "dark" },
        voice: project?.walkthrough?.voice || {
          provider: "elevenlabs",
          style: "calm_operator",
        },
        output: project?.walkthrough?.output || {
          formats: [{ type: "full" }],
          fps: 30,
          width: 1920,
          height: 1080,
        },
      };
      const result = await api.uploadWalkthrough(projectId, walkthrough);
      setPlannedScenes(result.scenes);
      setProject((p) => (p ? { ...p, status: "planned" } : p));
    } catch (err: any) {
      setError(err.message);
    }
  }, [editScenes, project, projectId]);

  // Start pipeline
  const handleStartPipeline = useCallback(
    async (options?: { skipCapture?: boolean; skipVoice?: boolean; formats?: string[] }) => {
      try {
        const job = await api.startPipeline(projectId, options);
        setActiveJob(job);
        setActiveTab("jobs");
      } catch (err: any) {
        setError(err.message);
      }
    },
    [projectId]
  );

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="text-gray-500">Loading project...</div>
      </main>
    );
  }

  if (error && !project) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="text-red-400">{error}</div>
      </main>
    );
  }

  const hasScenes = plannedScenes.length > 0 || editScenes.length > 0;

  return (
    <main className="max-w-7xl mx-auto px-6 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <button
            onClick={() => router.push("/")}
            className="text-xs text-gray-500 hover:text-gray-300 mb-1 block"
          >
            &larr; Back
          </button>
          <h1 className="text-2xl font-bold">{project?.name}</h1>
          <p className="text-xs text-gray-500 mt-0.5 font-mono">
            {projectId.slice(0, 8)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasScenes && (
            <>
              <button onClick={handleReplan} className="btn-secondary">
                Re-plan
              </button>
              <button
                onClick={() => handleStartPipeline({ skipCapture: true })}
                className="btn-secondary"
              >
                Render Only
              </button>
              <button
                onClick={() => handleStartPipeline()}
                className="btn-primary"
              >
                Run Pipeline
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-3 mb-4 text-sm text-red-400 flex justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-red-400/60 hover:text-red-400">
            x
          </button>
        </div>
      )}

      {/* No scenes yet — input mode */}
      {!hasScenes && (
        <div className="space-y-6">
          <div className="flex gap-1 bg-gray-900/50 rounded-lg p-1 w-fit">
            {(["images", "text", "template"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setInputMode(m)}
                className={`py-1.5 px-4 rounded text-xs font-medium transition-colors ${
                  inputMode === m
                    ? "bg-gray-800 text-white"
                    : "text-gray-400 hover:text-gray-300"
                }`}
              >
                {m === "images"
                  ? "Upload Screenshots"
                  : m === "text"
                  ? "Text Script"
                  : "Load Template"}
              </button>
            ))}
          </div>

          {inputMode === "images" && (
            <div className="space-y-4">
              <ImageDropzone
                onUpload={(newImages) =>
                  setUploadedImages((prev) => [...prev, ...newImages])
                }
                images={uploadedImages}
                multiple
              />

              {uploadedImages.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-400">
                      {uploadedImages.length} screenshot{uploadedImages.length !== 1 ? "s" : ""} — drag to reorder
                    </p>
                    <button
                      onClick={() => setUploadedImages([])}
                      className="text-xs text-gray-500 hover:text-gray-300"
                    >
                      Clear all
                    </button>
                  </div>
                  <SortableImageList
                    images={uploadedImages}
                    onReorder={setUploadedImages}
                    onRemove={(id) =>
                      setUploadedImages((prev) =>
                        prev.filter((img) => img.id !== id)
                      )
                    }
                  />
                  <button
                    onClick={handleUploadImages}
                    className="btn-primary"
                  >
                    Create {uploadedImages.length} Scene{uploadedImages.length !== 1 ? "s" : ""}
                  </button>
                </div>
              )}
            </div>
          )}

          {inputMode === "text" && (
            <div className="space-y-3">
              <textarea
                className="input-field h-64 font-mono text-xs"
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                placeholder={`Scene: Dashboard Overview\nIntent: Show the main dashboard\nActions: navigate to dashboard, highlight key metrics\nFocus: metrics cards, navigation sidebar\nNarration: This is your dashboard with all key metrics at a glance.\n\nScene: Batch Operations\nIntent: Demonstrate bulk actions\nActions: select items, open action menu, confirm\nFocus: checkboxes, action dropdown, confirm button\nNarration: Batch operations save hours of manual work.`}
              />
              <button
                onClick={handleParseScript}
                disabled={!scriptText.trim()}
                className="btn-primary"
              >
                Parse & Plan Scenes
              </button>
            </div>
          )}

          {inputMode === "template" && (
            <div className="space-y-4">
              <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6">
                <h3 className="font-medium mb-2">VitrOS Demo Template</h3>
                <p className="text-sm text-gray-400 mb-4">
                  6-scene product walkthrough: Dashboard, Vessel Management,
                  Batch Operations, Clone Tracking, Reporting, Closing.
                </p>
                <button onClick={handleLoadTemplate} className="btn-primary">
                  Load VitrOS Template
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Scenes loaded — show editor */}
      {hasScenes && (
        <>
          {/* Timeline */}
          {plannedScenes.length > 0 && (
            <div className="mb-6">
              <SceneTimeline
                scenes={plannedScenes}
                selectedIndex={selectedScene}
                onSelect={setSelectedScene}
              />
            </div>
          )}

          {/* Tab bar */}
          <div className="flex gap-1 mb-4 bg-gray-900/50 rounded-lg p-1 w-fit">
            {(["editor", "preview", "jobs", ...(renderResult ? ["output" as const] : [])] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-1.5 px-4 rounded text-xs font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-gray-800 text-white"
                    : "text-gray-400 hover:text-gray-300"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Main content */}
          {activeTab === "editor" && (
            <div className="grid grid-cols-12 gap-4">
              {/* Scene list */}
              <div className="col-span-3 space-y-2">
                {(editScenes.length > 0 ? editScenes : plannedScenes).map(
                  (scene, i) => (
                    <div key={scene.sceneId} className="relative group">
                      <SceneCard
                        scene={
                          plannedScenes[i] || {
                            sceneId: scene.sceneId,
                            intent: (scene as any).intent || "",
                            narration: (scene as any).narration || "",
                            estimatedDurationSec: 5,
                            camera: [],
                            overlays: [],
                          }
                        }
                        index={i}
                        isSelected={i === selectedScene}
                        onSelect={() => setSelectedScene(i)}
                      />
                      {editScenes.length > 0 && (
                        <button
                          onClick={() => handleRemoveScene(i)}
                          className="absolute top-2 right-2 text-red-400/0 group-hover:text-red-400/60 hover:!text-red-400 text-xs transition-colors"
                        >
                          x
                        </button>
                      )}
                    </div>
                  )
                )}
                <button
                  onClick={handleAddScene}
                  className="w-full py-3 border border-dashed border-gray-700 rounded-lg text-sm text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
                >
                  + Add Scene
                </button>
              </div>

              {/* Scene editor */}
              <div className="col-span-5">
                {editScenes[selectedScene] ? (
                  <SceneEditor
                    scene={editScenes[selectedScene]}
                    onChange={(updated) =>
                      handleSceneChange(selectedScene, updated)
                    }
                  />
                ) : plannedScenes[selectedScene] ? (
                  <PlannedSceneEditor
                    scene={plannedScenes[selectedScene]}
                    onChange={(updated) => {
                      setPlannedScenes((prev) => {
                        const next = [...prev];
                        next[selectedScene] = updated;
                        return next;
                      });
                      // Also update on the project so the API has it
                      setProject((p) => {
                        if (!p) return p;
                        const scenes = [...(p.scenes || [])];
                        scenes[selectedScene] = updated;
                        return { ...p, scenes };
                      });
                    }}
                    onSave={async (updated) => {
                      try {
                        await api.updateScene(projectId, updated.sceneId, updated);
                      } catch (err: any) {
                        setError(err.message);
                      }
                    }}
                  />
                ) : null}
              </div>

              {/* Preview */}
              <div className="col-span-4">
                {plannedScenes[selectedScene] && (
                  <ScenePreview scene={plannedScenes[selectedScene]} />
                )}
              </div>
            </div>
          )}

          {activeTab === "preview" && (
            <div className="max-w-4xl">
              {plannedScenes[selectedScene] ? (
                <ScenePreview scene={plannedScenes[selectedScene]} />
              ) : (
                <div className="text-gray-500 text-sm">
                  No planned scenes to preview.
                </div>
              )}
            </div>
          )}

          {activeTab === "output" && renderResult && (
            <div className="max-w-3xl">
              <RenderOutput projectId={projectId} result={renderResult} />
            </div>
          )}

          {activeTab === "jobs" && (
            <div className="max-w-2xl space-y-4">
              <RenderFormatPicker
                selected={selectedFormats}
                onChange={setSelectedFormats}
                onRender={(formats) => {
                  handleStartPipeline({ skipCapture: true, formats });
                }}
                rendering={activeJob?.status === "running"}
              />

              {activeJob && (
                <JobStatus
                  projectId={projectId}
                  job={activeJob}
                  onComplete={(job) => {
                    if (job.status === "completed" && job.result) {
                      setRenderResult(job.result);
                      setProject((p) =>
                        p ? { ...p, status: "completed" } : p
                      );
                      setActiveTab("output");
                    }
                  }}
                />
              )}

              <JobList projectId={projectId} />
            </div>
          )}
        </>
      )}
    </main>
  );
}
