"use client";

import * as React from "react";
import InlineTeamMemberCard from "@/components/team/InlineTeamCard";
import type { TeamMember } from "@/lib/team/types";
import { patchTeamMember } from "@/lib/team/actions";

type Option = { id: string; label: string };

type Props = {
  member: TeamMember;
  departmentOptions: Option[];
  roleOptions: Option[];
};

export default function InlineTeamMemberCardClient({
  member: initialMember,
  departmentOptions,
  roleOptions,
}: Props) {
  const [member, setMember] = React.useState(initialMember);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setMember(initialMember);
  }, [initialMember]);

  function onPatchMember(profileId: string, patch: Partial<TeamMember>) {
    setMember((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      const updated = await patchTeamMember(profileId, patch);
      setMember(updated);
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <InlineTeamMemberCard
        member={member}
        departmentOptions={departmentOptions}
        roleOptions={roleOptions}
        onPatchMember={onPatchMember}
      />
    </div>
  );
}
