"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Project } from "@/lib/projects/types";
import Select from "../ui/Select";

type Option = { id: string; label: string };
type Mode = "view" | "edit" | "create";

type Props = {
  project: Project;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];

  // edit mode
  onPatchProject?: (projectId: string, patch: Partial<Project>) => void;

  // ✅ NEW: open deliverables rail/module
  onOpenDeliverables?: () => void;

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

function fmtDateLabel(d: unknown): string {
  const s = toDateInputValue(d);
  return s || "—";
}

function labelFor(options: Option[], id: string | null | undefined) {
  if (!id) return "—";
  return options.find((o) => String(o.id) === String(id))?.label ?? "—";
}

function parseMoneyToNumber(input: unknown): number | null {
  const raw = String(input ?? "").trim();
  if (!raw) return null;

  // strip everything except digits, dot, minus
  const cleaned = raw.replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;

  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function fmtMoney(n: unknown): string {
  const v =
    typeof n === "number" ? n : typeof n === "string" ? Number(n) : NaN;

  if (!Number.isFinite(v)) return "—";
  return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function InlineProjectCard({
  project,
  companyOptions,
  serviceCategoryOptions,
  onPatchProject,
  onOpenDeliverables,
  mode = "edit",
  onDraftChange,
  onCreate,
}: Props) {
  const isCreate = mode === "create";
  const isView = mode === "view";
  const canEdit = !isView;

  function patch(p: Partial<Project>) {
    if (isCreate) return onDraftChange?.(p);
    return onPatchProject?.(project.id, p);
  }

  /**
   * Budget is a typing field: avoid saving while typing in edit mode.
   * In create mode we keep using patch() directly (draft wiring).
   */
  const budgetDraft = useInlineDraft<string>({
    value: String((project as any).budget ?? ""),
    onCommit: async (next) => {
      if (!canEdit) return;
      if (isCreate) return;
      const parsed = parseMoneyToNumber(next);
      patch({ budget: parsed } as any);
    },
  });

  return (
    <div
      className="card inline-project-card "
      data-post={project.id}
      data-mode={mode}
      aria-readonly={isView ? true : undefined}
    >
      <div className="card__row__1">
        {/* Company */}
        <div className="field">
          <div className="label">Company</div>

          {isView ? (
            <div className="input input--static">
              {labelFor(companyOptions, (project as any).company_id)}
            </div>
          ) : (
            <Select
              value={String((project as any).company_id ?? "")}
              options={(companyOptions ?? []).map((o) => ({
                value: o.id,
                label: o.label,
              }))}
              onChange={(next) => patch({ company_id: next || null } as any)}
            />
          )}
        </div>

        {/* Service */}
        <div className="field">
          <div className="label">Service</div>

          {isView ? (
            <div className="input input--static">
              {labelFor(serviceCategoryOptions, (project as any).service_category_id)}
            </div>
          ) : (
            <Select
              value={String((project as any).service_category_id ?? "")}
              options={(serviceCategoryOptions ?? []).map((o) => ({
                value: o.id,
                label: o.label,
              }))}
              onChange={(next) => patch({ service_category_id: next || null } as any)}
            />
          )}
        </div>

        {/* Budget */}
        <div className="field">
          <div className="label">Budget</div>

          {isView ? (
            <div className="input input--static">{fmtMoney((project as any).budget)}</div>
          ) : (
            <input
              className="input"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 2500"
              value={isCreate ? String((project as any).budget ?? "") : budgetDraft.draft}
              onChange={(e) => {
                const v = e.target.value;
                if (isCreate) {
                  const parsed = parseMoneyToNumber(v);
                  patch({ budget: parsed } as any);
                } else {
                  budgetDraft.setDraft(v);
                }
              }}
              onFocus={isCreate ? undefined : budgetDraft.bind.onFocus}
              onBlur={isCreate ? undefined : budgetDraft.bind.onBlur}
              onKeyDown={isCreate ? undefined : budgetDraft.bind.onKeyDown}
            />
          )}
        </div>

        {/* Start date */}
        <div className="field">
          <div className="label">Date started</div>

          {isView ? (
            <div className="input input--static">{fmtDateLabel((project as any).start_date)}</div>
          ) : (
            <input
              className="input"
              type="date"
              value={toDateInputValue((project as any).start_date)}
              onChange={(e) => patch({ start_date: e.target.value || null } as any)}
            />
          )}
        </div>
      </div>

      {/* ✅ footer */}
      {isCreate ? (
        <div className="__footer">
          <div className="__footer__right">
            <button type="button" className="create-btn" onClick={onCreate}>
              Create
            </button>
          </div>
        </div>
      ) : (
        <div className="__footer">
          <div className="__footer__left">
            {onOpenDeliverables ? (
              <button
                type="button"
                className="link"
                onClick={onOpenDeliverables}
                style={{ padding: 0, background: "none", border: "none", cursor: "pointer" }}
              >
                View / edit deliverables
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
