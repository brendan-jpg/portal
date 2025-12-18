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
};

export default function TasksList({
  tasks: incomingTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
}: Props) {
  const [tasks, setTasks] = React.useState<Task[]>(incomingTasks);
  const [isPending, startTransition] = React.useTransition();

  // ✅ CRITICAL: keep local optimistic state in sync when filters change
  React.useEffect(() => {
    setTasks(incomingTasks);
  }, [incomingTasks]);

  function onPatchTask(taskId: string, patch: Partial<Task>) {
    // optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t))
    );

    startTransition(async () => {
      const updated = await patchTask(taskId, patch);
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t))
      );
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
            onPatchTask={onPatchTask}
          />
        ))}
      </div>
    </div>
  );
}
