import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "@/lib/team/types";

export type RangeKey = "all" | "this_month" | "last_month" | "this_period" | "last_period";

export type PayrollTaskRow = {
  id: string;
  completed_by_user_id: string | null;

  quantity: number | null;
  completed: boolean | null;
  date_completed: string | null; // DATE (YYYY-MM-DD)

  time_hour: string | null;   // TEXT in your schema
  time_minute: string | null; // TEXT in your schema

  task_type_custom: string | null;
  task_types: null | { name: string };
};

export async function getPayrollTasksForTeam(members: TeamMember[]): Promise<PayrollTaskRow[]> {
  const supabase = await supabaseServer();

  const authIds = members
    .map((m) => m.auth_user_id)
    .filter((v): v is string => Boolean(v));

  if (!authIds.length) return [];

  const { data, error } = await supabase
    .from("tasks")
    .select(
      `
      id,
      completed_by_user_id,
      quantity,
      completed,
      date_completed,
      time_hour,
      time_minute,
      task_type_custom,
      task_types:task_type_id ( name )
    `
    )
    .in("completed_by_user_id", authIds)
    .eq("completed", true)
    .order("date_completed", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as any;
}
