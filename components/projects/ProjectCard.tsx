"use client";

import * as React from "react";
import Link from "next/link";
import type { Project } from "@/lib/projects/types";
import Icon from "@/components/ui/icons";

type Props = {
  project: Project;

  // optional: for future inline editing (matches Companies pattern)
  onPatchProject?: (projectId: string, patch: Partial<Project>) => void;

  titleHref?: string | null;
  icon?: React.ReactNode;
};


function defaultIcon() {
  return <Icon name="project" />;
}

export default function ProjectCard({ project, titleHref, icon }: Props) {
  const href = titleHref ?? project.href ?? null;

  return (
    <div className="pm-card pm-project-card pm-inline-editor" data-post={project.id}>
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            {href ? (
              <Link className="pm-card__icon" href={href}>
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Project</span>
                  <span className="pm-card__title_value">
                    {project.name || "Untitled project"}
                  </span>
                </div>
              </Link>
            ) : (
              <div className="pm-card__icon">
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Project</span>
                  <span className="pm-card__title_value">
                    {project.name || "Untitled project"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pm-card__col__2">
          <div className="pm-field">
            <div className="pm-label">Company</div>
            <div className="pm-input">{project.company_name ?? ""}</div>
          </div>

          <div className="pm-field">
            <div className="pm-label">Service category</div>
            <div className="pm-input">{project.service_category_name ?? ""}</div>
          </div>

          <div className="pm-field">
            <div className="pm-label">Start date</div>
            <div className="pm-input">{project.start_date ?? ""}</div>
          </div>

        </div>
      </div>
    </div>
  );
}
