"use client";

import * as React from "react";
import InlineProjectCard from "@/components/projects/InlineProjectCard";
import type { Project } from "@/lib/projects/types";
import { createProject, type CreateProjectInput } from "@/lib/projects/actions";

type Option = { id: string; label: string };

type Props = {
  companyOptions: Option[];
  serviceCategoryOptions: Option[];
  onCreated: (created: Project) => void;
  onClose: () => void;
};

const EMPTY_DRAFT: Project = {
  id: "draft",
  name: "Project",
  company_id: null,
  company_name: null,
  service_category_id: null,
  service_category_name: null,
  start_date: null,
  budget: null,
  team_user_ids: [],
};

function emptyToNull(v: unknown) {
  if (v == null) return null;
  if (typeof v === "string") {
    const t = v.trim();
    return t ? t : null;
  }
  return v as any;
}

export default function CreateProjectInline({
  companyOptions,
  serviceCategoryOptions,
  onCreated,
  onClose,
}: Props) {
  const [draft, setDraft] = React.useState<Project>(EMPTY_DRAFT);
  const [error, setError] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  function onDraftChange(patch: Partial<Project>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function resetDraft() {
    setDraft(EMPTY_DRAFT);
    setError("");
  }

  // If you ever close from inside this component
  function handleClose() {
    resetDraft();
    onClose();
  }

  function onCreate() {
    const payload: CreateProjectInput = {
      company_id: emptyToNull(draft.company_id),
      service_category_id: emptyToNull(draft.service_category_id),
      start_date: emptyToNull(draft.start_date),
      budget: emptyToNull(draft.budget),
    };

    setError("");

    startTransition(async () => {
      try {
        const created = await createProject(payload);
        onCreated(created);
        resetDraft();
        onClose();
      } catch (e: any) {
        setError(e?.message ?? "Failed to create project.");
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

      <InlineProjectCard
        project={draft}
        companyOptions={companyOptions}
        serviceCategoryOptions={serviceCategoryOptions}
        mode="create"
        onDraftChange={onDraftChange}
        onCreate={onCreate}
        /* no onCancel anymore */
      />
    </div>
  );
}
