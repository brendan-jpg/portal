import { supabaseServer } from "@/lib/supabase/server";
import type { TeamMember } from "./types";

const CLIENT_ROLE_NAME = "Client"; // <-- change if your role is named differently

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
      roles:role_id!inner ( id, name ),
      departments:department_id ( id, name )
    `)
    .neq("roles.name", CLIENT_ROLE_NAME) // ✅ exclude clients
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

export async function getTeamPageData() {
  const supabase = await supabaseServer();

  const [teamRes, deptRes, roleRes, projectRes, linkRes] = await Promise.all([
    supabase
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
        roles:role_id!inner ( name ),
        departments:department_id ( name )
      `)
      .neq("roles.name", CLIENT_ROLE_NAME) // ✅ exclude clients
      .order("created_at", { ascending: false }),

    supabase.from("departments").select(`id, name`).order("name"),

    // ✅ exclude client role from dropdown options too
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

  const team = (teamRes.data ?? []).map((row: any) => ({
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

    project_ids: row.auth_user_id
      ? projectsByUser.get(String(row.auth_user_id)) ?? []
      : [],
  }));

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
      roles:role_id!inner ( id, name ),
      departments:department_id ( id, name )
    `)
    .eq("profile_id", profileId)
    .neq("roles.name", CLIENT_ROLE_NAME) // ✅ prevent fetching clients by id on team routes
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
