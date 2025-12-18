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

    project_name: row.projects?.display_name ?? null,
    task_type_name: row.task_types?.name ?? null,
  };
}

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function toInt(v: any) {
  const n = parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

async function getCurrentRoleSlug(
  supabase: Awaited<ReturnType<typeof supabaseServer>>
) {
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) {
    return { user: null as typeof user | null, roleSlug: null as string | null };
  }

  const { data: prof } = await supabase
    .from("user_profiles")
    .select("roles:role_id(slug)")
    .eq("auth_user_id", user.id)
    .single();

  const roleSlug = (prof as any)?.roles?.slug ?? null;
  return { user, roleSlug };
}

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

    // If you want WP-style defaults on create, uncomment:
    // time_hour: "0",
    // time_minute: "0",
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

export async function patchTask(
  taskId: string,
  patch: Partial<Task>
): Promise<Task> {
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

  // ✅ If anyone is setting completed=true, enforce contractor time requirement server-side.
  if ("completed" in safePatch && safePatch.completed === true) {
    const { user, roleSlug } = await getCurrentRoleSlug(supabase);
    if (!user) throw new Error("Not authenticated");

    const isContractor = roleSlug === "contractor";

    if (isContractor) {
      // Validate against the resulting values (existing row + incoming patch)
      const { data: existing, error: exErr } = await supabase
        .from("tasks")
        .select("time_hour,time_minute")
        .eq("id", taskId)
        .single();

      if (exErr) throw new Error(exErr.message);

      const nextHour =
        ("time_hour" in safePatch ? safePatch.time_hour : existing?.time_hour) ??
        null;
      const nextMinute =
        ("time_minute" in safePatch
          ? safePatch.time_minute
          : existing?.time_minute) ?? null;

      // null/empty is invalid
      if (isBlank(nextHour) || isBlank(nextMinute)) {
        throw new Error(
          "Enter time before completing."
        );
      }

      // total must be > 0 (minutes must be > 0 if hours is 0)
      const h = toInt(nextHour);
      const m = toInt(nextMinute);

      if (h === 0 && m === 0) {
        throw new Error(
          "Enter time before completing."
        );
      }
    }

    // Convenience: stamp completion metadata
    if (!("completed_by_user_id" in safePatch)) {
      safePatch.completed_by_user_id = user.id;
    }
    if (!("date_completed" in safePatch)) {
      safePatch.date_completed = new Date().toISOString().slice(0, 10);
    }
  }

  // Optional convenience: if explicitly uncompleting, clear completion metadata unless caller set it
  if ("completed" in safePatch && safePatch.completed === false) {
    if (!("completed_by_user_id" in safePatch))
      safePatch.completed_by_user_id = null;
    if (!("date_completed" in safePatch)) safePatch.date_completed = null;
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
