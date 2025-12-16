"use client";

import * as React from "react";
import type { TeamMember, DepartmentOption, RoleOption } from "@/lib/team/types";

type Props = {
  member: TeamMember;
  departmentOptions?: DepartmentOption[];
  roleOptions?: RoleOption[];
  onPatchMember: (profileId: string, patch: Partial<TeamMember>) => void;
};

export default function InlineTeamCard({
  member,
  departmentOptions = [],
  roleOptions = [],
  onPatchMember,
}: Props) {
  function patch(p: Partial<TeamMember>) {
    onPatchMember(member.profile_id, p);
  }

  return (
    <div className="pm-card pm-inline-team-card pm-inline-editor" data-post={member.profile_id}>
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
            value={member.display_name ?? ""}
            onChange={(e) => patch({ display_name: e.target.value || null })}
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
              <option key={o.id} value={o.id}>{o.label}</option>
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
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className="pm-field">
          <div className="pm-label">Wage</div>
          <input
            className="pm-input"
            type="number"
            value={member.wage ?? ""}
            onChange={(e) => patch({ wage: e.target.value === "" ? null : Number(e.target.value) })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Salary</div>
          <input
            className="pm-input"
            type="number"
            value={member.salary ?? ""}
            onChange={(e) => patch({ salary: e.target.value === "" ? null : Number(e.target.value) })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Rev share</div>
          <input
            className="pm-input"
            type="number"
            step="0.01"
            value={member.rev_share ?? ""}
            onChange={(e) => patch({ rev_share: e.target.value === "" ? null : Number(e.target.value) })}
          />
        </div>
      </div>
    </div>
  );
}
