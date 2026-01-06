// ========================================
// FILE PATH: lib/revenue/queries.ts
// FULL REPLACE
// ========================================

import { supabaseServer } from "@/lib/supabase/server";
import type { RevenuePageData, RevenueProjectRow, RevenueTaskRow } from "./types";

type ProfileJoinRow = {
  auth_user_id: string | null;
  display_name: string | null;

  // from embedded team_members
  team_members:
    | null
    | { wage: number | null }
    | Array<{ wage: number | null }>;
};

function pickWage(teamMembers: ProfileJoinRow["team_members"]): number | null {
  if (!teamMembers) return null;
  if (Array.isArray(teamMembers)) return teamMembers[0]?.wage ?? null;
  return teamMembers.wage ?? null;
}

export async function getRevenuePageData(): Promise<RevenuePageData> {
  const supabase = await supabaseServer();

  // 1) Fetch projects + tasks (NO auth.users join)
  const { data, error } = await supabase
    .from("projects")
    .select(
      `
      id,
      start_date,
      budget,
      display_name,
      companies ( name ),
      service_categories ( id, name ),
      tasks:tasks (
        id,
        quantity,
        time_hour,
        time_minute,
        date_completed,
        task_type_custom,
        completed_by_user_id,
        task_type:task_types (
          name,
          parts_cost
        )
      )
    `
    )
    .order("start_date", { ascending: false });

  if (error) throw new Error(error.message);

  const projects = (data ?? []) as any[];

  // 2) Collect all author ids from tasks
  const authorIds = Array.from(
    new Set(
      projects
        .flatMap((p) => (p.tasks ?? []) as any[])
        .map((t) => t.completed_by_user_id)
        .filter(Boolean)
    )
  ) as string[];

  // 3) Fetch user_profiles + team_members(wage) for those authors
  let authorMap = new Map<string, { display_name: string | null; wage: number | null }>();

  if (authorIds.length) {
    const { data: authors, error: aErr } = await supabase
      .from("user_profiles")
      .select(
        `
        auth_user_id,
        display_name,
        team_members ( wage )
      `
      )
      .in("auth_user_id", authorIds);

    if (aErr) throw new Error(aErr.message);

    authorMap = new Map(
      ((authors ?? []) as ProfileJoinRow[])
        .filter((a) => a.auth_user_id)
        .map((a) => [
          a.auth_user_id as string,
          {
            display_name: a.display_name ?? null,
            wage: pickWage(a.team_members),
          },
        ])
    );
  }

  // 4) Hydrate tasks with completed_by_profile
  const hydrated: RevenueProjectRow[] = projects.map((p) => {
    const tasks: RevenueTaskRow[] = ((p.tasks ?? []) as any[]).map((t) => {
      const prof = t.completed_by_user_id
        ? authorMap.get(t.completed_by_user_id as string) ?? null
        : null;

      return {
        id: t.id,

        quantity: t.quantity ?? null,
        time_hour: t.time_hour ?? null,
        time_minute: t.time_minute ?? null,
        date_completed: t.date_completed ?? null,

        task_type_custom: t.task_type_custom ?? null,

        completed_by_user_id: t.completed_by_user_id ?? null,

        task_type: t.task_type
          ? {
              name: t.task_type.name ?? null,
              parts_cost: t.task_type.parts_cost ?? null,
            }
          : null,

        completed_by_profile: prof
          ? {
              display_name: prof.display_name ?? null,
              wage: prof.wage ?? null,
            }
          : null,
      };
    });

    return {
      id: p.id,
      start_date: p.start_date ?? null,
      budget: p.budget ?? null,
      display_name: p.display_name ?? null,
      companies: p.companies ? { name: p.companies.name ?? null } : null,
      service_categories: p.service_categories
        ? { id: p.service_categories.id, name: p.service_categories.name ?? null }
        : null,
      tasks,
    };
  });

  return { projects: hydrated };
}
