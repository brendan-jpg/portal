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

  // optional: click handler (no selection state)
  onSelectTask?: (taskId: string) => void;
};

export default function TasksList({
  tasks: incomingTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
  onSelectTask,
}: Props) {
  const [tasks, setTasks] = React.useState<Task[]>(incomingTasks);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setTasks(incomingTasks);
  }, [incomingTasks]);

  function onPatchTask(taskId: string, patch: Partial<Task>) {
    let snapshot: Task | undefined;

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
        if (snapshot) {
          setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? snapshot! : t))
          );
        }
        alert(err?.message ?? "Failed to save task.");
      }
    });
  }

  if (!tasks.length) return <div className="muted">No tasks yet.</div>;

  return (
    <div className={isPending ? "is-saving" : undefined}>
      <div className="card-grid">
        {tasks.map((t) => (
          <div
            key={t.id}
            className="task-row"
            onClick={() => onSelectTask?.(t.id)}
            role={onSelectTask ? "button" : undefined}
            tabIndex={onSelectTask ? 0 : undefined}
            onKeyDown={
              onSelectTask
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ")
                      onSelectTask(t.id);
                  }
                : undefined
            }
          >
            <InlineTaskCard
              task={t}
              projectOptions={projectOptions}
              ownerOptions={ownerOptions}
              taskTypeOptions={taskTypeOptions}
              roleSlug={roleSlug}
              onPatchTask={onPatchTask}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
