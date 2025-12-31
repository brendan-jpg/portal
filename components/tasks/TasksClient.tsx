"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import TaskFilters, {
  type DateSortKey,
  type StatusKey,
} from "@/components/tasks/TaskFilters";
import TasksList from "@/components/tasks/TasksList";
import CreateTaskInline from "@/components/tasks/CreateTaskInline";
import Icon from "@/components/ui/icons";

import type { Task } from "@/lib/tasks/types";
import type { Option } from "@/lib/tasks/queries";
import { createTask } from "@/lib/tasks/actions";

type Props = {
  tasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;
};

export default function TasksClient({
  tasks: initialTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
}: Props) {
  // local list for optimistic create
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks ?? []);
  React.useEffect(() => setTasks(initialTasks ?? []), [initialTasks]);

  // filters
  const [dateSort, setDateSort] = React.useState<DateSortKey>("soonest");
  const [status, setStatus] = React.useState<StatusKey>("open");
  const [projectId, setProjectId] = React.useState("all");
  const [assigneeId, setAssigneeId] = React.useState("all");

  function clearFilters() {
    setDateSort("soonest");
    setStatus("open");
    setProjectId("all");
    setAssigneeId("all");
  }

  const filteredTasks = React.useMemo(() => {
    let list = [...tasks];

    // status
    list = list.filter((t) =>
      status === "open" ? t.completed === false : t.completed === true
    );

    // project
    if (projectId !== "all") {
      list = list.filter(
        (t) => String(t.project_id ?? "") === String(projectId)
      );
    }

    // assignee
    if (assigneeId !== "all") {
      list = list.filter(
        (t) => String(t.owner_user_id ?? "") === String(assigneeId)
      );
    }

    // due-date sort (nulls last)
    list.sort((a, b) => {
      const da = a.due_date ? new Date(a.due_date).getTime() : null;
      const db = b.due_date ? new Date(b.due_date).getTime() : null;

      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;

      return dateSort === "soonest" ? da - db : db - da;
    });

    return list;
  }, [tasks, status, projectId, assigneeId, dateSort]);

  async function handleCreateTask(input: Parameters<typeof createTask>[0]) {
    const created = await createTask({
      ...input,
      // keep DB + UI consistent (text columns)
      time_hour:
        input.time_hour != null && String(input.time_hour).trim() !== ""
          ? String(input.time_hour)
          : "0",
      time_minute:
        input.time_minute != null && String(input.time_minute).trim() !== ""
          ? String(input.time_minute)
          : "0",
    });

    setTasks((prev) => [created, ...prev]);
    return created;
  }

  return (
    <div className="page-grid" data-entity="task">
      {/* MAIN */}
      <div className="page-main">
        <PageIntro
          entity="task"
          left={
            <TaskFilters
              dateSort={dateSort}
              onDateSortChange={setDateSort}
              status={status}
              onStatusChange={setStatus}
              projectId={projectId}
              onProjectChange={setProjectId}
              assigneeId={assigneeId}
              onAssigneeChange={setAssigneeId}
              projectOptions={projectOptions}
              ownerOptions={ownerOptions}
              onClear={clearFilters}
            />
          }
          create={{
            icon: <Icon name="plus" />,
            ariaLabel: "New task",
            panel: ({ close }) => (
              <CreateTaskInline
                projectOptions={projectOptions}
                ownerOptions={ownerOptions}
                taskTypeOptions={taskTypeOptions}
                roleSlug={roleSlug}
                onCreate={async (input) => {
                  const created = await handleCreateTask(input);
                  close();
                  return created;
                }}
                onCreated={() => {}}
                onCancel={close}
              />
            ),
          }}
        />

        <TasksList
          tasks={filteredTasks}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
          roleSlug={roleSlug}
        />
      </div>

      {/* SIDE (intentionally empty / data modules later) */}
      <aside className="page-side" id="tasks-rail" />
    </div>
  );
}
