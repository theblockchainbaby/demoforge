import { getAccessToken } from "./supabase";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options?.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `API error: ${res.status}`);
  }
  return res.json();
}

// ─── Projects ────────────────────────────────────────────────────────

export interface Project {
  id: string;
  name: string;
  appUrl: string;
  status: string;
  createdAt: string;
  scenes?: any[];
  walkthrough?: any;
  jobs?: Job[];
}

export interface Job {
  id: string;
  projectId: string;
  type: "capture" | "render" | "pipeline";
  status: "queued" | "running" | "completed" | "failed";
  progress?: number;
  result?: any;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

export const api = {
  // Projects
  listProjects: () => request<Project[]>("/projects"),

  createProject: (data: { name: string; appUrl: string; brandPreset?: string; projectType?: "saas_demo" | "product_showcase" }) =>
    request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getProject: (id: string) => request<Project>(`/projects/${id}`),

  // Script parsing
  uploadScript: (id: string, script: string, voiceStyle?: string) =>
    request<{ projectId: string; sceneCount: number; scenes: any[] }>(
      `/projects/${id}/script`,
      {
        method: "POST",
        body: JSON.stringify({ script, voiceStyle }),
      }
    ),

  // Walkthrough
  uploadWalkthrough: (id: string, walkthrough: any) =>
    request<{ projectId: string; sceneCount: number; scenes: any[] }>(
      `/projects/${id}/walkthrough`,
      {
        method: "POST",
        body: JSON.stringify(walkthrough),
      }
    ),

  // Image uploads
  uploadImages: async (id: string, images: { id: string; name: string; dataUrl: string; width?: number; height?: number }[]) => {
    const payload = images.map((img, i) => ({
      id: img.id,
      name: img.name,
      dataUrl: img.dataUrl,
      width: img.width,
      height: img.height,
      position: i,
    }));
    return request<{ projectId: string; imageCount: number; scenes: any[] }>(
      `/projects/${id}/images`,
      {
        method: "POST",
        body: JSON.stringify({ images: payload }),
      }
    );
  },

  // Video upload
  uploadVideo: async (id: string, file: File) => {
    const token = await getAccessToken();
    const formData = new FormData();
    formData.append("video", file);

    const res = await fetch(`${API_URL}/projects/${id}/video`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || `API error: ${res.status}`);
    }
    return res.json() as Promise<{ projectId: string; videoPath: string; durationSec?: number }>;
  },

  updateScene: (projectId: string, sceneId: string, scene: any) =>
    request<{ scene: any }>(`/projects/${projectId}/scenes/${sceneId}`, {
      method: "PUT",
      body: JSON.stringify(scene),
    }),

  // Templates
  getVitrosTemplate: () => request<any>("/projects/templates/vitros"),

  // Validation
  validateWalkthrough: (walkthrough: any) =>
    request<{ valid: boolean; errors: any[] }>("/projects/validate", {
      method: "POST",
      body: JSON.stringify(walkthrough),
    }),

  // Jobs
  startCapture: (id: string) =>
    request<Job>(`/projects/${id}/capture`, { method: "POST", body: "{}" }),

  startRender: (id: string, format?: string, formats?: string[]) =>
    request<Job>(`/projects/${id}/render`, {
      method: "POST",
      body: JSON.stringify({ format, formats }),
    }),

  startPipeline: (id: string, options?: { skipCapture?: boolean; skipVoice?: boolean }) =>
    request<Job>(`/projects/${id}/pipeline`, {
      method: "POST",
      body: JSON.stringify(options || {}),
    }),

  getJobs: (id: string) => request<Job[]>(`/projects/${id}/jobs`),

  getJob: (projectId: string, jobId: string) =>
    request<Job>(`/projects/${projectId}/jobs/${jobId}`),

  // Templates
  listTemplates: () =>
    request<Template[]>("/templates"),

  getTemplate: (id: string) =>
    request<{ id: string; walkthrough: any }>(`/templates/${id}`),

  saveTemplate: (data: { name: string; description?: string; category?: string; walkthrough: any }) =>
    request<Template>("/templates", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteTemplate: (id: string) =>
    request<{ deleted: boolean }>(`/templates/${id}`, { method: "DELETE" }),
};

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  builtIn: boolean;
  sceneCount: number;
  createdAt: string;
}
