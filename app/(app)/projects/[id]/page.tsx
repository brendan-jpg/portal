import { notFound } from "next/navigation";

import ToolbarTitleInjector from "@/components/toolbar/left/ToolbarTitleInjector";

import InlineProjectCardClient from "../../../../components/projects/InlineProjectCardClient";

import {
  getProjectById,
  getCompanyOptions,
  getServiceCategoryOptions,
} from "@/lib/projects/queries";

import {
  getTasksByProjectId,
  getProjectOptions,
  getOwnerOptions,
  getTaskTypeOptions,
} from "@/lib/tasks/queries";

import TasksSectionClient from "../../../../components/projects/TasksSectionClient";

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
      <ToolbarTitleInjector entity="project" title={project.name ?? "Project"} />

      <div className="page-grid" data-entity="project" data-id={id}>
        {/* LEFT (2/3): existing project page content */}
        <div className="page-main">
          <InlineProjectCardClient
            project={project}
            companyOptions={companyOptions}
            serviceCategoryOptions={serviceCategoryOptions}
          />

          <TasksSectionClient
            openTasks={openTasks}
            closedTasks={closedTasks}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
          />
        </div>

        {/* RIGHT (1/3): module slot — you decide later */}
        <aside className="page-side" id="project-rail"></aside>
      </div>
    </>
  );
}
