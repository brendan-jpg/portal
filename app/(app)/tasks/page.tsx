// app/(app)/tasks/page.tsx
import TasksClient from "@/components/tasks/TasksClient";
import {
  getTasks,
  getProjectOptions,
  getOwnerOptions,
  getTaskTypeOptions,
} from "@/lib/tasks/queries";

export default async function TasksPage() {
  const [tasks, projectOptions, ownerOptions, taskTypeOptions] = await Promise.all([
    getTasks(), // no filters (like revenue)
    getProjectOptions(),
    getOwnerOptions(),
    getTaskTypeOptions(),
  ]);

  return (
    <section className="pm-section" data-entity="task">
      <div className="pm-container">
        <TasksClient
          tasks={tasks}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
        />
      </div>
    </section>
  );
}
