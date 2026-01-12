import TasksClient from "@/components/tasks/TasksClient";

import {
  getTasks,
  getTaskSections,
  getProjectOptions,
  getOwnerOptions,
  getTaskTypeOptions,
} from "@/lib/tasks/queries";
import { getCurrentRoleSlug } from "@/lib/auth/getCurrentRoleSlug";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const [
    tasks,
    sections,
    projectOptions,
    ownerOptions,
    taskTypeOptions,
    roleSlug,
  ] = await Promise.all([
    getTasks(),
    getTaskSections(), // ✅ global sections for /tasks
    // OR: getTaskSections({ projectId: null, includeGlobal: true })
    getProjectOptions(),
    getOwnerOptions(),
    getTaskTypeOptions(),
    getCurrentRoleSlug(),
  ]);

  return (
    <TasksClient
      tasks={tasks}
      sections={sections}
      projectOptions={projectOptions}
      ownerOptions={ownerOptions}
      taskTypeOptions={taskTypeOptions}
      roleSlug={roleSlug}
    />
  );
}
