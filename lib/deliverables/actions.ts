"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type {
  ProjectDeliverable,
  ProjectDeliverableGroup,
} from "@/lib/deliverables/types";

/**
 * Create a deliverable.
 * Returns the row WITH joined task_type name.
 */
export async function createDeliverable(input: {
  project_id: string;
  task_group_id?: string | null;
}) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_deliverables")
    .insert({
      project_id: input.project_id,
      task_group_id: input.task_group_id ?? null,
    })
    .select(`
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
    `)
    .single();

  if (error) throw new Error(error.message);
  return data as ProjectDeliverable;
}

/**
 * Patch a deliverable.
 * Returns the updated row WITH joined task_type name.
 */
export async function patchDeliverable(
  deliverableId: string,
  patch: Partial<ProjectDeliverable>
) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_deliverables")
    .update(patch)
    .eq("id", deliverableId)
    .select(`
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
    `)
    .single();

  if (error) throw new Error(error.message);
  return data as ProjectDeliverable;
}

/**
 * Delete a deliverable.
 */
export async function deleteDeliverable(deliverableId: string) {
  const supabase = await supabaseServer();

  const { error } = await supabase
    .from("project_deliverables")
    .delete()
    .eq("id", deliverableId);

  if (error) throw new Error(error.message);
  return { ok: true };
}

/**
 * Include an existing task_group in the deliverables builder
 * (project_deliverable_groups)
 */
export async function createDeliverableGroup(input: {
  project_id: string;
  task_group_id: string;
}) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_deliverable_groups")
    .insert({
      project_id: input.project_id,
      task_group_id: input.task_group_id,
    })
    .select("id, project_id, task_group_id, sort_index, created_at")
    .single();

  if (error) throw new Error(error.message);
  return data as ProjectDeliverableGroup;
}

/**
 * Remove a task_group from the deliverables builder.
 * If deleteItems = true → delete deliverables in that group
 * Else → unassign them (task_group_id = null)
 */
export async function deleteDeliverableGroup(input: {
  project_id: string;
  task_group_id: string;
  deleteItems?: boolean;
}) {
  const supabase = await supabaseServer();

  if (input.deleteItems) {
    const { error } = await supabase
      .from("project_deliverables")
      .delete()
      .eq("project_id", input.project_id)
      .eq("task_group_id", input.task_group_id);

    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from("project_deliverables")
      .update({ task_group_id: null })
      .eq("project_id", input.project_id)
      .eq("task_group_id", input.task_group_id);

    if (error) throw new Error(error.message);
  }

  const { error } = await supabase
    .from("project_deliverable_groups")
    .delete()
    .eq("project_id", input.project_id)
    .eq("task_group_id", input.task_group_id);

  if (error) throw new Error(error.message);
  return { ok: true };
}
