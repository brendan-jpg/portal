// lib/deliverables/cycle-links/queries.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

export type CycleAssignedTaskLinkRow = {
  deliverable_id: string;
  task_id: string;
  sort_index: number;
};

export async function getCycleAssignedTaskLinks(input: {
  cycleId: string;
}): Promise<CycleAssignedTaskLinkRow[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_cycle_deliverable_task_links")
    .select("deliverable_id, task_id, sort_index")
    .eq("cycle_id", input.cycleId)
    .order("deliverable_id", { ascending: true })
    .order("sort_index", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as CycleAssignedTaskLinkRow[];
}
