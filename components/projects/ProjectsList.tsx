"use client";

import * as React from "react";
import type { Project } from "@/lib/projects/types";
import ProjectCard from "@/components/projects/ProjectCard";

type Props = {
  projects: Project[];
  onPatchProject?: (projectId: string, patch: Partial<Project>) => void;
};

export default function ProjectsList({ projects, onPatchProject }: Props) {
  if (!projects.length) return <div className="muted">No projects yet.</div>;

  return (
    <div className="card-grid">
      {projects.map((p) => (
        <div key={p.id} className="card-wrap">
          <ProjectCard
            project={p}
            onPatchProject={onPatchProject}
            titleHref={`/projects/${p.id}`}
          />
        </div>
      ))}
    </div>
  );
}
