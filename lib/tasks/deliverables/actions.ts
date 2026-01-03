// lib/tasks/deliverables/actions.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

export async function createTaskDeliverable(input: {
  taskId: string;
  label?: string | null;
  url: string;
}) {
  const supabase = await supabaseServer();

  const task_id = input.taskId;
  const label = clean(input.label);
  const url = clean(input.url);

  if (!url) throw new Error("URL is required.");

  const { data, error } = await supabase
    .from("task_deliverables")
    .insert({ task_id, label, url })
    .select("id, task_id, label, url, created_at")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteTaskDeliverable(deliverableId: string) {
  const supabase = await supabaseServer();

  const { error } = await supabase
    .from("task_deliverables")
    .delete()
    .eq("id", deliverableId);

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function listTaskDeliverables(taskId: string) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("task_deliverables")
    .select("id, task_id, label, url, created_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}
