"use client";

import * as React from "react";
import type { Task } from "@/lib/tasks/types";
import InlineTaskCard from "@/components/tasks/InlineTaskCard";
import { patchTask } from "@/lib/tasks/actions";

type Option = { id: string; label: string };

type Props = {
  tasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;
};

export default function TasksList({
  tasks: incomingTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
}: Props) {
  const [tasks, setTasks] = React.useState<Task[]>(incomingTasks);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setTasks(incomingTasks);
  }, [incomingTasks]);

  function onPatchTask(taskId: string, patch: Partial<Task>) {
    let snapshot: Task | undefined;

    // optimistic update + capture snapshot from the most current state
    setTasks((prev) => {
      snapshot = prev.find((t) => t.id === taskId);
      return prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
    });

    startTransition(async () => {
      try {
        const updated = await patchTask(taskId, patch);
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t))
        );
      } catch (err: any) {
        // rollback on error
        if (snapshot) {
          setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? snapshot! : t))
          );
        }
        alert(err?.message ?? "Failed to save task.");
      }
    });
  }

  if (!tasks.length) return <div className="pm-muted">No tasks yet.</div>;

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <div className="pm-stack">
        {tasks.map((t) => (
          <InlineTaskCard
            key={t.id}
            task={t}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            onPatchTask={onPatchTask}
          />
        ))}
      </div>
    </div>
  );
}
