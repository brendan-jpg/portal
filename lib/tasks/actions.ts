"use server";

import { supabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Task } from "@/lib/tasks/types";

export type CreateTaskInput = {
  name?: string | null;
  project_id?: string | null;

  quantity?: number | null;
  due_date?: string | null;
  frequency?: string | null;

  task_type_id?: string | null;
  task_type_custom?: string | null;

  description?: string | null;
  work_completed_links?: string | null;

  owner_user_id?: string | null;
};

function mapRowToTask(row: any): Task {
  return {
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

    // UI helpers (joined)
    project_name: row.projects?.display_name ?? null,
    task_type_name: row.task_types?.name ?? null,
  };
}

const TASK_SELECT = `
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
`;

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const supabase = await supabaseServer();

  const payload = {
    name: input.name ?? null,
    project_id: input.project_id ?? null,

    quantity: input.quantity ?? null,
    due_date: input.due_date ?? null,
    frequency: input.frequency ?? null,

    task_type_id: input.task_type_id ?? null,
    task_type_custom: input.task_type_custom ?? null,

    description: input.description ?? null,
    work_completed_links: input.work_completed_links ?? null,

    owner_user_id: input.owner_user_id ?? null,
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

export async function patchTask(taskId: string, patch: Partial<Task>): Promise<Task> {
  const supabase = await supabaseServer();

  const allowed: (keyof Task)[] = [
    "name",
    "project_id",
    "quantity",
    "due_date",
    "date_completed",
    "frequency",
    "task_type_id",
    "task_type_custom",
    "work_completed_links",
    "description",
    "completed",
    "time_hour",
    "time_minute",
    "owner_user_id",
    "completed_by_user_id",
  ];

  const safePatch: Record<string, any> = {};
  for (const k of allowed) {
    if (k in patch) safePatch[k] = (patch as any)[k];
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
