import type { DbClient } from "./client.js";

export interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  app_url: string;
  brand_preset: string;
  status: string;
  walkthrough: any | null;
  voice_config: any | null;
  output_config: any | null;
  brand_config: any | null;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectInput {
  userId: string;
  name: string;
  appUrl: string;
  brandPreset?: string;
}

export async function createProject(
  db: DbClient,
  input: CreateProjectInput
): Promise<ProjectRow> {
  const { data, error } = await db
    .from("projects")
    .insert({
      user_id: input.userId,
      name: input.name,
      app_url: input.appUrl,
      brand_preset: input.brandPreset || "dark",
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create project: ${error.message}`);
  return data;
}

export async function getProject(
  db: DbClient,
  id: string
): Promise<ProjectRow | null> {
  const { data, error } = await db
    .from("projects")
    .select()
    .eq("id", id)
    .single();

  if (error) return null;
  return data;
}

export async function listProjects(
  db: DbClient,
  userId: string
): Promise<ProjectRow[]> {
  const { data, error } = await db
    .from("projects")
    .select()
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to list projects: ${error.message}`);
  return data || [];
}

export async function updateProject(
  db: DbClient,
  id: string,
  updates: Partial<Pick<ProjectRow, "name" | "status" | "walkthrough" | "voice_config" | "output_config" | "brand_config">>
): Promise<ProjectRow> {
  const { data, error } = await db
    .from("projects")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update project: ${error.message}`);
  return data;
}

export async function deleteProject(
  db: DbClient,
  id: string
): Promise<void> {
  const { error } = await db.from("projects").delete().eq("id", id);
  if (error) throw new Error(`Failed to delete project: ${error.message}`);
}
