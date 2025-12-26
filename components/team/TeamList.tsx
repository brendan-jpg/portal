"use client";

import * as React from "react";
import type { TeamMember } from "@/lib/team/types";
import TeamMemberCard from "@/components/team/TeamCard";

type Props = {
  team: TeamMember[];
  onPatchMember?: (id: string, patch: Partial<TeamMember>) => void;
};

export default function TeamList({ team, onPatchMember }: Props) {
  if (!team.length) return <div className="muted">No team members yet.</div>;

  return (
    <div className="card-grid">
      {team.map((m) => (
        <div key={m.id} className="card-wrap">
          <TeamMemberCard
            member={m}
            onPatchMember={onPatchMember}
            titleHref={`/team/${m.id}`}
          />
        </div>
      ))}
    </div>
  );
}
