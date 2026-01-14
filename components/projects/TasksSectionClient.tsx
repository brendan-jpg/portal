"use client";

import * as React from "react";
import TasksList from "@/components/tasks/TasksList";
import Switch from "@/components/ui/Switch";
import type { Task } from "@/lib/tasks/types";

type Option = { id: string; label: string };

type Props = {
  openTasks: Task[];
  closedTasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  
  // Task selection props
  selectedTaskId?: string | null;
  onSelectTask?: (taskId: string) => void;
  onPatchTask?: (taskId: string, patch: Partial<Task>) => void;
};

export default function TasksSectionClient({
  openTasks,
  closedTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  selectedTaskId,
  onSelectTask,
  onPatchTask,
}: Props) {
  const [showClosed, setShowClosed] = React.useState(false);

  const tasks = showClosed ? closedTasks : openTasks;

  // Default no-op handlers if not provided
  const handleSelectTask = onSelectTask || (() => {});
  const handlePatchTask = onPatchTask || (() => {});

  return (
    <>
      {/* Header row: Tasks | divider | toggle */}
      <div className="tasks-header" data-entity="task">
        <span className="related-section-label__text">Tasks</span>
        <span className="divider" />

        <Switch
          value={showClosed}
          onChange={setShowClosed}
          leftLabel="Open"
          rightLabel="Closed"
          ariaLabel="Tasks filter"
        />
      </div>

      {/* List */}
      <div data-entity="task">
        {tasks.length ? (
          <TasksList
            tasks={tasks as any}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            selectedTaskId={selectedTaskId}
            onSelectTask={handleSelectTask}
            onPatchTask={handlePatchTask}
          />
        ) : (
          <div className="muted">No {showClosed ? "closed" : "open"} tasks.</div>
        )}
      </div>
    </>
  );
}