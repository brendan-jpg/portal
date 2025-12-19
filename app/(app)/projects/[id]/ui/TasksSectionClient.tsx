"use client";

import * as React from "react";
import TasksList from "@/components/tasks/TasksList";

type Task = {
  id: string;
  completed?: boolean | null;
};

type Option = { id: string; label: string };

type Props = {
  openTasks: Task[];
  closedTasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
};

export default function TasksSectionClient({
  openTasks,
  closedTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
}: Props) {
  const [showClosed, setShowClosed] = React.useState(false);

  const tasks = showClosed ? closedTasks : openTasks;

  return (
    <>
      {/* Header row: Tasks | divider | toggle */}
      <div className="pm-section-label pm-tasks-header">
        <span className="pm-related-section-label__text">Tasks</span>
        <span className="pm-divider" />

        <div
          className={
            showClosed ? "pm-task-status-switch is-closed" : "pm-task-status-switch"
          }
          role="group"
          aria-label="Tasks filter"
        >
          <span
            className={
              !showClosed ? "pm-switch-label is-checked" : "pm-switch-label"
            }
          >
            Open
          </span>

          <button
            type="button"
            className="pm-switch-toggle"
            aria-pressed={showClosed}
            onClick={() => setShowClosed((v) => !v)}
          >
            <span className="pm-switch-knob" />
          </button>

          <span
            className={
              showClosed ? "pm-switch-label is-checked" : "pm-switch-label"
            }
          >
            Closed
          </span>
        </div>
      </div>

      {/* List */}
      <div>
        {tasks.length ? (
          <TasksList
            tasks={tasks as any}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
          />
        ) : (
          <div className="pm-muted">
            No {showClosed ? "closed" : "open"} tasks.
          </div>
        )}
      </div>
    </>
  );
}
