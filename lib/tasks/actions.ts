"use server";

// lib/tasks/actions.ts - COMPLETE REPLACEMENT WITH SCOPE SUPPORT
// ✅ Updated for "deliverables live on tasks" (work_completed_raw, work_completed_links)

import { supabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type {
  CreateTaskInput,
  CreateTaskSectionInput,
  Task,
  TaskSection,
  TaskSectionScope,
} from "@/lib/tasks/types";

const TASK_SELECT = `
  id,
  name,
  project_id,
  section_id,
  quantity,
  due_date,
  date_completed,
  frequency,
  task_type_id,
  task_type_custom,
  description,
  completed,
  time_hour,
  time_minute,
  owner_user_id,
  completed_by_user_id,
  created_at,
  updated_at,
  work_completed_raw,
  work_completed_links,
  projects:project_id ( display_name ),
  task_types:task_type_id ( name ),
  task_sections:section_id ( name )
`;


function toISODateString(d: Date = new Date()): string {
  // tasks.date_completed is a DATE, so store YYYY-MM-DD
  return d.toISOString().slice(0, 10);
}

function mapRowToTask(row: any): Task {
  return {
    id: row.id,

    name: row.name ?? null,
    project_id: row.project_id ?? null,
    section_id: row.section_id ?? null,

    quantity: row.quantity ?? null,
    due_date: row.due_date ?? null,
    date_completed: row.date_completed ?? null,

    frequency: row.frequency ?? null,

    task_type_id: row.task_type_id ?? null,
    task_type_custom: row.task_type_custom ?? null,

    description: row.description ?? null,

    completed: row.completed ?? null,

    time_hour: row.time_hour ?? null,
    time_minute: row.time_minute ?? null,

    owner_user_id: row.owner_user_id ?? null,
    completed_by_user_id: row.completed_by_user_id ?? null,

    // ✅ deliverables (columns live on tasks now)
    work_completed_raw: row.work_completed_raw ?? null,
    work_completed_links: row.work_completed_links ?? null,

    created_at: row.created_at ?? undefined,
    updated_at: row.updated_at ?? undefined,

    project_name: row.projects?.display_name ?? null,
    task_type_name: row.task_types?.name ?? null,
    section_name: row.task_sections?.name ?? null,

    href: row.id ? `/tasks/${row.id}` : null,
  };
}

function mapRowToSection(row: any): TaskSection {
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
 * Create Task
 */
export async function createTask(input: CreateTaskInput): Promise<Task> {
  const supabase = await supabaseServer();

  const payload = {
    name: input.name ?? null,
    project_id: input.project_id ?? null,
    section_id: input.section_id ?? null,

    quantity: input.quantity ?? null,
    due_date: input.due_date ?? null,
    frequency: input.frequency ?? null,

    task_type_id: input.task_type_id ?? null,
    task_type_custom: input.task_type_custom ?? null,

    description: input.description ?? null,

    owner_user_id: input.owner_user_id ?? null,

    // text cols: default to "0"
    time_hour:
      input.time_hour != null && String(input.time_hour).trim() !== ""
        ? String(input.time_hour)
        : "0",
    time_minute:
      input.time_minute != null && String(input.time_minute).trim() !== ""
        ? String(input.time_minute)
        : "0",

    // ✅ deliverables columns (optional on create)
    work_completed_raw: (input as any)?.work_completed_raw ?? null,
    work_completed_links: (input as any)?.work_completed_links ?? null,
  };

  const { data, error } = await supabase
    .from("tasks")
    .insert(payload)
    .select(TASK_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/tasks");
  return mapRowToTask(data);
}

/**
 * Patch Task (whitelisted fields only)
 * @param taskId - The task to update
 * @param patch - The fields to update
 * @param roleSlug - Optional role slug to enforce contractor time validation
 */
export async function patchTask(
  taskId: string,
  patch: Partial<Task>,
  roleSlug?: string | null
): Promise<Task> {
  const supabase = await supabaseServer();

  const allowed = new Set([
    "name",
    "project_id",
    "section_id",

    "quantity",
    "due_date",
    "date_completed",
    "frequency",

    "task_type_id",
    "task_type_custom",

    "description",

    "completed",

    "time_hour",
    "time_minute",

    "owner_user_id",
    "completed_by_user_id",

    // ✅ deliverables now live on tasks
    "work_completed_raw",
    "work_completed_links",
  ]);

  const safePatch: Record<string, any> = {};
  for (const [k, v] of Object.entries(patch ?? {})) {
    if (allowed.has(k)) safePatch[k] = v;
  }

  // If marking complete, ensure date_completed is set (and cleared if un-completing)
  if ("completed" in safePatch) {
    const nextCompleted = Boolean(safePatch.completed);

    if (nextCompleted) {
      // Only enforce time validation for contractors
      const isContractor = roleSlug === "contractor";

      if (isContractor) {
        // ensure time exists (contractor rule) – we validate using merged time
        // pull existing if not provided in patch
        const needsTimeHour = !("time_hour" in safePatch);
        const needsTimeMinute = !("time_minute" in safePatch);

        let current: any = null;
        if (needsTimeHour || needsTimeMinute) {
          const { data: cur, error: curErr } = await supabase
            .from("tasks")
            .select("time_hour, time_minute")
            .eq("id", taskId)
            .single();

          if (curErr) throw new Error(curErr.message);
          current = cur;
        }

        const hour = String(
          ("time_hour" in safePatch ? safePatch.time_hour : current?.time_hour) ?? "0"
        ).trim();

        const minute = String(
          ("time_minute" in safePatch ? safePatch.time_minute : current?.time_minute) ?? "0"
        ).trim();

        const hourNum = parseInt(hour === "" ? "0" : hour, 10);
        const minuteNum = parseInt(minute === "" ? "0" : minute, 10);

        const invalidTime =
          !Number.isFinite(hourNum) ||
          !Number.isFinite(minuteNum) ||
          (hourNum === 0 && minuteNum === 0);

        if (invalidTime) {
          throw new Error("Enter time before completing.");
        }
      }

      // ✅ Ensure DATE string (YYYY-MM-DD) for date_completed column
      if (!("date_completed" in safePatch) || !safePatch.date_completed) {
        safePatch.date_completed = toISODateString();
      } else {
        // If caller passed an ISO timestamp, normalize to YYYY-MM-DD
        if (typeof safePatch.date_completed === "string" && safePatch.date_completed.includes("T")) {
          safePatch.date_completed = safePatch.date_completed.slice(0, 10);
        }
      }
    } else {
      if (!("date_completed" in safePatch)) safePatch.date_completed = null;
    }
  }

  const { data, error } = await supabase
    .from("tasks")
    .update(safePatch)
    .eq("id", taskId)
    .select(TASK_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/tasks");
  return mapRowToTask(data);
}

/**
 * Create Task Section
 * ✅ UPDATED: Now handles 'scope' field to satisfy constraint
 *
 * Constraint rule: task_sections_scope_project_req
 * - If scope='project': project_id MUST be provided
 * - If scope='global': project_id MUST be null
 */
export async function createTaskSection(input: CreateTaskSectionInput): Promise<TaskSection> {
  const supabase = await supabaseServer();

  // ✅ Determine scope based on project_id
  const hasProjectId = input.project_id && String(input.project_id).trim() !== "";
  const scope: TaskSectionScope = hasProjectId ? "project" : "global";

  // ✅ Validate scope + project_id combination
  if (scope === "project" && !hasProjectId) {
    throw new Error("project_id is required when creating project-scoped sections");
  }

  const payload = {
    name: String(input.name ?? "").trim() || null,
    scope: scope, // ✅ Set scope
    project_id: scope === "project" ? String(input.project_id).trim() : null, // ✅ Enforce null for global
    sort_order: Number.isFinite(input.sort_order as any) ? (input.sort_order as number) : 0,
  };

  if (!payload.name) {
    throw new Error("Section name is required.");
  }

  console.log("Creating section with payload:", payload);

  const { data, error } = await supabase
    .from("task_sections")
    .insert(payload)
    .select("id, name, scope, project_id, sort_order, created_at, updated_at") // ✅ Select scope
    .single();

  if (error) {
    console.error("createTaskSection error:", error);
    throw new Error(error.message);
  }

  revalidatePath("/tasks");
  return mapRowToSection(data);
}

/**
 * Patch Task Section
 * ✅ UPDATED: Includes scope
 */
export async function patchTaskSection(
  sectionId: string,
  patch: Partial<Pick<TaskSection, "name" | "sort_order" | "project_id" | "scope">>
): Promise<TaskSection> {
  const supabase = await supabaseServer();

  const allowed = new Set(["name", "sort_order", "project_id", "scope"]);
  const safePatch: Record<string, any> = {};

  for (const [k, v] of Object.entries(patch ?? {})) {
    if (allowed.has(k)) safePatch[k] = v;
  }

  // ✅ Validate scope + project_id consistency if both are being updated
  if ("scope" in safePatch || "project_id" in safePatch) {
    // If updating, fetch current values
    const { data: current } = await supabase
      .from("task_sections")
      .select("scope, project_id")
      .eq("id", sectionId)
      .single();

    const newScope = safePatch.scope ?? current?.scope;
    const newProjectId = safePatch.project_id ?? current?.project_id;

    if (newScope === "project" && !newProjectId) {
      throw new Error("Cannot set scope to 'project' without a project_id");
    }
    if (newScope === "global" && newProjectId) {
      throw new Error("Cannot set scope to 'global' with a project_id");
    }
  }

  const { data, error } = await supabase
    .from("task_sections")
    .update(safePatch)
    .eq("id", sectionId)
    .select("id, name, scope, project_id, sort_order, created_at, updated_at") // ✅ Select scope
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/tasks");
  return mapRowToSection(data);
}

/**
 * Delete Task Section
 * @param sectionId - The section to delete
 * @param deleteTasks - If true, deletes tasks in the section. If false, just unlinks them (sets section_id to null)
 */
export async function deleteTaskSection(
  sectionId: string,
  deleteTasks: boolean = false
): Promise<void> {
  const supabase = await supabaseServer();

  if (deleteTasks) {
    // Delete all tasks in this section
    const { error: deleteTasksError } = await supabase
      .from("tasks")
      .delete()
      .eq("section_id", sectionId);

    if (deleteTasksError) throw new Error(deleteTasksError.message);
  } else {
    // Just unlink tasks from this section
    const { error: unlinkError } = await supabase
      .from("tasks")
      .update({ section_id: null })
      .eq("section_id", sectionId);

    if (unlinkError) throw new Error(unlinkError.message);
  }

  // Then delete the section
  const { error: deleteError } = await supabase
    .from("task_sections")
    .delete()
    .eq("id", sectionId);

  if (deleteError) throw new Error(deleteError.message);

  revalidatePath("/tasks");
}
