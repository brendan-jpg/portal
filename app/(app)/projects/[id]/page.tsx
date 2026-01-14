import { notFound } from "next/navigation";

import InlineProjectCardClient from "../../../../components/projects/InlineProjectCardClient";
import ReportPdfUpload from "@/components/reports/ReportPdfUpload";
import ReportVideoUpload from "@/components/reports/ReportVideoUpload";
import GenerateReportPdfButton from "@/components/reports/GenerateReportPdfButton";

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
} from "@/lib/tasks/queries";

import ProjectTasksPageClient from "../../../../components/projects/ProjectTasksPageClient";
import { supabaseServer } from "@/lib/supabase/server";
import { getViewerContext } from "@/lib/auth/getViewerContext";

type Props = { params: Promise<{ id?: string }> };

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  if (!id || id === "undefined") notFound();

  const viewer = await getViewerContext();

  const [
    project,
    companyOptions,
    serviceCategoryOptions,
    tasks,
    sections,
    projectOptions,
    ownerOptions,
    taskTypeOptions,
  ] = await Promise.all([
    getProjectById(id),
    getCompanyOptions(),
    getServiceCategoryOptions(),
    getTasksByProjectId(id),
    getSectionsByProjectId(id),
    getProjectOptions(),
    getOwnerOptions(),
    getTaskTypeOptions(),
  ]);

  // ✅ Fetch the latest cycle AND its current video URL
  const supabase = await supabaseServer();
  const { data: latestCycle } = await supabase
    .from("project_cycles")
    .select(`
      id,
      company_id,
      project_id,
      cycle_index,
      report:reports!cycle_id (
        video_url
      )
    `)
    .eq("project_id", id)
    .order("cycle_index", { ascending: false })
    .limit(1)
    .single();

  // Extract current video URL from the joined report data
  const currentVideoUrl = (latestCycle as any)?.report?.video_url ?? null;

  const openTasks = tasks.filter((t) => !t.completed);
  const closedTasks = tasks.filter((t) => Boolean(t.completed));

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
      roleSlug={viewer?.roleSlug ?? null}
      latestCycle={latestCycle}
      currentVideoUrl={currentVideoUrl}
    />
  );
}