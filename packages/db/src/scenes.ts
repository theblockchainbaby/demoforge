import type { DbClient } from "./client.js";

export interface SceneRow {
  id: string;
  project_id: string;
  scene_id: string;
  position: number;
  intent: string | null;
  narration: string | null;
  actions: any[];
  focus_targets: any[];
  camera_behavior: string;
  transition_type: string | null;
  transition_ms: number | null;
  duration_override_sec: number | null;
  planned: any | null;
  created_at: string;
  updated_at: string;
}

export async function listScenes(
  db: DbClient,
  projectId: string
): Promise<SceneRow[]> {
  const { data, error } = await db
    .from("scenes")
    .select()
    .eq("project_id", projectId)
    .order("position", { ascending: true });

  if (error) throw new Error(`Failed to list scenes: ${error.message}`);
  return data || [];
}

export async function upsertScene(
  db: DbClient,
  projectId: string,
  scene: {
    sceneId: string;
    position: number;
    intent?: string;
    narration?: string;
    actions?: any[];
    focusTargets?: any[];
    cameraBehavior?: string;
    transitionType?: string;
    transitionMs?: number;
    durationOverrideSec?: number;
    planned?: any;
  }
): Promise<SceneRow> {
  const { data, error } = await db
    .from("scenes")
    .upsert(
      {
        project_id: projectId,
        scene_id: scene.sceneId,
        position: scene.position,
        intent: scene.intent,
        narration: scene.narration,
        actions: scene.actions || [],
        focus_targets: scene.focusTargets || [],
        camera_behavior: scene.cameraBehavior || "steady_hold",
        transition_type: scene.transitionType,
        transition_ms: scene.transitionMs,
        duration_override_sec: scene.durationOverrideSec,
        planned: scene.planned,
      },
      { onConflict: "project_id,scene_id" }
    )
    .select()
    .single();

  if (error) throw new Error(`Failed to upsert scene: ${error.message}`);
  return data;
}

export async function upsertScenes(
  db: DbClient,
  projectId: string,
  scenes: Parameters<typeof upsertScene>[2][]
): Promise<SceneRow[]> {
  const results: SceneRow[] = [];
  for (const scene of scenes) {
    results.push(await upsertScene(db, projectId, scene));
  }
  return results;
}

export async function deleteScene(
  db: DbClient,
  projectId: string,
  sceneId: string
): Promise<void> {
  const { error } = await db
    .from("scenes")
    .delete()
    .eq("project_id", projectId)
    .eq("scene_id", sceneId);

  if (error) throw new Error(`Failed to delete scene: ${error.message}`);
}
