// lib/payroll/queries.ts
import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "@/lib/team/types";
import type { PayrollTaskRow } from "./types";

const PAYROLL_TASK_SELECT = `
  id,
  name,
  project_id,
  projects:project_id ( display_name ),
  completed_by_user_id,
  quantity,
  completed,
  date_completed,
  time_hour,
  time_minute,
  task_type_custom,
  task_types:task_type_id ( name )
` as const;

export async function getPayrollTasksForTeam(
  members: TeamMember[]
): Promise<PayrollTaskRow[]> {
  const supabase = await supabaseServer();

  const authIds = members
    .map((m) => m.auth_user_id)
    .filter((v): v is string => Boolean(v));

  if (!authIds.length) return [];

  const { data, error } = await supabase
    .from("tasks")
    .select(PAYROLL_TASK_SELECT)
    .in("completed_by_user_id", authIds)
    .eq("completed", true)
    .order("date_completed", { ascending: false })
    // ✅ THIS IS THE KEY LINE
    .returns<PayrollTaskRow[]>();

  if (error) throw new Error(error.message);

  return data ?? [];
}
