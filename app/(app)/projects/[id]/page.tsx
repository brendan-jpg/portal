import { notFound } from "next/navigation";

import ProjectTasksPageClient from "@/components/projects/ProjectTasksPageClient";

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
  getSectionsByProjectId,
  getTaskGroupOptions,
} from "@/lib/tasks/queries";

import {
  getDeliverablesByProjectId,
  getDeliverableGroupsByProjectId,
} from "@/lib/deliverables/queries";

import { getLatestCycleForProject, getReportVideoUrlForCycle } from "@/lib/cycles/queries";
import { getViewerContext } from "@/lib/auth/getViewerContext";

// ✅ NEW: cycle work-completed link candidates + assignments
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

  // tasks (existing)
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

  // ✅ options (existing global taxonomy)
  const taskTypeOptions = await getTaskTypeOptions(); // label must already be task_types.name
  const taskGroupOptions = await getTaskGroupOptions(); // ✅ ALL groups, used for picker labels

  // deliverables (items)
  const deliverables = await getDeliverablesByProjectId(projectId);

  // ✅ deliverables builder groups (persisted)
  const deliverableGroups = await getDeliverableGroupsByProjectId(projectId);

  // cycle
  const latestCycle = await getLatestCycleForProject(projectId);
  const currentVideoUrl = latestCycle ? await getReportVideoUrlForCycle(latestCycle.id) : null;

  // ✅ NEW: completed task link groups + existing assignments for this cycle
  const completedTaskLinks = latestCycle?.id
    ? await getCompletedTaskLinksForCycle({ projectId, cycleId: latestCycle.id })
    : [];

  const assignedTaskLinks = latestCycle?.id
    ? await getCycleAssignedTaskLinks({ cycleId: latestCycle.id })
    : [];

  return (
    <ProjectTasksPageClient
      project={project}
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
      roleSlug={viewer?.roleSlug ?? null}
      latestCycle={latestCycle ?? null}
      currentVideoUrl={currentVideoUrl}

      // ✅ NEW PROPS
      completedTaskLinks={completedTaskLinks}
      assignedTaskLinks={assignedTaskLinks}
    />
  );
}
