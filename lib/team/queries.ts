// lib/team/queries.ts
import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "./types";

const CLIENT_ROLE_NAME = "Client";

const TEAM_SELECT = `
  profile_id,
  auth_user_id,
  first_name,
  last_name,
  display_name,
  role_id,
  roles:role_id!inner ( id, name, slug ),
  created_at,
  updated_at,
  team_members!inner (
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
    
    role_id: row.role_id ?? null,
    role_name: row.roles?.name ?? null,
    role_slug: row.roles?.slug ?? null,
    
    department_id: tm.department_id ?? null,
    department_name: tm.departments?.name ?? null,
    
    wage: tm.wage ?? null,
    salary: tm.salary ?? null,
    rev_share: tm.rev_share ?? null,
    
    created_at: row.created_at,
    updated_at: row.updated_at,
    
    project_ids: Array.isArray((row as any).project_ids) ? (row as any).project_ids : undefined,
  } as TeamMember;
}

export async function getTeamMembers(): Promise<TeamMember[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(TEAM_SELECT)
    .neq("roles.name", CLIENT_ROLE_NAME)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapRowToTeamMember);
}

export async function getTeamPageData() {
  const supabase = await supabaseServer();

  const [teamRes, deptRes, roleRes, projectRes, linkRes] = await Promise.all([
    supabase
      .from("user_profiles")
      .select(TEAM_SELECT)
      .neq("roles.name", CLIENT_ROLE_NAME)
      .order("created_at", { ascending: false }),

    supabase.from("departments").select(`id, name`).order("name"),

    supabase
      .from("roles")
      .select(`id, name`)
      .neq("name", CLIENT_ROLE_NAME)
      .order("name"),

    supabase.from("projects").select(`id, display_name`).order("created_at"),
    supabase.from("project_employees").select(`project_id, user_id`),
  ]);

  if (teamRes.error) throw new Error(teamRes.error.message);
  if (deptRes.error) throw new Error(deptRes.error.message);
  if (roleRes.error) throw new Error(roleRes.error.message);
  if (projectRes.error) throw new Error(projectRes.error.message);
  if (linkRes.error) throw new Error(linkRes.error.message);

  // map user → project ids
  const projectsByUser = new Map<string, string[]>();
  for (const row of linkRes.data ?? []) {
    if (!row.user_id || !row.project_id) continue;
    const uid = String(row.user_id);
    const arr = projectsByUser.get(uid) ?? [];
    arr.push(String(row.project_id));
    projectsByUser.set(uid, arr);
  }

  const team = (teamRes.data ?? []).map((row: any) => {
    const member = mapRowToTeamMember(row);
    return {
      ...member,
      project_ids: row.auth_user_id
        ? projectsByUser.get(String(row.auth_user_id)) ?? []
        : [],
    };
  });

  return {
    team,
    departmentOptions: (deptRes.data ?? []).map((d: any) => ({
      id: d.id,
      label: d.name,
    })),
    roleOptions: (roleRes.data ?? []).map((r: any) => ({
      id: r.id,
      label: r.name,
    })),
    projectOptions: (projectRes.data ?? []).map((p: any) => ({
      id: p.id,
      label: p.display_name ?? p.id,
    })),
  };
}

export async function getTeamMemberById(profileId: string): Promise<TeamMember> {
  const supabase = await supabaseServer();

  if (!profileId || profileId === "undefined") {
    throw new Error(
      `getTeamMemberById called with invalid id: ${String(profileId)}`
    );
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .select(TEAM_SELECT)
    .eq("profile_id", profileId)
    .neq("roles.name", CLIENT_ROLE_NAME)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Team member not found for id=${profileId}`);

  return mapRowToTeamMember(data);
}