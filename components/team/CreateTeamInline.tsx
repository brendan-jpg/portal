"use client";

import * as React from "react";
import InlineTeamCard, {
  type DepartmentOption,
  type RoleOption,
} from "@/components/team/InlineTeamCard";
import type { TeamMember } from "@/lib/team/types";
import { createTeamMember, type CreateTeamMemberInput } from "@/lib/team/actions";

type Props = {
  departmentOptions: DepartmentOption[];
  roleOptions: RoleOption[];
  onCreated: (created: TeamMember) => void;
  onClose: () => void;
};

const EMPTY_DRAFT: TeamMember = {
  id: "draft",
  auth_user_id: null,
  display_name: null,
  department_id: null,
  role_id: null,
  wage: null,
  salary: null,
  rev_share: null,
};

export default function CreateTeamInline({
  departmentOptions,
  roleOptions,
  onCreated,
  onClose,
}: Props) {
  const [draft, setDraft] = React.useState<TeamMember>(EMPTY_DRAFT);
  const [error, setError] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  function onDraftChange(patch: Partial<TeamMember>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function resetDraft() {
    setDraft(EMPTY_DRAFT);
    setError("");
  }

  function onCreate() {
    const payload: CreateTeamMemberInput = {
      auth_user_id: draft.auth_user_id ?? null,
      display_name: (draft.display_name ?? "").trim() || null,
      department_id: draft.department_id ?? null,
      role_id: draft.role_id ?? null,
      wage: draft.wage ?? null,
      salary: draft.salary ?? null,
      rev_share: draft.rev_share ?? null,
    };

    // Require something meaningful
    if (!payload.display_name && !payload.auth_user_id) {
      setError("Add a display name (or auth user id) to create a team member.");
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        const created = await createTeamMember(payload);
        onCreated(created);
        resetDraft();
        onClose();
      } catch (e: any) {
        setError(e?.message ?? "Failed to create team member.");
      }
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      {error ? (
        <div className="pm-muted" style={{ marginBottom: 12 }}>
          {error}
        </div>
      ) : null}

      <InlineTeamCard
        member={draft}
        departmentOptions={departmentOptions}
        roleOptions={roleOptions}
        mode="create"
        onDraftChange={onDraftChange}
        onCreate={onCreate}
      />
    </div>
  );
}
