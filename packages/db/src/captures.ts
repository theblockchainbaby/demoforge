import type { DbClient } from "./client.js";

export interface CaptureRow {
  id: string;
  project_id: string;
  scene_id: string | null;
  video_url: string | null;
  screenshots: { label: string; url: string }[];
  dom_boxes: any[];
  action_log: any[];
  duration_ms: number | null;
  created_at: string;
}

export async function createCapture(
  db: DbClient,
  input: {
    projectId: string;
    sceneId?: string;
    videoUrl?: string;
    screenshots?: { label: string; url: string }[];
    domBoxes?: any[];
    actionLog?: any[];
    durationMs?: number;
  }
): Promise<CaptureRow> {
  const { data, error } = await db
    .from("captures")
    .insert({
      project_id: input.projectId,
      scene_id: input.sceneId,
      video_url: input.videoUrl,
      screenshots: input.screenshots || [],
      dom_boxes: input.domBoxes || [],
      action_log: input.actionLog || [],
      duration_ms: input.durationMs,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create capture: ${error.message}`);
  return data;
}

export async function listCaptures(
  db: DbClient,
  projectId: string
): Promise<CaptureRow[]> {
  const { data, error } = await db
    .from("captures")
    .select()
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to list captures: ${error.message}`);
  return data || [];
}
