"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "@/lib/team/types";
import { revalidatePath } from "next/cache";

export type CreateTeamMemberInput = {
  auth_user_id?: string | null;
  display_name?: string | null;
  department_id?: string | null;
  role_id?: string | null;
  wage?: number | null;
  salary?: number | null;
  rev_share?: number | null;
};

const TEAM_SELECT = `
  profile_id,
  auth_user_id,
  display_name,
  department_id,
  role_id,
  wage,
  salary,
  rev_share,
  created_at,
  updated_at,
  roles:role_id ( name ),
  departments:department_id ( name )
`;

function mapRowToTeamMember(row: any): TeamMember {
  return {
    id: row.profile_id,
    auth_user_id: row.auth_user_id ?? null,

    display_name: row.display_name ?? null,

    department_id: row.department_id ?? null,
    department_name: row.departments?.name ?? null,

    role_id: row.role_id ?? null,
    role_name: row.roles?.name ?? null,

    wage: row.wage ?? null,
    salary: row.salary ?? null,
    rev_share: row.rev_share ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,

    // filtering helper can be added in queries.ts page loader
    project_ids: Array.isArray((row as any).project_ids) ? (row as any).project_ids : undefined,
  } as TeamMember;
}

export async function createTeamMember(input: CreateTeamMemberInput): Promise<TeamMember> {
  const supabase = await supabaseServer();

  const payload = {
    auth_user_id: input.auth_user_id ?? null,
    display_name: input.display_name ?? null,
    department_id: input.department_id ?? null,
    role_id: input.role_id ?? null,
    wage: input.wage ?? null,
    salary: input.salary ?? null,
    rev_share: input.rev_share ?? null,
  };

  const { data, error } = await supabase
    .from("user_profiles")
    .insert(payload)
    .select(TEAM_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/team");
  return mapRowToTeamMember(data);
}

export async function patchTeamMember(profileId: string, patch: Partial<TeamMember>): Promise<TeamMember> {
  const supabase = await supabaseServer();

  const allowed: (keyof TeamMember)[] = [
    "auth_user_id",
    "display_name",
    "department_id",
    "role_id",
    "wage",
    "salary",
    "rev_share",
  ];

  const safePatch: Partial<TeamMember> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .update(safePatch)
    .eq("profile_id", profileId)
    .select(TEAM_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/team");
  return mapRowToTeamMember(data);
}
