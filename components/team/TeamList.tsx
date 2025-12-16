"use client";

import * as React from "react";
import type { TeamMember } from "@/lib/team/types";
import TeamCard from "@/components/team/TeamCard";

type Props = {
  team: TeamMember[];
  onMemberSelect?: (member: TeamMember) => void;

  // optional: inline editing later
  onPatchMember?: (memberId: string, patch: Partial<TeamMember>) => void;

  // optional: selected state styling
  selectedMemberId?: string | null;
};

export default function TeamList({
  team,
  onMemberSelect,
  onPatchMember,
  selectedMemberId,
}: Props) {
  if (!team.length) return <div className="pm-muted">No team members yet.</div>;

  return (
    <div className="pm-card-grid">
      {team.map((m) => {
        const isSelected = selectedMemberId === m.id;

        return (
          <div
            key={m.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={onMemberSelect ? 0 : undefined}
            role={onMemberSelect ? "button" : undefined}
            onClick={onMemberSelect ? () => onMemberSelect(m) : undefined}
            onKeyDown={
              onMemberSelect
                ? (e) => {
                    if (e.key === "Enter") onMemberSelect(m);
                    if (e.key === " ") {
                      e.preventDefault();
                      onMemberSelect(m);
                    }
                  }
                : undefined
            }
          >
            <TeamCard member={m} onPatchMember={onPatchMember} titleHref={null} />
          </div>
        );
      })}
    </div>
  );
}
