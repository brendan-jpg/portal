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

  const project = Array.isArray(cycle.project) ? cycle.project[0] : cycle.project;
  if (!project) throw new Error("Project data not found");

  const projectId = project.id;
  const companyId = project.company_id;
  
  const company = Array.isArray(project.company) ? project.company[0] : project.company;
  const service = Array.isArray(project.service) ? project.service[0] : project.service;

  // 2. Get deliverables (scope of work)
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

  // 3. Get task assignments from report builder
  const { data: taskLinks, error: linksErr } = await supabase
    .from("project_cycle_deliverable_task_links")
    .select(`
      deliverable_id,
      task_id,
      sort_index,
      tasks!inner (
        id,
        work_completed_links
      )
    `)
    .eq("cycle_id", cycleId)
    .order("deliverable_id", { ascending: true })
    .order("sort_index", { ascending: true });

  if (linksErr) throw new Error(linksErr.message);

  // 4. Build deliverables with their assigned links
  const deliverablesWithLinks = (deliverables ?? []).map((d: any) => {
    const taskTypeName = d.task_type?.name ?? d.task_type_custom ?? "";
    
    // Find all tasks assigned to this deliverable
    const assignedTasks = (taskLinks ?? []).filter(
      (link: any) => link.deliverable_id === d.id
    );
    
    // Collect all links from assigned tasks
    const links: string[] = [];
    for (const taskLink of assignedTasks) {
      const task = Array.isArray(taskLink.tasks) ? taskLink.tasks[0] : taskLink.tasks;
      if (task?.work_completed_links && Array.isArray(task.work_completed_links)) {
        links.push(...task.work_completed_links);
      }
    }

    return {
      id: d.id,
      quantity: d.quantity,
      frequency: d.frequency,
      task_type_label: taskTypeName,
      links: links, // ✅ Links nested under the deliverable they were dragged to
    };
  });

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
    deliverables: deliverablesWithLinks,
  };
}