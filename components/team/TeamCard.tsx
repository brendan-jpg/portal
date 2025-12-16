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
    <div className="pm-card pm-team-card pm-inline-editor" data-post={member.id}>
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            {href ? (
              <Link className="pm-card__icon" href={href}>
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Team member</span>
                  <span className="pm-card__title_value">{displayName}</span>
                </div>
              </Link>
            ) : (
              <div className="pm-card__icon">
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Team member</span>
                  <span className="pm-card__title_value">{displayName}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pm-card__col__2">
          <div className="pm-field">
            <div className="pm-label">Role</div>
            <div className="pm-input">{member.role_name ?? ""}</div>
          </div>

          <div className="pm-field">
            <div className="pm-label">Department</div>
            <div className="pm-input">{member.department_name ?? ""}</div>
          </div>

          <div className="pm-field">
            <div className="pm-label">Rev share</div>
            <div className="pm-input">
              {member.rev_share == null ? "" : `${member.rev_share}%`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
