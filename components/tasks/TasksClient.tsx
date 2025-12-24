"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import TaskFilters from "@/components/tasks/TaskFilters";
import TasksList from "@/components/tasks/TasksList";
import CreateTaskInline from "@/components/tasks/CreateTaskInline";
import Icon from "@/components/ui/icons";

import type { Task } from "@/lib/tasks/types";
import type { Option } from "@/lib/tasks/queries";
import type { DateSortKey, StatusKey } from "@/components/tasks/TaskFilters";
import { createTask } from "@/lib/tasks/actions";

type Props = {
  tasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[]; // TasksList still needs it
  roleSlug?: string | null;
};

export default function TasksClient({
  tasks: initialTasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
}: Props) {
  // keep local list so we can prepend created tasks instantly
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks ?? []);

  React.useEffect(() => {
    setTasks(initialTasks ?? []);
  }, [initialTasks]);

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
    let list = [...(tasks ?? [])];

    // Status (strict boolean)
    list = list.filter((t) =>
      status === "open" ? t.completed === false : t.completed === true
    );

    // Project
    if (projectId !== "all") {
      list = list.filter((t) => String(t.project_id ?? "") === String(projectId));
    }

    // Assignee
    if (assigneeId !== "all") {
      list = list.filter((t) => String(t.owner_user_id ?? "") === String(assigneeId));
    }

    // Due-date sort (nulls last)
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

  return (
    <>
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
        showNewButton={false}
        create={{
          label: "New task",
          icon: <Icon name="plus" />,
          ariaLabel: "Create new task",
          panel: ({ close }) => (
            <CreateTaskInline
              projectOptions={projectOptions}
              ownerOptions={ownerOptions}
              taskTypeOptions={taskTypeOptions}
              onCreate={createTask}
              onCreated={(created) => {
                // prepend newest task
                setTasks((prev) => [created, ...prev]);
                close();
              }}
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
    </>
  );
}
