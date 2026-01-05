// ========================================
// FILE PATH: components/profile/InlineProfileCard.tsx
// ========================================

"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import Select from "@/components/ui/Select";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { UserProfile } from "@/lib/profile/types";

export type DepartmentOption = { id: string; label: string };
export type RoleOption = { id: string; label: string };

type Mode = "edit" | "view";

type Props = {
  profile: UserProfile;
  departmentOptions?: DepartmentOption[];
  roleOptions?: RoleOption[];
  
  // Permissions
  canEdit: boolean;
  canEditRole: boolean;
  canEditCompensation: boolean;
  
  // Edit behavior
  onPatchProfile?: (profileId: string, patch: Partial<UserProfile>) => void;
  isSaving?: boolean;
  
  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="team" />;
}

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

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export default function InlineProfileCard({
  profile,
  departmentOptions = [],
  roleOptions = [],
  canEdit,
  canEditRole,
  canEditCompensation,
  onPatchProfile,
  isSaving,
  icon,
}: Props) {
  const isEditable = canEdit && onPatchProfile;
  const profileRole = profile.role_slug?.toLowerCase() || "";
  const isContractor = profileRole === "contractor";
  const isDirector = profileRole === "director";
  const isClient = profileRole === "client";
  
  const hasDepartment = isDirector;
  const hasRevShare = isDirector;
  const showCompensation = !isClient && canEditCompensation;

  function patch(p: Partial<UserProfile>) {
    if (onPatchProfile && profile.id) {
      onPatchProfile(profile.id, p);
    }
  }

  // Inline drafts for text fields
  const displayNameDraft = useInlineDraft<string>({
    value: String(profile.display_name ?? ""),
    onCommit: async (next) => {
      if (isEditable) patch({ display_name: normOptionalText(next) });
    },
  });

  const handleDraft = useInlineDraft<string>({
    value: String(profile.handle ?? ""),
    onCommit: async (next) => {
      if (isEditable) patch({ handle: normOptionalText(next) });
    },
  });

  const wageDraft = useInlineDraft<string>({
    value: profile.wage == null ? "" : String(profile.wage),
    onCommit: async (next) => {
      if (isEditable && canEditCompensation) {
        patch({ wage: normOptionalNumber(next) });
      }
    },
  });

  const salaryDraft = useInlineDraft<string>({
    value: profile.salary == null ? "" : String(profile.salary),
    onCommit: async (next) => {
      if (isEditable && canEditCompensation) {
        patch({ salary: normOptionalNumber(next) });
      }
    },
  });

  const revShareDraft = useInlineDraft<string>({
    value: profile.rev_share == null ? "" : String(profile.rev_share),
    onCommit: async (next) => {
      if (isEditable && canEditCompensation) {
        patch({ rev_share: normOptionalNumber(next) });
      }
    },
  });

  // Display values for read-only mode
  const wageDisplay = profile.wage ? `${fmtMoney(Number(profile.wage))}/hr` : "—";
  const salaryDisplay = profile.salary ? `${fmtMoney(Number(profile.salary))}/yr` : "—";
  const revShareDisplay = profile.rev_share ? `${profile.rev_share}%` : "—";

  return (
    <div 
      className={`card profile-card inline-editor${isSaving ? " is-saving" : ""}`}
      data-entity="profile"
      data-id={profile.id}
    >
      <div className="card__row__1">
        <div className="card__col__1">
          <div className="card__title_icon_wrap">
            <div className="card__icon">
              {icon ?? defaultIcon()}
              <div className="card__title">
                <span className="card__title_kicker">Profile</span>
                <span className="card__title_value">
                  {profile.display_name || "Unnamed"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card__col__2">
          {/* Display Name */}
          <div className="field">
            <div className="label">Display name</div>
            {isEditable ? (
              <input
                className="input"
                type="text"
                value={displayNameDraft.draft}
                onChange={(e) => displayNameDraft.setDraft(e.target.value)}
                onFocus={displayNameDraft.bind.onFocus}
                onBlur={displayNameDraft.bind.onBlur}
                onKeyDown={displayNameDraft.bind.onKeyDown}
              />
            ) : (
              <div className="input">{profile.display_name || "—"}</div>
            )}
          </div>

          {/* Handle */}
          <div className="field">
            <div className="label">Handle</div>
            {isEditable ? (
              <input
                className="input"
                type="text"
                value={handleDraft.draft}
                onChange={(e) => handleDraft.setDraft(e.target.value)}
                onFocus={handleDraft.bind.onFocus}
                onBlur={handleDraft.bind.onBlur}
                onKeyDown={handleDraft.bind.onKeyDown}
                placeholder="username"
              />
            ) : (
              <div className="input">{profile.handle || "—"}</div>
            )}
          </div>

          {/* Role */}
          <div className="field">
            <div className="label">Role</div>
            {isEditable && canEditRole ? (
              <Select
                ariaLabel="Role"
                value={profile.role_id || null}
                options={roleOptions.map((r) => ({ value: r.id, label: r.label }))}
                onChange={(next) => patch({ role_id: next })}
              />
            ) : (
              <div className="input">{profile.role_name || "—"}</div>
            )}
          </div>

          {/* Department (only for directors) */}
          {hasDepartment && (
            <div className="field">
              <div className="label">Department</div>
              {isEditable ? (
                <Select
                  ariaLabel="Department"
                  value={profile.department_id || null}
                  options={departmentOptions.map((d) => ({ value: d.id, label: d.label }))}
                  placeholder="—"
                  onChange={(next) => patch({ department_id: next })}
                />
              ) : (
                <div className="input">{profile.department_name || "—"}</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Compensation Section - Only for non-clients */}
      {showCompensation && (
        <>
          <div className="section-label">
            <span className="section-label__text">Compensation</span>
            <span className="divider" />
          </div>

          <div className="card__row__1">
            <div className="card__col__1" />
            <div className="card__col__2">
              {/* Wage (contractors only) */}
              {isContractor && (
                <div className="field">
                  <div className="label">Hourly wage</div>
                  {isEditable && canEditCompensation ? (
                    <input
                      className="input"
                      type="number"
                      value={wageDraft.draft}
                      onChange={(e) => wageDraft.setDraft(e.target.value)}
                      onFocus={wageDraft.bind.onFocus}
                      onBlur={wageDraft.bind.onBlur}
                      onKeyDown={wageDraft.bind.onKeyDown}
                    />
                  ) : (
                    <div className="input">{wageDisplay}</div>
                  )}
                </div>
              )}

              {/* Salary (directors/founders) */}
              {!isContractor && (
                <div className="field">
                  <div className="label">Annual salary</div>
                  {isEditable && canEditCompensation ? (
                    <input
                      className="input"
                      type="number"
                      value={salaryDraft.draft}
                      onChange={(e) => salaryDraft.setDraft(e.target.value)}
                      onFocus={salaryDraft.bind.onFocus}
                      onBlur={salaryDraft.bind.onBlur}
                      onKeyDown={salaryDraft.bind.onKeyDown}
                    />
                  ) : (
                    <div className="input">{salaryDisplay}</div>
                  )}
                </div>
              )}

              {/* Rev Share (directors/founders) */}
              {hasRevShare && (
                <div className="field">
                  <div className="label">Revenue share (%)</div>
                  {isEditable && canEditCompensation ? (
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={revShareDraft.draft}
                      onChange={(e) => revShareDraft.setDraft(e.target.value)}
                      onFocus={revShareDraft.bind.onFocus}
                      onBlur={revShareDraft.bind.onBlur}
                      onKeyDown={revShareDraft.bind.onKeyDown}
                    />
                  ) : (
                    <div className="input">{revShareDisplay}</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}