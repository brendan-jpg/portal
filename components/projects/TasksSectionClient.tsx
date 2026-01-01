"use client";

import * as React from "react";
import TasksList from "@/components/tasks/TasksList";
import Switch from "@/components/ui/Switch";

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
          />
        ) : (
          <div className="muted">No {showClosed ? "closed" : "open"} tasks.</div>
        )}
      </div>
    </>
  );
}
