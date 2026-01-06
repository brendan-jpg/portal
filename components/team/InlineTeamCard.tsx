"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { TeamMember } from "@/lib/team/types";
import Select from "@/components/ui/Select";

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

  // ✅ NEW: create-only auth fields (do not store on TeamMember)
  email?: string;
  password?: string;
  onEmailChange?: (next: string) => void;
  onPasswordChange?: (next: string) => void;

  // optional: disable Create button while pending
  isPending?: boolean;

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

  email = "",
  password = "",
  onEmailChange,
  onPasswordChange,
  isPending,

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
  const firstNameDraft = useInlineDraft<string>({
    value: String((member as any).first_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ first_name: normOptionalText(next) } as any);
    },
  });

  const lastNameDraft = useInlineDraft<string>({
    value: String((member as any).last_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ last_name: normOptionalText(next) } as any);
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
    <div className="card inline-team-card " data-post={member.id} data-mode={mode}>
      <div className="section-label">
        <span className="section-label__text">Profile</span>
        <span className="divider" />
      </div>

      <div className="card__row__1">
        {/* ✅ create-only auth fields */}
        {isCreate ? (
          <>
            <div className="field">
              <div className="label">Email</div>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => onEmailChange?.(e.target.value)}
                autoComplete="off"
                inputMode="email"
              />
            </div>

            <div className="field">
              <div className="label">Temporary password</div>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => onPasswordChange?.(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </>
        ) : null}

        <div className="field">
          <div className="label">First name</div>
          <input
            className="input"
            type="text"
            value={isCreate ? ((member as any).first_name ?? "") : firstNameDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ first_name: v ? v : null } as any);
              else firstNameDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : firstNameDraft.bind.onFocus}
            onBlur={isCreate ? undefined : firstNameDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : firstNameDraft.bind.onKeyDown}
            autoFocus={!isCreate}
          />
        </div>

        <div className="field">
          <div className="label">Last name</div>
          <input
            className="input"
            type="text"
            value={isCreate ? ((member as any).last_name ?? "") : lastNameDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ last_name: v ? v : null } as any);
              else lastNameDraft.setDraft(v);
            }}
            onFocus={isCreate ? undefined : lastNameDraft.bind.onFocus}
            onBlur={isCreate ? undefined : lastNameDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : lastNameDraft.bind.onKeyDown}
          />
        </div>

        <div className="field">
          <div className="label">Department</div>
          <Select
            value={member.department_id ?? null}
            options={departmentOptions.map((o) => ({ value: o.id, label: o.label }))}
            placeholder="—"
            onChange={(next) => patch({ department_id: next })}
          />
        </div>

        <div className="field">
          <div className="label">Role</div>
          <Select
            value={member.role_id ?? null}
            options={roleOptions.map((o) => ({ value: o.id, label: o.label }))}
            placeholder="—"
            onChange={(next) => patch({ role_id: next })}
          />
        </div>

        <div className="field">
          <div className="label">Wage</div>
          <input
            className="input"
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

        <div className="field">
          <div className="label">Salary</div>
          <input
            className="input"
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

        <div className="field">
          <div className="label">Rev share</div>
          <input
            className="input"
            type="number"
            step="0.01"
            value={isCreate ? (member.rev_share ?? "") : revShareDraft.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ rev_share: v === "" ? null : Number(v) } as any);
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
        <div className="__footer">
          <div className="__footer__right">
            <button
              type="button"
              className="create-btn"
              onClick={onCreate}
              disabled={!!isPending}
            >
              Create
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
