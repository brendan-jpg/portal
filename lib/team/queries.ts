import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "./types";

export async function getTeamMembers(): Promise<TeamMember[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      profile_id,
      display_name,
      role_id,
      department_id,
      wage,
      salary,
      rev_share,
      created_at,
      updated_at,
      roles:role_id ( name ),
      departments:department_id ( name )
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    // IMPORTANT: use profile_id as the card id
    id: row.profile_id,

    display_name: row.display_name ?? null,

    role_id: row.role_id ?? null,
    role_name: row.roles?.name ?? null,

    department_id: row.department_id ?? null,
    department_name: row.departments?.name ?? null,

    wage: row.wage ?? null,
    salary: row.salary ?? null,
    rev_share: row.rev_share ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,
  })) as TeamMember[];
}
