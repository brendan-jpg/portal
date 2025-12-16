import { supabaseServer } from "@/lib/supabase/server";
import type { Task } from "./types";

export type Option = { id: string; label: string };

export async function getTasks(): Promise<Task[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("tasks")
    .select(`
      id,
      name,
      project_id,
      quantity,
      due_date,
      date_completed,
      frequency,
      task_type_id,
      task_type_custom,
      work_completed_links,
      description,
      completed,
      time_hour,
      time_minute,
      owner_user_id,
      completed_by_user_id,
      created_at,
      updated_at,

      projects:project_id ( display_name ),
      task_types:task_type_id ( name )
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    id: row.id,

    name: row.name ?? null,
    project_id: row.project_id ?? null,

    quantity: row.quantity ?? null,
    due_date: row.due_date ?? null,
    date_completed: row.date_completed ?? null,

    frequency: row.frequency ?? null,

    task_type_id: row.task_type_id ?? null,
    task_type_custom: row.task_type_custom ?? null,

    work_completed_links: row.work_completed_links ?? null,
    description: row.description ?? null,

    completed: row.completed ?? null,

    time_hour: row.time_hour ?? null,
    time_minute: row.time_minute ?? null,

    owner_user_id: row.owner_user_id ?? null,
    completed_by_user_id: row.completed_by_user_id ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,

    // UI helpers
    project_name: row.projects?.display_name ?? null,
    task_type_name: row.task_types?.name ?? null,
  })) as Task[];
}


export async function getTasksByProjectId(projectId: string): Promise<Task[]> {
  const supabase = await supabaseServer();

  if (!projectId || projectId === "undefined") return [];

  const { data, error } = await supabase
    .from("tasks")
    .select(`
      id,
      name,
      project_id,
      quantity,
      due_date,
      date_completed,
      frequency,
      task_type_id,
      task_type_custom,
      work_completed_links,
      description,
      completed,
      time_hour,
      time_minute,
      owner_user_id,
      completed_by_user_id,
      created_at,
      updated_at,

      projects:project_id ( display_name ),
      task_types:task_type_id ( name )
    `)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    id: row.id,

    name: row.name ?? null,
    project_id: row.project_id ?? null,

    quantity: row.quantity ?? null,
    due_date: row.due_date ?? null,
    date_completed: row.date_completed ?? null,

    frequency: row.frequency ?? null,

    task_type_id: row.task_type_id ?? null,
    task_type_custom: row.task_type_custom ?? null,

    work_completed_links: row.work_completed_links ?? null,
    description: row.description ?? null,

    completed: row.completed ?? null,

    time_hour: row.time_hour ?? null,
    time_minute: row.time_minute ?? null,

    owner_user_id: row.owner_user_id ?? null,
    completed_by_user_id: row.completed_by_user_id ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,

    // UI helpers
    project_name: row.projects?.display_name ?? null,
    task_type_name: row.task_types?.name ?? null,
  })) as Task[];
}


/**
 * Options for the Task "Task type" combobox
 */
export async function getTaskTypeOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("task_types")
    .select(`id, name`)
    .eq("active", true)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((t: any) => ({ id: t.id, label: t.name }));
}

/**
 * Options for the Project select
 */
export async function getProjectOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("projects")
    .select(`id, display_name`)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((p: any) => ({ id: p.id, label: p.display_name ?? p.id }));
}

/**
 * Options for Owner select
 * NOTE: You’re storing auth.users ids in tasks.owner_user_id
 * The clean label source is user_profiles (display_name) keyed by auth_user_id.
 */
export async function getOwnerOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`auth_user_id, display_name`)
    .not("auth_user_id", "is", null)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((u: any) => ({
    id: u.auth_user_id,
    label: u.display_name ?? u.auth_user_id,
  }));
}
