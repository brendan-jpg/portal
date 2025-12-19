import { notFound } from "next/navigation";
import SingleIntro from "@/components/single/SingleIntro";

import InlineProjectCardClient from "./ui/InlineProjectCardClient";

import { getProjectById, getCompanyOptions, getServiceCategoryOptions } from "@/lib/projects/queries";
import { getTasksByProjectId } from "@/lib/tasks/queries";

import { getProjectOptions, getOwnerOptions, getTaskTypeOptions } from "@/lib/tasks/queries";
import TasksList from "@/components/tasks/TasksList";
import TasksSectionClient from "./ui/TasksSectionClient";


type Props = { params: Promise<{ id?: string }> };

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  if (!id || id === "undefined") notFound();

  const [
    project,
    companyOptions,
    serviceCategoryOptions,

    tasks,
    projectOptions,
    ownerOptions,
    taskTypeOptions,
  ] = await Promise.all([
    getProjectById(id),
    getCompanyOptions(),
    getServiceCategoryOptions(),

    getTasksByProjectId(id),
    getProjectOptions(),
    getOwnerOptions(),
    getTaskTypeOptions(),
  ]);

  const openTasks = tasks.filter((t) => !t.completed);
  const closedTasks = tasks.filter((t) => Boolean(t.completed));

  return (
    <>
      {/* PROJECT */}
      <section className="pm-section" data-entity="project" data-id={id}>
        <div className="pm-container">
          <SingleIntro entity="project" title={project.name} subtitle="Project details" />

          <InlineProjectCardClient
            project={project}
            companyOptions={companyOptions}
            serviceCategoryOptions={serviceCategoryOptions}
          />
        </div>
      </section>

      {/* TASKS */}
      {/* TASKS */}
<section className="pm-section" data-entity="task" data-scope="project">
  <div className="pm-container">
    <TasksSectionClient
      openTasks={openTasks}
      closedTasks={closedTasks}
      projectOptions={projectOptions}
      ownerOptions={ownerOptions}
      taskTypeOptions={taskTypeOptions}
    />
  </div>
</section>

    </>
  );
}
