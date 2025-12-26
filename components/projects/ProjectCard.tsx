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
  <div
    className="card project-card"
    data-post={project.id}
  >
    <div className="card__row__1">
      <div className="card__col__1">
        <div className="card__title_icon_wrap">
          <Link
            className="card__icon"
            href={`/projects/${project.id}`}
          >
            {icon ?? defaultIcon()}
            <div className="card__title">
              <span className="card__title_kicker">Project</span>
              <span className="card__title_value">
                {project.name || "Untitled project"}
              </span>
            </div>
          </Link>
        </div>
      </div>


        <div className="card__col__2">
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

        </div>
      </div>
    </div>
  );
}
