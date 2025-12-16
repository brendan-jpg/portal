"use client";

import * as React from "react";
import type { Project } from "@/lib/projects/types";

type Option = { id: string; label: string };

type Props = {
  project: Project;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];
  onPatchProject: (projectId: string, patch: Partial<Project>) => void;
};

function toDateInputValue(d: unknown): string {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return "";
}

export default function InlineProjectCard({
  project,
  companyOptions,
  serviceCategoryOptions,
  onPatchProject,
}: Props) {
  function patch(p: Partial<Project>) {
    onPatchProject(project.id, p);
  }

  return (
    <div className="pm-card pm-inline-project-card pm-inline-editor" data-post={project.id}>
      <div className="pm-section-label">
        <span className="pm-section-label__text">Project Info</span>
        <span className="pm-divider" />
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field">
          <div className="pm-label">Company</div>
          <select
            className="pm-input"
            value={project.company_id ?? ""}
            onChange={(e) => patch({ company_id: e.target.value || null })}
          >
            <option value="">—</option>
            {companyOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pm-field">
          <div className="pm-label">Service</div>
          <select
            className="pm-input"
            value={project.service_category_id ?? ""}
            onChange={(e) => patch({ service_category_id: e.target.value || null })}
          >
            <option value="">—</option>
            {serviceCategoryOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pm-field">
          <div className="pm-label">Budget</div>
          <input
            className="pm-input"
            type="text"
            value={project.budget ?? ""}
            onChange={(e) => patch({ budget: e.target.value || null })}
          />
        </div>

                <div className="pm-field">
          <div className="pm-label">Start date</div>
          <input
            className="pm-input"
            type="date"
            value={toDateInputValue(project.start_date)}
            onChange={(e) => patch({ start_date: e.target.value || null })}
          />
        </div>
        
      </div>
    </div>
  );
}

