"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Project } from "@/lib/projects/types";

type Option = { id: string; label: string };
type Mode = "edit" | "create";

type Props = {
  project: Project;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];

  // edit mode
  onPatchProject?: (projectId: string, patch: Partial<Project>) => void;

  // create mode
  mode?: Mode;
  onDraftChange?: (patch: Partial<Project>) => void;
  onCreate?: () => void;

  /**
   * Back-compat only: keep prop so callers don't break,
   * but we intentionally do NOT render a Cancel button anymore.
   */
  onCancel?: () => void;
};

function toDateInputValue(d: unknown): string {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  if (d instanceof Date && !Number.isNaN(d.getTime()))
    return d.toISOString().slice(0, 10);
  return "";
}

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

export default function InlineProjectCard({
  project,
  companyOptions,
  serviceCategoryOptions,
  onPatchProject,
  mode = "edit",
  onDraftChange,
  onCreate,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancel,
}: Props) {
  const isCreate = mode === "create";

  function patch(p: Partial<Project>) {
    if (isCreate) return onDraftChange?.(p);
    return onPatchProject?.(project.id, p);
  }

  /**
   * Budget is a typing field: avoid saving while typing in edit mode.
   * In create mode we keep using patch() directly (draft wiring).
   */
  const budgetDraft = useInlineDraft<string>({
    value: String(project.budget ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ budget: normOptionalText(next) } as any);
    },
  });

  return (
    <div
      className="pm-card pm-inline-project-card pm-inline-editor"
      data-post={project.id}
      data-mode={mode}
    >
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
            onChange={(e) =>
              patch({ service_category_id: e.target.value || null })
            }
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
            value={isCreate ? String(project.budget ?? "") : budgetDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ budget: v || null } as any);
              else budgetDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : budgetDraft.bind.onFocus}
            onBlur={isCreate ? undefined : budgetDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : budgetDraft.bind.onKeyDown}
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

      {/* Create-mode footer (Cancel removed) */}
      {isCreate ? (
        <div className="pm-inline-editor__footer">
          <div className="pm-inline-editor__footer__right">
            <button type="button" className="pm-create-btn" onClick={onCreate}>
              Create
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
