// lib/team/actions.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { TeamMember } from "@/lib/team/types";
import { revalidatePath } from "next/cache";

export type CreateTeamMemberInput = {
  email_confirm: boolean;

  email: string;
  password: string;

  first_name?: string | null;
  last_name?: string | null;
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
  first_name,
  last_name,
  display_name,
  role_id,
  roles:role_id ( id, name, slug ),
  created_at,
  updated_at,
  team_members (
    department_id,
    departments:department_id ( id, name ),
    wage,
    salary,
    rev_share
  )
`;

function mapRowToTeamMember(row: any): TeamMember {
  const tm = row.team_members?.[0] || row.team_members || {};
  
  return {
    id: row.profile_id,
    auth_user_id: row.auth_user_id ?? null,

    first_name: row.first_name ?? null,
    last_name: row.last_name ?? null,
    display_name: row.display_name ?? null,

    department_id: tm.department_id ?? null,
    department_name: tm.departments?.name ?? null,

    role_id: row.role_id ?? null,
    role_name: row.roles?.name ?? null,
    role_slug: row.roles?.slug ?? null,

    wage: tm.wage ?? null,
    salary: tm.salary ?? null,
    rev_share: tm.rev_share ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,

    project_ids: Array.isArray((row as any).project_ids) ? (row as any).project_ids : undefined,
  } as TeamMember;
}

function cleanEmail(v: string) {
  return (v ?? "").trim().toLowerCase();
}

export async function createTeamMember(input: CreateTeamMemberInput): Promise<TeamMember> {
  await supabaseServer();

  const email = cleanEmail(input.email);
  const password = input.password ?? "";

  if (!email) throw new Error("Email is required.");
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");

  const admin = supabaseAdmin();
  
  // Compute display_name if not provided
  const displayName = input.display_name || 
    [input.first_name, input.last_name].filter(Boolean).join(' ').trim() ||
    email.split('@')[0];

  // 1) Create Auth user with metadata
  const { data: createdAuth, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: input.email_confirm ?? true,
    user_metadata: {
      first_name: input.first_name ?? null,
      last_name: input.last_name ?? null,
      display_name: displayName,
    },
  });

  if (authErr) throw new Error(authErr.message);

  const auth_user_id = createdAuth?.user?.id;
  if (!auth_user_id) throw new Error("Auth user was created but no id was returned.");

  try {
    // 2) Insert user_profiles row
    const profilePayload = {
      auth_user_id,
      first_name: input.first_name ?? null,
      last_name: input.last_name ?? null,
      display_name: displayName,
      role_id: input.role_id ?? null,
    };

    const { data: profile, error: profileError } = await admin
      .from("user_profiles")
      .insert(profilePayload)
      .select('profile_id')
      .single();

    if (profileError) throw new Error(profileError.message);
    
    const profileId = profile.profile_id;

    // 3) Insert team_members row (only for non-client roles)
    const teamPayload = {
      profile_id: profileId,
      department_id: input.department_id ?? null,
      wage: input.wage ?? null,
      salary: input.salary ?? null,
      rev_share: input.rev_share ?? null,
    };

    const { error: teamError } = await admin
      .from("team_members")
      .insert(teamPayload);

    if (teamError) throw new Error(teamError.message);

    // 4) Fetch complete team member with joins
    const { data: fullMember, error: fetchError } = await admin
      .from("user_profiles")
      .select(TEAM_SELECT)
      .eq("profile_id", profileId)
      .single();

    if (fetchError) throw new Error(fetchError.message);

    revalidatePath("/team");
    return mapRowToTeamMember(fullMember);
    
  } catch (e: any) {
    // Rollback auth user if profile/team insert fails
    await admin.auth.admin.deleteUser(auth_user_id);
    throw new Error(e?.message ?? "Failed to create team member.");
  }
}

export async function patchTeamMember(
  profileId: string, 
  patch: Partial<TeamMember>
): Promise<TeamMember> {
  const supabase = await supabaseServer();

  // Split updates between user_profiles and team_members
  const profileAllowed: (keyof TeamMember)[] = [
    "first_name",
    "last_name",
    "display_name",
    "role_id",
  ];

  const teamAllowed: (keyof TeamMember)[] = [
    "department_id",
    "wage",
    "salary",
    "rev_share",
  ];

  const profilePatch: any = {};
  for (const k of profileAllowed) {
    if (k in patch) profilePatch[k] = (patch as any)[k];
  }

  const teamPatch: any = {};
  for (const k of teamAllowed) {
    if (k in patch) teamPatch[k] = (patch as any)[k];
  }

  // Update user_profiles if needed
  if (Object.keys(profilePatch).length > 0) {
    const { error: profileError } = await supabase
      .from("user_profiles")
      .update(profilePatch)
      .eq("profile_id", profileId);

    if (profileError) throw new Error(profileError.message);
  }

  // Update team_members if needed
  if (Object.keys(teamPatch).length > 0) {
    const { error: teamError } = await supabase
      .from("team_members")
      .update(teamPatch)
      .eq("profile_id", profileId);

    if (teamError) throw new Error(teamError.message);
  }

  // Fetch updated member
  const { data, error } = await supabase
    .from("user_profiles")
    .select(TEAM_SELECT)
    .eq("profile_id", profileId)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/team");
  return mapRowToTeamMember(data);
}