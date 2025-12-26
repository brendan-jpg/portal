"use client";

import * as React from "react";
import Link from "next/link";
import type { TeamMember } from "@/lib/team/types";
import Icon from "@/components/ui/icons";


type Props = {
  member: TeamMember;

  // optional (placeholder for later inline editing)
  onPatchMember?: (memberId: string, patch: Partial<TeamMember>) => void;

  titleHref?: string | null;
  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="team" />;
}


function formatMoney(n: number | null | undefined) {
  if (n == null || Number.isNaN(Number(n))) return "";
  return Number(n).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

export default function TeamCard({ member, titleHref, icon }: Props) {
  const href = titleHref ?? member.href ?? null;

  const displayName = member.display_name?.trim() || member.id;

return (
  <div
    className="card team-card"
    data-post={member.id}
  >
    <div className="card__row__1">
      <div className="card__col__1">
        <div className="card__title_icon_wrap">
          <Link
            className="card__icon"
            href={`/team/${member.id}`}
          >
            {icon ?? defaultIcon()}
            <div className="card__title">
              <span className="card__title_kicker">Team member</span>
              <span className="card__title_value">{displayName}</span>
            </div>
          </Link>
        </div>
      </div>


        <div className="card__col__2">
          <div className="field">
            <div className="label">Role</div>
            <div className="input">{member.role_name ?? ""}</div>
          </div>

          <div className="field">
            <div className="label">Department</div>
            <div className="input">{member.department_name ?? ""}</div>
          </div>

          <div className="field">
            <div className="label">Rev share</div>
            <div className="input">
              {member.rev_share == null ? "" : `${member.rev_share}%`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
