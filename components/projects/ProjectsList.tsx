"use client";

import * as React from "react";
import type { Project } from "@/lib/projects/types";
import ProjectCard from "@/components/projects/ProjectCard";

type Props = {
  projects: Project[];
  onProjectSelect?: (project: Project) => void;

  // optional: inline editing later
  onPatchProject?: (projectId: string, patch: Partial<Project>) => void;

  // optional: selected state styling
  selectedProjectId?: string | null;
};

export default function ProjectsList({
  projects,
  onProjectSelect,
  onPatchProject,
  selectedProjectId,
}: Props) {
  if (!projects.length) return <div className="pm-muted">No projects yet.</div>;

  return (
    <div className="pm-card-grid">
      {projects.map((p) => {
        const isSelected = selectedProjectId === p.id;

        return (
          <div
            key={p.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={onProjectSelect ? 0 : undefined}
            role={onProjectSelect ? "button" : undefined}
            onClick={onProjectSelect ? () => onProjectSelect(p) : undefined}
            onKeyDown={
              onProjectSelect
                ? (e) => {
                    if (e.key === "Enter") onProjectSelect(p);
                    if (e.key === " ") {
                      e.preventDefault();
                      onProjectSelect(p);
                    }
                  }
                : undefined
            }
          >
            <ProjectCard
              project={p}
              onPatchProject={onPatchProject}
              titleHref={null}
            />
          </div>
        );
      })}
    </div>
  );
}
