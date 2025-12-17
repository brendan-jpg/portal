import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "./types";

export type PayrollRange = {
  label?: string; // "All time"
  from?: string;  // "YYYY-MM-DD" (date_completed is DATE)
  to?: string;    // "YYYY-MM-DD"
};

export type TeamMemberTaskRow = {
  id: string;
  quantity: number | null;
  date_completed: string | null; // DATE
  time_hour: string | null;      // TEXT
  time_minute: string | null;    // TEXT
  task_type_custom: string | null;

  task_types: null | { name: string };
  projects?: null | { id: string; name?: string | null }; // optional if you join it later
};

export type TeamMemberPayrollCard = {
  member: TeamMember;
  rangeLabel: string;
  tasks: TeamMemberTaskRow[];
};

export async function getTeamPayrollCards(
  members: TeamMember[],
  range: PayrollRange = {}
): Promise<TeamMemberPayrollCard[]> {
  const supabase = await supabaseServer();

  const authIds = members
    .map((m) => m.auth_user_id)
    .filter((v): v is string => Boolean(v));

  const rangeLabel = range.label ?? "All time";

  // Nothing to fetch if no auth users
  if (!authIds.length) {
    return members.map((m) => ({ member: m, rangeLabel, tasks: [] }));
  }

  let q = supabase
    .from("tasks")
    .select(`
      id,
      quantity,
      date_completed,
      time_hour,
      time_minute,
      completed_by_user_id,
      task_type_custom,
      task_types:task_type_id ( name )
      -- If you want project info later:
      -- , projects:project_id ( id, name )
    `)
    .in("completed_by_user_id", authIds)
    .eq("completed", true)
    .order("date_completed", { ascending: false });

  if (range.from) q = q.gte("date_completed", range.from);
  if (range.to) q = q.lte("date_completed", range.to);

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  const byAuth = new Map<string, TeamMemberTaskRow[]>();
  for (const row of data ?? []) {
    const authId = (row as any).completed_by_user_id as string;
    const arr = byAuth.get(authId) ?? [];
    arr.push(row as any);
    byAuth.set(authId, arr);
  }

  return members.map((m) => ({
    member: m,
    rangeLabel,
    tasks: m.auth_user_id ? byAuth.get(m.auth_user_id) ?? [] : [],
  }));
}
