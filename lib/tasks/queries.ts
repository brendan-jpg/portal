// lib/tasks/queries.ts - COMPLETE REPLACEMENT WITH SCOPE SUPPORT

import { supabaseServer } from "@/lib/supabase/server";
import type { Option, Task, TaskSection } from "./types";

const TASK_SELECT = `
  id,
  name,
  project_id,
  section_id,
  sort_index,
  quantity,
  due_date,
  date_completed,
  frequency,
  task_type_id,
  task_type_custom,
  description,
  work_completed_raw,
  work_completed_links,
  completed,
  time_hour,
  time_minute,
  owner_user_id,
  completed_by_user_id,
  created_at,
  updated_at,
  projects:project_id ( display_name ),
  task_types:task_type_id ( name ),
  task_sections:section_id ( name )
`;

type TaskRow = any;

function mapTaskRow(row: TaskRow): Task {
  return {
    id: row.id,

    name: row.name ?? null,
    project_id: row.project_id ?? null,
    section_id: row.section_id ?? null,

    sort_index: Number.isFinite(row.sort_index) ? row.sort_index : null,


    quantity: row.quantity ?? null,
    due_date: row.due_date ?? null,
    date_completed: row.date_completed ?? null,

    frequency: row.frequency ?? null,

    task_type_id: row.task_type_id ?? null,
    task_type_custom: row.task_type_custom ?? null,

    description: row.description ?? null,

    work_completed_raw: row.work_completed_raw ?? null,
    work_completed_links: row.work_completed_links ?? null,

    completed: row.completed ?? null,

    time_hour: row.time_hour ?? null,
    time_minute: row.time_minute ?? null,

    owner_user_id: row.owner_user_id ?? null,
    completed_by_user_id: row.completed_by_user_id ?? null,

    created_at: row.created_at ?? undefined,
    updated_at: row.updated_at ?? undefined,

    project_name: row.projects?.display_name ?? null,
    task_type_name: row.task_types?.name ?? null,
    section_name: row.task_sections?.name ?? null,

    href: row.id ? `/tasks/${row.id}` : null,
  };
}

type TaskSectionRow = any;

function mapSectionRow(row: TaskSectionRow): TaskSection {
  return {
    id: row.id,
    name: row.name ?? null,
    scope: row.scope ?? "global", // ✅ ADD SCOPE with default fallback
    project_id: row.project_id ?? null,
    sort_order: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    created_at: row.created_at ?? undefined,
    updated_at: row.updated_at ?? undefined,
  };
}

/**
 * Tasks list for /tasks (and reusable elsewhere).
 * You can client-filter by status/project/assignee as you already do.
 */
export async function getTasks(): Promise<Task[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapTaskRow);
}

/**
 * Get all task sections - for the main /tasks page
 * Returns both global sections and all project-scoped sections
 */
export async function getTaskSections(): Promise<TaskSection[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("task_sections")
    .select("id, name, scope, project_id, sort_order, created_at, updated_at") // ✅ SELECT SCOPE
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapSectionRow);
}

/**
 * Get sections for a specific project
 * Returns BOTH:
 * - Global sections (scope='global', available to all projects)
 * - Project-specific sections (scope='project' AND project_id matches)
 */
export async function getSectionsByProjectId(projectId: string): Promise<TaskSection[]> {
  const supabase = await supabaseServer();
  
  const { data, error } = await supabase
    .from("task_sections")
    .select("id, name, scope, project_id, sort_order, created_at, updated_at") // ✅ SELECT SCOPE
    .or(`scope.eq.global,and(scope.eq.project,project_id.eq.${projectId})`) // ✅ GET GLOBAL + PROJECT SECTIONS
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("getSectionsByProjectId error:", error);
    throw new Error(error.message);
  }

  return (data ?? []).map(mapSectionRow);
}

export async function getProjectOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("projects")
    .select("id, display_name")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((p: any) => ({
    id: p.id,
    label: p.display_name ?? "Untitled project",
  }));
}

export async function getTaskTypeOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("task_types")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((t: any) => ({
    id: t.id,
    label: t.name ?? "Untitled",
  }));
}

export async function getTaskGroupOptionsByIds(ids: string[]) {
  const supabase = await supabaseServer();

  const uniq = Array.from(new Set(ids.filter(Boolean)));
  if (!uniq.length) return [];

  const { data, error } = await supabase
    .from("task_groups")
    .select("id, name")
    .in("id", uniq)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((g) => ({ id: g.id, label: g.name }));
}

export async function getTaskGroupOptions() {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("task_groups")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((g) => ({ id: g.id, label: g.name }));
}





/**
 * Owner options (assignees) – using your user_profiles table.
 * (auth_user_id must exist for assignment to work)
 */
export async function getOwnerOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select("auth_user_id, display_name, created_at")
    .not("auth_user_id", "is", null)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((u: any) => ({
    id: u.auth_user_id,
    label: u.display_name ?? u.auth_user_id,
  }));
}

export async function getTasksByProjectId(projectId: string): Promise<Task[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapTaskRow);
}