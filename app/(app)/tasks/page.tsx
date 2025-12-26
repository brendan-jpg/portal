// app/(app)/tasks/page.tsx
import TasksClient from "@/components/tasks/TasksClient";
import {
  getTasks,
  getProjectOptions,
  getOwnerOptions,
  getTaskTypeOptions,
} from "@/lib/tasks/queries";
import { getCurrentRoleSlug } from "@/lib/auth/getCurrentRoleSlug";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const [tasks, projectOptions, ownerOptions, taskTypeOptions, roleSlug] =
    await Promise.all([
      getTasks(),
      getProjectOptions(),
      getOwnerOptions(),
      getTaskTypeOptions(),
      getCurrentRoleSlug(),
    ]);

  return (
    <TasksClient
      tasks={tasks}
      projectOptions={projectOptions}
      ownerOptions={ownerOptions}
      taskTypeOptions={taskTypeOptions}
      roleSlug={roleSlug}
    />
  );
}
