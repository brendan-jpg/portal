"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Project } from "@/lib/projects/types";
import Select from "../ui/Select";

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
      className="card inline-project-card inline-editor"
      data-post={project.id}
      data-mode={mode}
    >
      <div className="section-label">
        <span className="section-label__text">Project Info</span>
        <span className="divider" />
      </div>

      <div className="card__row__1">
        <div className="field">
          <div className="label">Company</div>
<Select
  value={project.company_id ?? null}
  options={companyOptions.map((o) => ({
    value: o.id,
    label: o.label,
  }))}
  placeholder="—"
  onChange={(next) => patch({ company_id: next })}
 />

        </div>

        <div className="field">
          <div className="label">Service</div>
<Select
  value={project.service_category_id ?? null}
  options={serviceCategoryOptions.map((o) => ({
    value: o.id,
    label: o.label,
  }))}
  placeholder="—"
  onChange={(next) =>
    patch({ service_category_id: next })
  }
/>

        </div>

        <div className="field">
          <div className="label">Budget</div>
          <input
            className="input"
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

        <div className="field">
          <div className="label">Start date</div>
          <input
            className="input"
            type="date"
            value={toDateInputValue(project.start_date)}
            onChange={(e) => patch({ start_date: e.target.value || null })}
          />
        </div>
      </div>

      {isCreate ? (
        <div className="inline-editor__footer">
          <div className="inline-editor__footer__right">
            <button type="button" className="create-btn" onClick={onCreate}>
              Create
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
