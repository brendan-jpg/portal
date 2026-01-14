// Update your /app/tasks/page.tsx to use getTaskSections():

import { getTasks, getTaskSections, getProjectOptions, getOwnerOptions, getTaskTypeOptions } from "@/lib/tasks/queries";
import TasksClient from "@/components/tasks/TasksClient";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const viewer = await getViewerContext();
  if (!viewer) redirect("/login");

  const [tasks, sections, projectOptions, ownerOptions, taskTypeOptions] = await Promise.all([
    getTasks(),
    getTaskSections(), // ✅ Use getTaskSections() for /tasks page
    getProjectOptions(),
    getOwnerOptions(),
    getTaskTypeOptions(),
  ]);

  return (
    <TasksClient
      tasks={tasks}
      sections={sections}
      projectOptions={projectOptions}
      ownerOptions={ownerOptions}
      taskTypeOptions={taskTypeOptions}
      roleSlug={viewer.roleSlug}
    />
  );
}