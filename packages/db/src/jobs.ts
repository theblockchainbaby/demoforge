import type { DbClient } from "./client.js";

export interface JobRow {
  id: string;
  project_id: string;
  type: "capture" | "render" | "pipeline";
  status: "queued" | "running" | "completed" | "failed";
  progress: number;
  current_stage: string | null;
  options: any;
  result: any | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export async function createJob(
  db: DbClient,
  input: {
    projectId: string;
    type: JobRow["type"];
    options?: any;
  }
): Promise<JobRow> {
  const { data, error } = await db
    .from("jobs")
    .insert({
      project_id: input.projectId,
      type: input.type,
      options: input.options || {},
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create job: ${error.message}`);
  return data;
}

export async function getJob(
  db: DbClient,
  jobId: string
): Promise<JobRow | null> {
  const { data, error } = await db
    .from("jobs")
    .select()
    .eq("id", jobId)
    .single();

  if (error) return null;
  return data;
}

export async function listJobs(
  db: DbClient,
  projectId: string
): Promise<JobRow[]> {
  const { data, error } = await db
    .from("jobs")
    .select()
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to list jobs: ${error.message}`);
  return data || [];
}

export async function updateJob(
  db: DbClient,
  jobId: string,
  updates: Partial<Pick<JobRow, "status" | "progress" | "current_stage" | "result" | "error" | "completed_at">>
): Promise<JobRow> {
  const { data, error } = await db
    .from("jobs")
    .update(updates)
    .eq("id", jobId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update job: ${error.message}`);
  return data;
}
