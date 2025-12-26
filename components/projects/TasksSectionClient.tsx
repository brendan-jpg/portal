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
      <div className="tasks-header" data-entity="task">
        <span className="related-section-label__text">Tasks</span>
        <span className="divider" />

        <div
          className={
            showClosed ? "task-status-switch is-closed" : "task-status-switch"
          }
          role="group"
          aria-label="Tasks filter"
        >
          <span
            className={
              !showClosed ? "switch-label is-checked" : "switch-label"
            }
          >
            Open
          </span>

          <button
            type="button"
            className="switch-toggle"
            aria-pressed={showClosed}
            onClick={() => setShowClosed((v) => !v)}
          >
            <span className="switch-knob" />
          </button>

          <span
            className={
              showClosed ? "switch-label is-checked" : "switch-label"
            }
          >
            Closed
          </span>
        </div>
      </div>

      {/* List */}
      <div data-entity="task">
        {tasks.length ? (
          <TasksList
            tasks={tasks as any}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
          />
        ) : (
          <div className="muted">
            No {showClosed ? "closed" : "open"} tasks.
          </div>
        )}
      </div>
    </>
  );
}
