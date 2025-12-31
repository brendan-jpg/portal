// lib/revenue/queries.ts
import { supabaseServer } from "@/lib/supabase/server";
import type { RevenuePageData, RevenueProjectRow, RevenueTaskRow } from "./types";

type ProfileRow = {
  auth_user_id: string | null;
  display_name: string | null;
  wage: number | null;
};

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
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  // Normalize tasks array + collect completed_by_user_ids
  const userIds = new Set<string>();

  const projects: RevenueProjectRow[] = (data ?? []).map((p: any) => {
    const tasks: any[] = Array.isArray(p.tasks) ? p.tasks : [];

    for (const t of tasks) {
      if (t?.completed_by_user_id) userIds.add(String(t.completed_by_user_id));
    }

    return {
      id: p.id,
      start_date: p.start_date ?? null,
      budget: p.budget ?? null,
      display_name: p.display_name ?? null,
      companies: p.companies ?? null,
      service_categories: p.service_categories ?? null,
      tasks: tasks.map((t) => ({
        id: t.id,
        quantity: t.quantity ?? null,
        time_hour: t.time_hour ?? null,
        time_minute: t.time_minute ?? null,
        date_completed: t.date_completed ?? null,
        task_type_custom: t.task_type_custom ?? null,

        // normalize to match RevenueTaskRow: { task_types: { name, parts_cost } }
        task_types: t.task_type ?? null,

        // we’ll hydrate this next
        completed_by_profile: null,

        // keep this temporarily on the object for hydration (not in your type)
        _completed_by_user_id: t.completed_by_user_id ?? null,
      })),
    };
  });

  // 2) Fetch profiles for those users (if any)
  const ids = Array.from(userIds);
  let profileByAuthId = new Map<string, ProfileRow>();

  if (ids.length) {
    const { data: profiles, error: profErr } = await supabase
      .from("user_profiles")
      .select("auth_user_id, display_name, wage")
      .in("auth_user_id", ids);

    if (profErr) throw new Error(profErr.message);

    profileByAuthId = new Map(
      (profiles ?? [])
        .filter((r: any) => r?.auth_user_id)
        .map((r: any) => [String(r.auth_user_id), r as ProfileRow])
    );
  }

  // 3) Hydrate completed_by_profile + strip temp field
  const hydrated: RevenueProjectRow[] = projects.map((p) => ({
    ...p,
    tasks: (p.tasks as any[]).map((t: any): RevenueTaskRow => {
      const authId = t._completed_by_user_id as string | null;
      const prof = authId ? profileByAuthId.get(authId) ?? null : null;

      const out: RevenueTaskRow = {
        id: t.id,
        quantity: t.quantity,
        time_hour: t.time_hour,
        time_minute: t.time_minute,
        date_completed: t.date_completed,
        task_type_custom: t.task_type_custom,
        task_types: t.task_types,
        completed_by_profile: prof
          ? {
              display_name: prof.display_name ?? null,
              wage: prof.wage ?? null,
            }
          : null,
      };

      return out;
    }),
  }));

  return { projects: hydrated };
}
