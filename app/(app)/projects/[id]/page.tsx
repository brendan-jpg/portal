import { notFound } from "next/navigation";
import SingleIntro from "@/components/single/SingleIntro";

import InlineProjectCardClient from "./ui/InlineProjectCardClient";

import { getProjectById, getCompanyOptions, getServiceCategoryOptions } from "@/lib/projects/queries";
import { getTasksByProjectId } from "@/lib/tasks/queries";

import { getProjectOptions, getOwnerOptions, getTaskTypeOptions } from "@/lib/tasks/queries";
import TasksList from "@/components/tasks/TasksList";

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
      <section className="pm-section" data-entity="task" data-scope="project">
        <div className="pm-container">
          <div className="pm-section-label">
            <span className="pm-related-section-label__text">Tasks</span>
            <span className="pm-divider" />
          </div>

          {/* Open */}
          <div style={{ marginTop: "var(--pm-gap-l)" }}>
            <div className="pm-section-label">
              <span className="pm-section-label__text">Open</span>
              <span className="pm-divider" />
            </div>

            {openTasks.length ? (
              <TasksList
                tasks={openTasks}
                projectOptions={projectOptions}
                ownerOptions={ownerOptions}
                taskTypeOptions={taskTypeOptions}
              />
            ) : (
              <div className="pm-muted">No open tasks.</div>
            )}
          </div>

          {/* Completed */}
          <div style={{ marginTop: "var(--pm-sec-pad)" }}>
            <div className="pm-section-label">
              <span className="pm-section-label__text">Completed</span>
              <span className="pm-divider" />
            </div>

            {closedTasks.length ? (
              <TasksList
                tasks={closedTasks}
                projectOptions={projectOptions}
                ownerOptions={ownerOptions}
                taskTypeOptions={taskTypeOptions}
              />
            ) : (
              <div className="pm-muted">No completed tasks.</div>
            )}
          </div>
        </div>
      </section>

      {/* PROJECT DATA (placeholder) */}
      <section className="pm-section" data-entity="project" data-scope="project">
        <div className="pm-container">
          <div className="pm-section-label">
            <span className="pm-related-section-label__text">Project data</span>
            <span className="pm-divider" />
          </div>

          <div className="pm-muted" style={{ marginTop: "var(--pm-gap-l)" }}>
            Coming soon.
          </div>
        </div>
      </section>
    </>
  );
}
