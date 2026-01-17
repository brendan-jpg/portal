import { supabaseServer } from "@/lib/supabase/server";
import type {
  ProjectDeliverable,
  ProjectDeliverableGroup,
} from "@/lib/deliverables/types";

/**
 * Fetch deliverables WITH task type name joined.
 * This guarantees the rail label never falls back to "Task".
 */
export async function getDeliverablesByProjectId(projectId: string) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_deliverables")
    .select(
      `
      id,
      project_id,
      task_group_id,
      task_type_id,
      task_type_custom,
      quantity,
      frequency,
      section_id,
      sort_index,
      created_at,
      updated_at,
      task_type:task_types (
        id,
        name
      )
    `
    )
    .eq("project_id", projectId)
    .order("sort_index", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as ProjectDeliverable[];
}

export async function getDeliverableGroupsByProjectId(projectId: string) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_deliverable_groups")
    .select("id, project_id, task_group_id, sort_index, created_at")
    .eq("project_id", projectId)
    .order("sort_index", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as ProjectDeliverableGroup[];
}
