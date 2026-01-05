// lib/profile/queries.ts
import { supabaseServer } from "@/lib/supabase/server";
import type { UserProfile, ProfileUpdatePayload, Department, Role } from "./types";

/**
 * Fetch a user profile by auth_user_id with role and department info
 */
export async function getProfileByAuthId(authUserId: string): Promise<UserProfile | null> {
  const supabase = await supabaseServer();

  console.log("getProfileByAuthId called with:", authUserId); // Debug

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      profile_id,
      auth_user_id,
      display_name,
      handle,
      role_id,
      roles:role_id ( id, name, slug ),
      department_id,
      departments:department_id ( id, name, slug ),
      wage,
      salary,
      rev_share,
      created_at,
      updated_at
    `)
    .eq("auth_user_id", authUserId)
    .single();

  console.log("Query result - data:", data, "error:", error); // Debug

  if (error) {
    console.error("Error fetching profile:", error);
    return null;
  }

  if (!data) return null;

  const row: any = data;

  return {
    id: row.profile_id, // ✅ Use profile_id as the main ID
    auth_user_id: row.auth_user_id,
    profile_id: row.profile_id,
    display_name: row.display_name ?? null,
    handle: row.handle ?? null,
    
    role_id: row.role_id,
    role_name: row.roles?.name ?? null,
    role_slug: row.roles?.slug ?? null,
    
    department_id: row.department_id ?? null,
    department_name: row.departments?.name ?? null,
    
    wage: row.wage ?? null,
    salary: row.salary ?? null,
    rev_share: row.rev_share ?? null,
    
    created_at: row.created_at,
    updated_at: row.updated_at,
  } as UserProfile;
}

/**
 * Fetch a user profile by profile ID
 */
export async function getProfileById(profileId: string): Promise<UserProfile | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      profile_id,
      auth_user_id,
      display_name,
      handle,
      role_id,
      roles:role_id ( id, name, slug ),
      department_id,
      departments:department_id ( id, name, slug ),
      wage,
      salary,
      rev_share,
      created_at,
      updated_at
    `)
    .eq("profile_id", profileId) // ✅ Use profile_id as the primary key
    .single();

  if (error) {
    console.error("Error fetching profile:", error);
    return null;
  }

  if (!data) return null;

  const row: any = data;

  return {
    id: row.profile_id, // ✅ Use profile_id as the main ID
    auth_user_id: row.auth_user_id,
    profile_id: row.profile_id,
    display_name: row.display_name ?? null,
    handle: row.handle ?? null,
    
    role_id: row.role_id,
    role_name: row.roles?.name ?? null,
    role_slug: row.roles?.slug ?? null,
    
    department_id: row.department_id ?? null,
    department_name: row.departments?.name ?? null,
    
    wage: row.wage ?? null,
    salary: row.salary ?? null,
    rev_share: row.rev_share ?? null,
    
    created_at: row.created_at,
    updated_at: row.updated_at,
  } as UserProfile;
}

/**
 * Update a user profile
 */
export async function updateProfile(
  profileId: string,
  updates: ProfileUpdatePayload
): Promise<{ success: boolean; error?: string }> {
  const supabase = await supabaseServer();

  const { error } = await supabase
    .from("user_profiles")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("profile_id", profileId); // ✅ Use profile_id as the primary key

  if (error) {
    console.error("Error updating profile:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Get all departments
 */
export async function getDepartments(): Promise<Department[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("departments")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching departments:", error);
    return [];
  }

  return data || [];
}

/**
 * Get all roles (excluding client role)
 */
export async function getRoles(): Promise<Role[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("roles")
    .select("*")
    .neq("slug", "client")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching roles:", error);
    return [];
  }

  return data || [];
}

/**
 * Get all non-client team members
 */
export async function getAllProfiles(): Promise<UserProfile[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      profile_id,
      auth_user_id,
      display_name,
      handle,
      role_id,
      roles:role_id!inner ( id, name, slug ),
      department_id,
      departments:department_id ( id, name, slug ),
      wage,
      salary,
      rev_share,
      created_at,
      updated_at
    `)
    .neq("roles.slug", "client")
    .order("display_name", { ascending: true });

  if (error) {
    console.error("Error fetching profiles:", error);
    return [];
  }

  return (data || []).map((row: any) => ({
    id: row.profile_id, // ✅ Use profile_id as the main ID
    auth_user_id: row.auth_user_id,
    profile_id: row.profile_id,
    display_name: row.display_name ?? null,
    handle: row.handle ?? null,
    
    role_id: row.role_id,
    role_name: row.roles?.name ?? null,
    role_slug: row.roles?.slug ?? null,
    
    department_id: row.department_id ?? null,
    department_name: row.departments?.name ?? null,
    
    wage: row.wage ?? null,
    salary: row.salary ?? null,
    rev_share: row.rev_share ?? null,
    
    created_at: row.created_at,
    updated_at: row.updated_at,
  })) as UserProfile[];
}