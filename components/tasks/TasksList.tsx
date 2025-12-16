"use client";

import * as React from "react";
import type { Task } from "@/lib/tasks/types";
import TaskCard from "@/components/tasks/TaskCard";

type Props = {
  tasks: Task[];
  onTaskSelect?: (task: Task) => void;

  // placeholder for later inline editing
  onPatchTask?: (taskId: string, patch: Partial<Task>) => void;

  selectedTaskId?: string | null;
};

export default function TasksList({
  tasks,
  onTaskSelect,
  onPatchTask,
  selectedTaskId,
}: Props) {
  if (!tasks.length) return <div className="pm-muted">No tasks yet.</div>;

  return (
    <div className="pm-card-grid">
      {tasks.map((t) => {
        const isSelected = selectedTaskId === t.id;

        return (
          <div
            key={t.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={onTaskSelect ? 0 : undefined}
            role={onTaskSelect ? "button" : undefined}
            onClick={onTaskSelect ? () => onTaskSelect(t) : undefined}
            onKeyDown={
              onTaskSelect
                ? (e) => {
                    if (e.key === "Enter") onTaskSelect(t);
                    if (e.key === " ") {
                      e.preventDefault();
                      onTaskSelect(t);
                    }
                  }
                : undefined
            }
          >
            <TaskCard task={t} onPatchTask={onPatchTask} titleHref={null} />
          </div>
        );
      })}
    </div>
  );
}
