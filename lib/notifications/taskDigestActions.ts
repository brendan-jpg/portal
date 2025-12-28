"use server";

import { supabaseServer } from "@/lib/supabase/server";

/**
 * Manually emit "task.due_today" events for all tasks due today.
 * Idempotent (per task per day) as long as your SQL function uses NOT EXISTS.
 */
export async function runDueTodayNotifications() {
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { emitted: 0 };

  const { data, error } = await supabase.rpc("pm_emit_task_due_today_events", {});
  if (error) return { emitted: 0 };

  return { emitted: Number(data ?? 0) };
}

/**
 * Manually emit the current user's daily task summary event.
 * Idempotent (one per user per day) as long as your SQL function uses NOT EXISTS.
 */
export async function runMyTaskSummary() {
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { emitted: 0 };

  const { data, error } = await supabase.rpc("pm_emit_task_daily_summary_for_user", {
    p_user_id: user.id,
  });

  if (error) return { emitted: 0 };

  return { emitted: Number(data ?? 0) };
}
