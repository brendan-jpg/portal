import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "./types";

export async function getTeamMembers(): Promise<TeamMember[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      profile_id,
      auth_user_id,
      display_name,
      role_id,
      department_id,
      wage,
      salary,
      rev_share,
      created_at,
      updated_at,
      roles:role_id ( id, name ),
      departments:department_id ( id, name )
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    id: row.profile_id,
    auth_user_id: row.auth_user_id ?? null,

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

export async function getTeamMemberById(profileId: string): Promise<TeamMember> {
  const supabase = await supabaseServer();

  if (!profileId || profileId === "undefined") {
    throw new Error(`getTeamMemberById called with invalid id: ${String(profileId)}`);
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      profile_id,
      auth_user_id,
      display_name,
      role_id,
      department_id,
      wage,
      salary,
      rev_share,
      created_at,
      updated_at,
      roles:role_id ( id, name ),
      departments:department_id ( id, name )
    `)
    .eq("profile_id", profileId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Team member not found for id=${profileId}`);

  const row: any = data;

  return {
    id: row.profile_id,
    auth_user_id: row.auth_user_id ?? null,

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
  } as TeamMember;
}
