// lib/deliverables/cycle-links/actions.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

export async function assignTaskLinksToDeliverable(input: {
  projectId: string;
  cycleId: string;
  deliverableId: string;
  taskId: string;
}) {
  const supabase = await supabaseServer();

  // figure next sort_index for the target deliverable
  const { data: maxRow, error: maxErr } = await supabase
    .from("project_cycle_deliverable_task_links")
    .select("sort_index")
    .eq("cycle_id", input.cycleId)
    .eq("deliverable_id", input.deliverableId)
    .order("sort_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (maxErr) throw new Error(maxErr.message);
  const nextSort = (maxRow?.sort_index ?? -1) + 1;

  // upsert: unique(cycle_id, task_id) => move between deliverables by updating deliverable_id
  const { error } = await supabase
    .from("project_cycle_deliverable_task_links")
    .upsert(
      {
        project_id: input.projectId,
        cycle_id: input.cycleId,
        deliverable_id: input.deliverableId,
        task_id: input.taskId,
        sort_index: nextSort,
      },
      { onConflict: "cycle_id,task_id" }
    );

  if (error) throw new Error(error.message);

  return { ok: true };
}

export async function unassignTaskLinks(input: { cycleId: string; taskId: string }) {
  const supabase = await supabaseServer();

  const { error } = await supabase
    .from("project_cycle_deliverable_task_links")
    .delete()
    .eq("cycle_id", input.cycleId)
    .eq("task_id", input.taskId);

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function reorderDeliverableAssignedTasks(input: {
  projectId: string;
  cycleId: string;
  deliverableId: string;
  orderedTaskIds: string[];
}) {
  const supabase = await supabaseServer();

  const project_id = input.projectId;
  const cycle_id = input.cycleId;
  const deliverable_id = input.deliverableId;

  const ordered = (input.orderedTaskIds ?? [])
    .map((x) => String(x || "").trim())
    .filter(Boolean);

  // build upsert rows
  const updates = ordered.map((task_id, idx) => ({
    project_id,      // ✅ required (NOT NULL)
    cycle_id,
    task_id,
    deliverable_id,  // ✅ keep deliverable_id consistent while reordering
    sort_index: idx,
  }));

  const { error } = await supabase
    .from("project_cycle_deliverable_task_links")
    .upsert(updates, { onConflict: "cycle_id,task_id" });

  if (error) throw new Error(error.message);

  return { ok: true };
}

