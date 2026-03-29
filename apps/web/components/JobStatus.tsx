"use client";

import { useEffect, useState } from "react";
import { api, type Job } from "@/lib/api";

interface JobStatusProps {
  projectId: string;
  job: Job;
  onComplete?: (job: Job) => void;
}

export function JobStatus({ projectId, job: initialJob, onComplete }: JobStatusProps) {
  const [job, setJob] = useState(initialJob);

  useEffect(() => {
    if (job.status === "completed" || job.status === "failed") return;

    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(projectId, job.id);
        setJob(updated);
        if (updated.status === "completed" || updated.status === "failed") {
          clearInterval(interval);
          onComplete?.(updated);
        }
      } catch {
        // Ignore polling errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [projectId, job.id, job.status, onComplete]);

  const statusColor = {
    queued: "text-yellow-400",
    running: "text-blue-400",
    completed: "text-green-400",
    failed: "text-red-400",
  }[job.status];

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono bg-gray-800 px-2 py-0.5 rounded">
            {job.type}
          </span>
          <span className={`text-xs font-medium ${statusColor}`}>
            {job.status}
          </span>
        </div>
        <span className="text-xs text-gray-500">{job.id.slice(0, 8)}</span>
      </div>

      {/* Progress bar */}
      {job.status === "running" && job.progress !== undefined && (
        <div className="w-full bg-gray-800 rounded-full h-1.5 mb-2">
          <div
            className="bg-forge-500 h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${Math.round(job.progress * 100)}%` }}
          />
        </div>
      )}

      {job.status === "running" && (
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
          <span className="text-xs text-gray-400">
            {job.progress !== undefined
              ? `${Math.round(job.progress * 100)}%`
              : "Processing..."}
          </span>
        </div>
      )}

      {job.status === "completed" && job.result && (
        <div className="text-xs text-gray-400">
          {job.result.outputPath && (
            <span>Output: {job.result.outputPath}</span>
          )}
        </div>
      )}

      {job.status === "failed" && job.error && (
        <div className="text-xs text-red-400">{job.error}</div>
      )}
    </div>
  );
}

// ─── Job List ────────────────────────────────────────────────────────

interface JobListProps {
  projectId: string;
}

export function JobList({ projectId }: JobListProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getJobs(projectId)
      .then(setJobs)
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, [projectId]);

  if (loading) {
    return <div className="text-xs text-gray-500">Loading jobs...</div>;
  }

  if (jobs.length === 0) {
    return (
      <div className="text-xs text-gray-500 text-center py-4">
        No jobs yet. Start a capture or render.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {jobs.map((job) => (
        <JobStatus key={job.id} projectId={projectId} job={job} />
      ))}
    </div>
  );
}
