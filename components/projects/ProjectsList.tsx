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

  const selectionMode = Boolean(onProjectSelect);

  return (
    <div className="pm-card-grid">
      {projects.map((p) => {
        const isSelected = selectedProjectId === p.id;

        // Archive mode: link to details page
        // Selection mode: no link (wrapper handles click)
        const titleHref = selectionMode ? null : `/projects/${p.id}`;

        return (
          <div
            key={p.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={selectionMode ? 0 : undefined}
            role={selectionMode ? "button" : undefined}
            onClick={selectionMode ? () => onProjectSelect?.(p) : undefined}
            onKeyDown={
              selectionMode
                ? (e) => {
                    if (e.key === "Enter") onProjectSelect?.(p);
                    if (e.key === " ") {
                      e.preventDefault();
                      onProjectSelect?.(p);
                    }
                  }
                : undefined
            }
          >
            <ProjectCard
              project={p}
              onPatchProject={onPatchProject}
              titleHref={titleHref}
            />
          </div>
        );
      })}
    </div>
  );
}
