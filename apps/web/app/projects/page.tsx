"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type Project } from "@/lib/api";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [appUrl, setAppUrl] = useState("");

  useEffect(() => {
    api
      .listProjects()
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate() {
    if (!name || !appUrl) return;
    setCreating(true);
    try {
      const project = await api.createProject({ name, appUrl });
      setProjects((prev) => [project, ...prev]);
      setName("");
      setAppUrl("");
      setShowForm(false);
    } finally {
      setCreating(false);
    }
  }

  const statusStyles: Record<string, string> = {
    created: "bg-gray-800 text-gray-400",
    scripted: "bg-yellow-900/50 text-yellow-400",
    planned: "bg-blue-900/50 text-blue-400",
    completed: "bg-green-900/50 text-green-400",
    failed: "bg-red-900/50 text-red-400",
  };

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          {showForm ? "Cancel" : "New Project"}
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6 mb-6">
          <div className="flex gap-3">
            <input
              className="input-field flex-1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project name"
              autoFocus
            />
            <input
              className="input-field flex-1"
              value={appUrl}
              onChange={(e) => setAppUrl(e.target.value)}
              placeholder="App URL"
            />
            <button
              onClick={handleCreate}
              disabled={creating || !name || !appUrl}
              className="btn-primary whitespace-nowrap"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-gray-500 text-sm">Loading...</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <p className="text-lg mb-2">No projects yet</p>
          <p className="text-sm">Click "New Project" to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="flex items-center justify-between bg-gray-900/50 border border-gray-800 rounded-lg px-5 py-4 hover:border-gray-700 transition-colors"
            >
              <div>
                <h3 className="font-medium">{project.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5 font-mono">
                  {project.id.slice(0, 8)}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    statusStyles[project.status] || statusStyles.created
                  }`}
                >
                  {project.status}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(project.createdAt).toLocaleDateString()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
