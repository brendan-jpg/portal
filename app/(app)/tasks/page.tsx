import ArchiveIntro from "@/components/archive/ArchiveIntro";
import TasksList from "@/components/tasks/TasksList";
import { getTasks } from "@/lib/tasks/queries";

export default async function TasksPage() {
  const tasks = await getTasks();

  return (
    <section className="pm-section" data-entity="task">
      <div className="pm-container">
        <ArchiveIntro entity="task" title="Tasks" />

        <TasksList tasks={tasks} />
      </div>
    </section>
  );
}
