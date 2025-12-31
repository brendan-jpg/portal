"use client";

import * as React from "react";
import InlineTaskCard from "@/components/tasks/InlineTaskCard";
import type { Task } from "@/lib/tasks/types";
import type { Option } from "@/lib/tasks/queries";
import type { CreateTaskInput } from "@/lib/tasks/actions";

type Props = {
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];

  // ✅ add this
  roleSlug?: string | null;

  onCreate: (input: CreateTaskInput) => Promise<Task>;
  onCreated?: (task: Task) => void;
  onCancel: () => void;
};

function makeDraftTask(): Task {
  // Minimal draft that satisfies your InlineTaskCard expectations.
  // (Task type has more fields, but these are the ones you use in the card.)
  return {
    id: "draft",

    name: null,
    project_id: null,

    quantity: null,
    due_date: null,
    date_completed: null,
    frequency: "none",

    task_type_id: null,
    task_type_custom: null,

    work_completed_links: null,
    description: null,

    completed: false,

    // ✅ defaults (text columns)
    time_hour: "0",
    time_minute: "0",

    owner_user_id: null,
    completed_by_user_id: null,

    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),

    project_name: null,
    task_type_name: null,
  };
}

export default function CreateTaskInline({
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
  onCreate,
  onCreated,
  onCancel,
}: Props) {
  const [draft, setDraft] = React.useState<Task>(() => makeDraftTask());
  const [err, setErr] = React.useState<string>("");

  function onDraftChange(patch: Partial<Task>) {
    setErr("");
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  async function handleCreate() {
    setErr("");

    try {
      const input: CreateTaskInput = {
        name: draft.name ?? null,
        project_id: draft.project_id ?? null,

        quantity: draft.quantity ?? null,
        due_date: draft.due_date ?? null,
        frequency: draft.frequency ?? null,

        task_type_id: draft.task_type_id ?? null,
        task_type_custom: draft.task_type_custom ?? null,

        description: draft.description ?? null,
        work_completed_links: draft.work_completed_links ?? null,

        owner_user_id: draft.owner_user_id ?? null,

        // ✅ carry through time fields
        time_hour: draft.time_hour ?? "0",
        time_minute: draft.time_minute ?? "0",
      };

      const created = await onCreate(input);
      onCreated?.(created);

      // reset draft after create
      setDraft(makeDraftTask());
    } catch (e: any) {
      setErr(e?.message ?? "Failed to create task.");
    }
  }

  return (
    <div>
      {err ? (
        <div
          className="muted"
          style={{ marginBottom: 10, color: "var(--danger, #c33)" }}
          role="alert"
        >
          {err}
        </div>
      ) : null}

      <InlineTaskCard
        mode="create"
        task={draft}
        projectOptions={projectOptions}
        ownerOptions={ownerOptions}
        taskTypeOptions={taskTypeOptions}
        roleSlug={roleSlug} // ✅ pass through
        onDraftChange={onDraftChange}
        onCreate={handleCreate}
        onCancel={onCancel}
        defaultExpanded
      />
    </div>
  );
}
