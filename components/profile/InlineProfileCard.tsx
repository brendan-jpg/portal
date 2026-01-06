// ========================================
// FILE PATH: components/profile/InlineProfileCard.tsx
// FULL REPLACE
// - UserProfile no longer contains department/comp fields
// - department_id + wage/salary/rev_share live on team_members
// ========================================

"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import Select from "@/components/ui/Select";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { UserProfile } from "@/lib/profile/types";

export type DepartmentOption = { id: string; label: string };
export type RoleOption = { id: string; label: string };

// Minimal shape for the team_members row this card cares about
export type TeamMember = {
  profile_id: string;
  department_id: string | null;
  wage: number | null;
  salary: number | null;
  rev_share: number | null;

  // optional convenience (if your query joins departments)
  department_name?: string | null;
};

type Mode = "edit" | "view";

type Props = {
  profile: UserProfile;

  // Team member info is optional (clients may not have a row)
  teamMember?: TeamMember | null;

  departmentOptions?: DepartmentOption[];
  roleOptions?: RoleOption[];

  // Permissions
  canEdit: boolean;
  canEditRole: boolean;
  canEditCompensation: boolean;

  // Edit behavior
  onPatchProfile?: (profileId: string, patch: Partial<UserProfile>) => void;
  onPatchTeamMember?: (profileId: string, patch: Partial<TeamMember>) => void;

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

function findDeptLabel(options: DepartmentOption[], id: string | null | undefined) {
  if (!id) return null;
  return options.find((o) => o.id === id)?.label ?? null;
}

export default function InlineProfileCard({
  profile,
  teamMember = null,
  departmentOptions = [],
  roleOptions = [],
  canEdit,
  canEditRole,
  canEditCompensation,
  onPatchProfile,
  onPatchTeamMember,
  isSaving,
  icon,
}: Props) {
  const isEditableProfile = canEdit && !!onPatchProfile;
  const isEditableTeam = canEdit && !!onPatchTeamMember;

  const profileRole = profile.role_slug?.toLowerCase() || "";
  const isContractor = profileRole === "contractor";
  const isDirector = profileRole === "director";
  const isClient = profileRole === "client";

  // Department is team-member specific; only show for directors
  const hasDepartment = isDirector;
  const hasRevShare = isDirector;

  // Only show comp section for non-clients, and only if caller says the viewer can see/edit comp
  const showCompensation = !isClient && canEditCompensation;

  function patchProfile(p: Partial<UserProfile>) {
    if (onPatchProfile && profile.id) {
      onPatchProfile(profile.id, p);
    }
  }

  function patchTeam(p: Partial<TeamMember>) {
    if (onPatchTeamMember && profile.id) {
      onPatchTeamMember(profile.id, p);
    }
  }

  // Inline drafts (profile fields)
  const displayNameDraft = useInlineDraft<string>({
    value: String(profile.display_name ?? ""),
    onCommit: async (next) => {
      if (isEditableProfile) patchProfile({ display_name: normOptionalText(next) });
    },
  });

  const handleDraft = useInlineDraft<string>({
    value: String(profile.handle ?? ""),
    onCommit: async (next) => {
      if (isEditableProfile) patchProfile({ handle: normOptionalText(next) });
    },
  });

  // Inline drafts (team fields)
  const wageDraft = useInlineDraft<string>({
    value: teamMember?.wage == null ? "" : String(teamMember.wage),
    onCommit: async (next) => {
      if (isEditableTeam && canEditCompensation) {
        patchTeam({ wage: normOptionalNumber(next) });
      }
    },
  });

  const salaryDraft = useInlineDraft<string>({
    value: teamMember?.salary == null ? "" : String(teamMember.salary),
    onCommit: async (next) => {
      if (isEditableTeam && canEditCompensation) {
        patchTeam({ salary: normOptionalNumber(next) });
      }
    },
  });

  const revShareDraft = useInlineDraft<string>({
    value: teamMember?.rev_share == null ? "" : String(teamMember.rev_share),
    onCommit: async (next) => {
      if (isEditableTeam && canEditCompensation) {
        patchTeam({ rev_share: normOptionalNumber(next) });
      }
    },
  });

  // Display values (team)
  const wageDisplay =
    teamMember?.wage != null ? `${fmtMoney(Number(teamMember.wage))}/hr` : "—";
  const salaryDisplay =
    teamMember?.salary != null ? `${fmtMoney(Number(teamMember.salary))}/yr` : "—";
  const revShareDisplay =
    teamMember?.rev_share != null ? `${teamMember.rev_share}%` : "—";

  const deptNameDisplay =
    teamMember?.department_name ??
    findDeptLabel(departmentOptions, teamMember?.department_id ?? null) ??
    "—";

  return (
    <div
      className={`card profile-card ${isSaving ? " is-saving" : ""}`}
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
                <span className="card__title_value">{profile.display_name || "Unnamed"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card__col__2">
          {/* Display Name */}
          <div className="field">
            <div className="label">Display name</div>
            {isEditableProfile ? (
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
            {isEditableProfile ? (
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
            {isEditableProfile && canEditRole ? (
              <Select
                ariaLabel="Role"
                value={profile.role_id ?? null}
                options={roleOptions.map((r) => ({ value: r.id, label: r.label }))}
                onChange={(next) => patchProfile({ role_id: next })}
              />
            ) : (
              <div className="input">{profile.role_name || "—"}</div>
            )}
          </div>

          {/* Department (only for directors) - from team_members */}
          {hasDepartment && (
            <div className="field">
              <div className="label">Department</div>
              {isEditableTeam ? (
                <Select
                  ariaLabel="Department"
                  value={teamMember?.department_id ?? null}
                  options={departmentOptions.map((d) => ({ value: d.id, label: d.label }))}
                  placeholder="—"
                  onChange={(next) => patchTeam({ department_id: next })}
                />
              ) : (
                <div className="input">{deptNameDisplay}</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Compensation Section - team_members */}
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
                  {isEditableTeam && canEditCompensation ? (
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

              {/* Salary (non-contractors) */}
              {!isContractor && (
                <div className="field">
                  <div className="label">Annual salary</div>
                  {isEditableTeam && canEditCompensation ? (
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

              {/* Rev Share (directors) */}
              {hasRevShare && (
                <div className="field">
                  <div className="label">Revenue share (%)</div>
                  {isEditableTeam && canEditCompensation ? (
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
