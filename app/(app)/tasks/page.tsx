// app/(app)/tasks/page.tsx

import TasksClient from "@/components/tasks/TasksClient";
import {
  getTasks,
  getProjectOptions,
  getOwnerOptions,
  getTaskTypeOptions,
} from "@/lib/tasks/queries";
import { getCurrentRoleSlug } from "@/lib/auth/getCurrentRoleSlug";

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
    <div className="pm-page-grid" data-entity="task">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <TasksClient
          tasks={tasks}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
          roleSlug={roleSlug}
        />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
