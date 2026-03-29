import type { DbClient } from "./client.js";

export interface RenderRow {
  id: string;
  project_id: string;
  format: string;
  status: string;
  output_url: string | null;
  thumbnail_url: string | null;
  duration_sec: number | null;
  scene_count: number | null;
  file_size_bytes: number | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export async function createRender(
  db: DbClient,
  input: {
    projectId: string;
    format?: string;
  }
): Promise<RenderRow> {
  const { data, error } = await db
    .from("renders")
    .insert({
      project_id: input.projectId,
      format: input.format || "full",
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create render: ${error.message}`);
  return data;
}

export async function updateRender(
  db: DbClient,
  id: string,
  updates: Partial<Pick<RenderRow, "status" | "output_url" | "thumbnail_url" | "duration_sec" | "scene_count" | "file_size_bytes" | "error" | "completed_at">>
): Promise<RenderRow> {
  const { data, error } = await db
    .from("renders")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update render: ${error.message}`);
  return data;
}

export async function listRenders(
  db: DbClient,
  projectId: string
): Promise<RenderRow[]> {
  const { data, error } = await db
    .from("renders")
    .select()
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to list renders: ${error.message}`);
  return data || [];
}
