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

  // ✅ local-only credentials (NOT part of TeamMember)
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const [error, setError] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  function onDraftChange(patch: Partial<TeamMember>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function resetDraft() {
    setDraft(EMPTY_DRAFT);
    setEmail("");
    setPassword("");
    setError("");
  }

  function onCreate() {
    const payload: CreateTeamMemberInput = {
      email: email.trim(),
      password,

      // profile fields
      display_name: (draft.display_name ?? "").trim() || null,
      department_id: draft.department_id ?? null,
      role_id: draft.role_id ?? null,
      wage: draft.wage ?? null,
      salary: draft.salary ?? null,
      rev_share: draft.rev_share ?? null,
      email_confirm: true
    };

    // ✅ new requirements
    if (!payload.email) {
      setError("Email is required.");
      return;
    }
    if (!payload.password || payload.password.length < 8) {
      setError("Password must be at least 8 characters.");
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
    <div className={isPending ? "is-saving" : undefined}>
      {error ? (
        <div className="muted" style={{ marginBottom: 12 }}>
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
  email={email}
  password={password}
  onEmailChange={setEmail}
  onPasswordChange={setPassword}
  isPending={isPending}
/>
    </div>
  );
}
