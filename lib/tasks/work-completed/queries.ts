// lib/tasks/work-completed/queries.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

export type CompletedTaskLinksGroup = {
  task_id: string;
  task_name: string | null; // ✅ now uses task_types.name (fallbacks)
  date_completed: string | null; // YYYY-MM-DD
  links: string[];
};

export async function getCompletedTaskLinksForCycle(input: {
  projectId: string;
  cycleId: string;
}): Promise<CompletedTaskLinksGroup[]> {
  const supabase = await supabaseServer();

  const { data: cycle, error: cErr } = await supabase
    .from("project_cycles")
    .select("id, period_start, period_end")
    .eq("id", input.cycleId)
    .maybeSingle();

  if (cErr) throw new Error(cErr.message);
  if (!cycle?.period_start || !cycle?.period_end) return [];

  // ✅ Pull task type name via join; label comes from task_types.name
  const { data, error } = await supabase
    .from("tasks")
    .select(
      `
        id,
        date_completed,
        work_completed_links,
        task_type_custom,
        task_types:task_type_id (
          name
        )
      `
    )
    .eq("project_id", input.projectId)
    .gte("date_completed", cycle.period_start)
    .lt("date_completed", cycle.period_end)
    .not("work_completed_links", "is", null);

  if (error) throw new Error(error.message);

  return (data ?? [])
    .map((r: any) => {
      const links = Array.isArray(r.work_completed_links) ? r.work_completed_links : [];

      const taskTypeName =
        typeof r?.task_types?.name === "string" ? r.task_types.name.trim() : "";

      const taskTypeCustom =
        typeof r?.task_type_custom === "string" ? r.task_type_custom.trim() : "";

      return {
        task_id: r.id,
        // ✅ primary label = task_types.name
        // fallbacks if task_type_id missing
        task_name: taskTypeName || taskTypeCustom || null,
        date_completed: r.date_completed ?? null,
        links,
      } as CompletedTaskLinksGroup;
    })
    .filter((g) => g.links.length > 0);
}
