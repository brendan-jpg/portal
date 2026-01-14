"use client";

import * as React from "react";
import Link from "next/link";
import type { Project } from "@/lib/projects/types";
import Icon from "@/components/ui/icons";

type Props = {
  project: Project;

  // optional: for future inline editing
  onPatchProject?: (projectId: string, patch: Partial<Project>) => void;

  titleHref?: string | null;
  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="project" />;
}

export default function ProjectCard({ project, titleHref, icon }: Props) {
  const href = titleHref ?? project.href ?? `/projects/${project.id}`;

  return (
    <Link
      href={href}
      className="card project-card card-link"
      data-post={project.id}
      aria-label={`Open project ${project.name || "Untitled project"}`}
    >
<div className="card-icon">
  {icon ?? defaultIcon()}
</div>


      {/* Title */}
      <div className="card__title">
        <span className="card__title_kicker">Project</span>
        <span className="card__title_value">
          {project.name || "Untitled project"}
        </span>
      </div>

      {/* Fields */}
      <div className="field">
        <div className="label">Company</div>
        <div className="input">{project.company_name ?? ""}</div>
      </div>

      <div className="field">
        <div className="label">Service category</div>
        <div className="input">{project.service_category_name ?? ""}</div>
      </div>

      <div className="field">
        <div className="label">Start date</div>
        <div className="input">{project.start_date ?? ""}</div>
      </div>
    </Link>
  );
}
