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
} from "@/lib/tasks/queries";

import TasksSectionClient from "../../../../components/projects/TasksSectionClient";
import { supabaseServer } from "@/lib/supabase/server";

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
    <>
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

        {/* RIGHT (1/3): Report uploads */}
        <aside className="page-side" id="project-rail">
          {latestCycle ? (
            <div className="module-card" data-entity="base">
              <div className="module-card__top">
                <div className="module-card__title">Month {latestCycle.cycle_index}</div>
                <div className="module-card__kicker">Report Assets</div>
              </div>
              <div className="module-card__body">
<div style={{ marginTop: 20 }}>
  <GenerateReportPdfButton cycleId={latestCycle.id} />
</div>

<div style={{ marginTop: 20 }}>
  <ReportPdfUpload
    companyId={latestCycle.company_id}
    projectId={latestCycle.project_id}
    cycleId={latestCycle.id}
  />
</div>

                <div className="module-card__body">                  
                  <ReportVideoUpload
                  companyId={latestCycle.company_id}
                  projectId={latestCycle.project_id}
                  cycleId={latestCycle.id}
                  currentVideoUrl={currentVideoUrl}
                />
                </div>
              </div>
            </div>
          ) : (
            <div className="module-card" data-entity="base">
              <div className="module-card__body">
                <p className="muted">No billing cycles found for this project.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}