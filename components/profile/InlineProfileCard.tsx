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
    </div>
  );
}