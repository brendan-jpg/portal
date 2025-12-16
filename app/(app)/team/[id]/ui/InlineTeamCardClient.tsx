"use client";

import * as React from "react";
import InlineTeamMemberCard from "@/components/team/InlineTeamCard";
import type { TeamMember } from "@/lib/team/types";
import { patchTeamMember } from "@/lib/team/actions";

type Props = {
  member: TeamMember;
};

export default function InlineTeamMemberCardClient({ member: initialMember }: Props) {
  const [member, setMember] = React.useState(initialMember);
  const [isPending, startTransition] = React.useTransition();

  function onPatchMember(id: string, patch: Partial<TeamMember>) {
    setMember((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      const updated = await patchTeamMember(id, patch);
      setMember(updated);
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <InlineTeamMemberCard member={member} onPatchMember={onPatchMember} />
    </div>
  );
}
