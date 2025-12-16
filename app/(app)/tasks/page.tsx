import ArchiveIntro from "@/components/archive/ArchiveIntro";
import TasksList from "@/components/tasks/TasksList";
import { getTasks, getProjectOptions, getOwnerOptions, getTaskTypeOptions } from "@/lib/tasks/queries";

export default async function TasksPage() {
  const [tasks, projectOptions, ownerOptions, taskTypeOptions] = await Promise.all([
    getTasks(),
    getProjectOptions(),
    getOwnerOptions(),
    getTaskTypeOptions(),
  ]);

  return (
    <section className="pm-section" data-entity="task">
      <div className="pm-container">
        <ArchiveIntro entity="task" title="Tasks" />

        <TasksList
          tasks={tasks}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
        />
      </div>
    </section>
  );
}
