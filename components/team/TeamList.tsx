"use client";

import * as React from "react";
import type { TeamMember } from "@/lib/team/types";
import TeamMemberCard from "@/components/team/TeamCard";

type Props = {
  team: TeamMember[];
  onMemberSelect?: (member: TeamMember) => void;

  // optional: inline editing later
  onPatchMember?: (id: string, patch: Partial<TeamMember>) => void;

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

  const selectionMode = Boolean(onMemberSelect);

  return (
    <div className="pm-card-grid">
      {team.map((m) => {
        const isSelected = selectedMemberId === m.id;

        // Archive mode: link to details page
        // Selection mode: no link (wrapper handles click)
        const titleHref = selectionMode ? null : `/team/${m.id}`;

        return (
          <div
            key={m.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={selectionMode ? 0 : undefined}
            role={selectionMode ? "button" : undefined}
            onClick={selectionMode ? () => onMemberSelect?.(m) : undefined}
            onKeyDown={
              selectionMode
                ? (e) => {
                    if (e.key === "Enter") onMemberSelect?.(m);
                    if (e.key === " ") {
                      e.preventDefault();
                      onMemberSelect?.(m);
                    }
                  }
                : undefined
            }
          >
            <TeamMemberCard
              member={m}
              onPatchMember={onPatchMember}
              titleHref={titleHref}
            />
          </div>
        );
      })}
    </div>
  );
}

