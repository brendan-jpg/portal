"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { TeamMember } from "@/lib/team/types";

export type DepartmentOption = { id: string; label: string };
export type RoleOption = { id: string; label: string };
type Mode = "edit" | "create";

type Props = {
  member: TeamMember;
  departmentOptions?: DepartmentOption[];
  roleOptions?: RoleOption[];

  // edit mode
  onPatchMember?: (profileId: string, patch: Partial<TeamMember>) => void;

  // create mode
  mode?: Mode;
  onDraftChange?: (patch: Partial<TeamMember>) => void;
  onCreate?: () => void;

  /**
   * Back-compat only: keep prop so callers don't break,
   * but we intentionally do NOT render a Cancel button anymore.
   */
  onCancel?: () => void;
};

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

function normOptionalNumber(v: string): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export default function InlineTeamCard({
  member,
  departmentOptions = [],
  roleOptions = [],
  onPatchMember,
  mode = "edit",
  onDraftChange,
  onCreate,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancel,
}: Props) {
  const isCreate = mode === "create";

  function patch(p: Partial<TeamMember>) {
    if (isCreate) return onDraftChange?.(p);
    return onPatchMember?.(member.id, p);
  }

  /**
   * Typing fields: keep local while typing, commit on blur/Enter in edit mode.
   * In create mode: update draft via patch() and commits are no-ops.
   */
  const displayNameDraft = useInlineDraft<string>({
    value: String(member.display_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ display_name: normOptionalText(next) } as any);
    },
  });

  const wageDraft = useInlineDraft<string>({
    value: member.wage == null ? "" : String(member.wage),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ wage: normOptionalNumber(next) } as any);
    },
  });

  const salaryDraft = useInlineDraft<string>({
    value: member.salary == null ? "" : String(member.salary),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ salary: normOptionalNumber(next) } as any);
    },
  });

  const revShareDraft = useInlineDraft<string>({
    value: member.rev_share == null ? "" : String(member.rev_share),
    onCommit: async (next) => {
      if (isCreate) return;
      const n = normOptionalNumber(next);
      patch({ rev_share: n } as any);
    },
  });

  return (
    <div
      className="pm-card pm-inline-team-card pm-inline-editor"
      data-post={member.id}
      data-mode={mode}
    >
      <div className="pm-section-label">
        <span className="pm-section-label__text">Profile</span>
        <span className="pm-divider" />
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field">
          <div className="pm-label">Display name</div>
          <input
            className="pm-input"
            type="text"
            value={isCreate ? (member.display_name ?? "") : displayNameDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ display_name: v || null } as any);
              else displayNameDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : displayNameDraft.bind.onFocus}
            onBlur={isCreate ? undefined : displayNameDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : displayNameDraft.bind.onKeyDown}
            autoFocus={isCreate}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Department</div>
          <select
            className="pm-input"
            value={member.department_id ?? ""}
            onChange={(e) => patch({ department_id: e.target.value || null })}
          >
            <option value="">—</option>
            {departmentOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pm-field">
          <div className="pm-label">Role</div>
          <select
            className="pm-input"
            value={member.role_id ?? ""}
            onChange={(e) => patch({ role_id: e.target.value || null })}
          >
            <option value="">—</option>
            {roleOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pm-field">
          <div className="pm-label">Wage</div>
          <input
            className="pm-input"
            type="number"
            value={isCreate ? (member.wage ?? "") : wageDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ wage: v === "" ? null : Number(v) } as any);
              else wageDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : wageDraft.bind.onFocus}
            onBlur={isCreate ? undefined : wageDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : wageDraft.bind.onKeyDown}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Salary</div>
          <input
            className="pm-input"
            type="number"
            value={isCreate ? (member.salary ?? "") : salaryDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ salary: v === "" ? null : Number(v) } as any);
              else salaryDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : salaryDraft.bind.onFocus}
            onBlur={isCreate ? undefined : salaryDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : salaryDraft.bind.onKeyDown}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Rev share</div>
          <input
            className="pm-input"
            type="number"
            step="0.01"
            value={isCreate ? (member.rev_share ?? "") : revShareDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate)
                patch({ rev_share: v === "" ? null : Number(v) } as any);
              else revShareDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : revShareDraft.bind.onFocus}
            onBlur={isCreate ? undefined : revShareDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : revShareDraft.bind.onKeyDown}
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
