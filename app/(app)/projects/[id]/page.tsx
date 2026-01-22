// app/(app)/projects/[id]/page.tsx
import { notFound } from "next/navigation";

import EntityPageTabs, { TabSection, EmptyState } from "@/components/ui/EntityPageTabs";
import ProjectPageClient from "@/components/projects/ProjectPageClient";

import {
  getProjectById,
  getCompanyOptions,
  getServiceCategoryOptions,
} from "@/lib/projects/queries";

import { getCompanyById } from "@/lib/companies/queries";

import {
  getTasksByProjectId,
  getProjectOptions,
  getOwnerOptions,
  getTaskTypeOptions,
  getSectionsByProjectId,
  getTaskGroupOptions,
} from "@/lib/tasks/queries";

import {
  getDeliverablesByProjectId,
  getDeliverableGroupsByProjectId,
} from "@/lib/deliverables/queries";

import { getLatestCycleForProject, getReportVideoUrlForCycle } from "@/lib/cycles/queries";
import { getViewerContext } from "@/lib/auth/getViewerContext";

import { getCompletedTaskLinksForCycle } from "@/lib/tasks/work-completed/queries";
import { getCycleAssignedTaskLinks } from "@/lib/tasks/deliverables/cycle-links/queries";

export default async function ProjectIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = await params;

  const viewer = await getViewerContext();

  const project = await getProjectById(projectId);
  if (!project) return notFound();

  const companyOptions = await getCompanyOptions();
  const serviceCategoryOptions = await getServiceCategoryOptions();

  // Company
  const company = project.company_id
    ? await getCompanyById(project.company_id)
    : null;

  // Tasks
  const tasksRes: any = await getTasksByProjectId(projectId);

  const allTasks =
    Array.isArray(tasksRes)
      ? tasksRes
      : Array.isArray(tasksRes?.tasks)
      ? tasksRes.tasks
      : Array.isArray(tasksRes?.openTasks) || Array.isArray(tasksRes?.closedTasks)
      ? [...(tasksRes.openTasks ?? []), ...(tasksRes.closedTasks ?? [])]
      : [];

  const openTasks = allTasks.filter((t: any) => !Boolean(t?.completed));
  const closedTasks = allTasks.filter((t: any) => Boolean(t?.completed));

  const sections = await getSectionsByProjectId(projectId);
  const projectOptions = await getProjectOptions();
  const ownerOptions = await getOwnerOptions();

  const taskTypeOptions = await getTaskTypeOptions();
  const taskGroupOptions = await getTaskGroupOptions();

  // Deliverables
  const deliverables = await getDeliverablesByProjectId(projectId);
  const deliverableGroups = await getDeliverableGroupsByProjectId(projectId);

  // Cycle
  const latestCycle = await getLatestCycleForProject(projectId);
  const currentVideoUrl = latestCycle
    ? await getReportVideoUrlForCycle(latestCycle.id)
    : null;

  // Completed task links + assignments
  const completedTaskLinks = latestCycle?.id
    ? await getCompletedTaskLinksForCycle({ projectId, cycleId: latestCycle.id })
    : [];

  const assignedTaskLinks = latestCycle?.id
    ? await getCycleAssignedTaskLinks({ cycleId: latestCycle.id })
    : [];

  return (
    <ProjectPageClient
      project={project}
      company={company}
      companyOptions={companyOptions}
      serviceCategoryOptions={serviceCategoryOptions}
      openTasks={openTasks}
      closedTasks={closedTasks}
      sections={sections}
      projectOptions={projectOptions}
      ownerOptions={ownerOptions}
      taskTypeOptions={taskTypeOptions}
      taskGroupOptions={taskGroupOptions}
      deliverables={deliverables ?? []}
      deliverableGroups={deliverableGroups ?? []}
      latestCycle={latestCycle ?? null}
      currentVideoUrl={currentVideoUrl}
      completedTaskLinks={completedTaskLinks}
      assignedTaskLinks={assignedTaskLinks}
      roleSlug={viewer?.roleSlug ?? null}
    />
  );
}