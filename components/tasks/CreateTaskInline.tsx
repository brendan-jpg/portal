"use client";

import * as React from "react";
import InlineTaskCard from "@/components/tasks/InlineTaskCard";

import type { Task } from "@/lib/tasks/types";
import type { CreateTaskInput } from "@/lib/tasks/actions";
import type { Option } from "@/lib/tasks/queries";

function emptyDraft(): Task {
  return {
    id: "draft",
    name: null,
    project_id: null,
    quantity: null,
    due_date: null,
    date_completed: null,
    frequency: null,
    task_type_id: null,
    task_type_custom: null,
    work_completed_links: null,
    description: null,
    completed: false,
    time_hour: null,
    time_minute: null,
    owner_user_id: null,
    completed_by_user_id: null,
    created_at: undefined,
    updated_at: undefined,
    project_name: null,
    task_type_name: null,
  };
}

export default function CreateTaskInline({
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  freqOptions,
  onCreate,
  onCreated,
  onCancel,
}: {
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  freqOptions?: Option[];
  onCreate: (input: CreateTaskInput) => Promise<Task>;
  onCreated?: (task: Task) => void;
  onCancel: () => void; // this is effectively "close panel"
}) {
  const [draft, setDraft] = React.useState<Task>(() => emptyDraft());

  function toCreateInput(t: Task): CreateTaskInput {
    return {
      name: t.name ?? null,
      project_id: t.project_id ?? null,
      quantity: t.quantity ?? null,
      due_date: t.due_date ?? null,
      frequency: t.frequency ?? null,
      task_type_id: t.task_type_id ?? null,
      task_type_custom: t.task_type_custom ?? null,
      description: t.description ?? null,
      work_completed_links: t.work_completed_links ?? null,
      owner_user_id: t.owner_user_id ?? null,
    };
  }

  return (
    <InlineTaskCard
      mode="create"
      task={draft}
      defaultExpanded
      projectOptions={projectOptions}
      ownerOptions={ownerOptions}
      taskTypeOptions={taskTypeOptions}
      freqOptions={freqOptions}
      onDraftChange={(p) => setDraft((cur) => ({ ...cur, ...p }))}
      onCreate={async () => {
        const created = await onCreate(toCreateInput(draft));
        onCreated?.(created);
        setDraft(emptyDraft());
        onCancel(); // close after create
      }}
      /* no onCancel passed down */
    />
  );
}
