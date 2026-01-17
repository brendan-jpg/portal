import { supabaseServer } from "@/lib/supabase/server";

export async function getCycleReportData(cycleId: string) {
  const supabase = await supabaseServer();

  // 1. Get cycle + project + company
  const { data: cycle, error: cycleErr } = await supabase
    .from("project_cycles")
    .select(`
      id,
      cycle_index,
      period_start,
      period_end,
      project:projects!inner (
        id,
        display_name,
        company_id,
        company:companies!inner ( id, name ),
        service:service_categories ( name )
      )
    `)
    .eq("id", cycleId)
    .single();

  if (cycleErr) throw new Error(cycleErr.message);
  if (!cycle?.project) throw new Error("Project data not found for cycle");

  // Type assertion since Supabase types can be tricky with nested relations
  const project = Array.isArray(cycle.project) ? cycle.project[0] : cycle.project;
  if (!project) throw new Error("Project data not found");

  const projectId = project.id;
  const companyId = project.company_id;
  
  const company = Array.isArray(project.company) ? project.company[0] : project.company;
  const service = Array.isArray(project.service) ? project.service[0] : project.service;

  // 2. Get deliverables (scope of work) - these define what SHOULD be done
  const { data: deliverables, error: delErr } = await supabase
    .from("project_deliverables")
    .select(`
      id,
      section_id,
      quantity,
      frequency,
      task_type_id,
      task_type_custom,
      task_type:task_types ( name )
    `)
    .eq("project_id", projectId)
    .order("sort_index", { ascending: true });

  if (delErr) throw new Error(delErr.message);

  // 3. Get uploaded artifacts during cycle (work completed)
  const { data: artifacts } = await supabase
    .from("task_deliverables")
    .select(`
      label,
      kind,
      url,
      storage_path
    `)
    .gte("created_at", cycle.period_start)
    .lte("created_at", cycle.period_end)
    .eq("status", "final");

  return {
    company: {
      id: companyId,
      name: company?.name ?? "",
    },
    project: {
      id: projectId,
      display_name: project.display_name,
      company_name: company?.name ?? "",
      service_name: service?.name ?? "",
    },
    cycle: {
      id: cycle.id,
      cycle_index: cycle.cycle_index,
      period_start: cycle.period_start,
      period_end: cycle.period_end,
    },
    deliverables: (deliverables ?? []).map((d: any) => ({
      id: d.id,
      quantity: d.quantity,
      frequency: d.frequency,
      task_type_label: d.task_type?.name ?? d.task_type_custom ?? "",
    })),
    artifacts: (artifacts ?? []).map((a: any) => ({
      type: a.kind,
      label: a.label,
      url: a.url ?? a.storage_path,
    })),
  };
}