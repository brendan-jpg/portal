// ========================================
// FILE PATH: lib/profile/queries.ts
// FULL REPLACE
// - Adds updateProfile export (fixes your route import error)
// - Keeps UserProfile type exactly as you defined it (NO dept/comp here)
// ========================================

import { supabaseServer } from "@/lib/supabase/server";
import type { UserProfile, Department, Role, ProfileUpdatePayload } from "./types";

const PROFILE_SELECT = `
  profile_id,
  auth_user_id,
  first_name,
  last_name,
  display_name,
  handle,
  role_id,
  roles:role_id ( id, name, slug ),
  created_at,
  updated_at
`;

function mapRowToProfile(row: any): UserProfile {
  return {
    id: row.profile_id,
    auth_user_id: row.auth_user_id,
    profile_id: row.profile_id,

    first_name: row.first_name ?? null,
    last_name: row.last_name ?? null,
    display_name: row.display_name ?? null,
    handle: row.handle ?? null,

    role_id: row.role_id ?? null,
    role_name: row.roles?.name ?? null,
    role_slug: row.roles?.slug ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Fetch a user profile by auth_user_id
 */
export async function getProfileByAuthId(authUserId: string): Promise<UserProfile | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(PROFILE_SELECT)
    .eq("auth_user_id", authUserId)
    .single();

  if (error) {
    console.error("Error fetching profile:", error);
    return null;
  }

  if (!data) return null;

  return mapRowToProfile(data);
}

/**
 * Fetch a user profile by profile_id
 */
export async function getProfileById(profileId: string): Promise<UserProfile | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(PROFILE_SELECT)
    .eq("profile_id", profileId)
    .single();

  if (error) {
    console.error("Error fetching profile:", error);
    return null;
  }

  if (!data) return null;

  return mapRowToProfile(data);
}

/**
 * Update a user profile by profile_id
 * (Only updates columns that exist on user_profiles; dept/comp live in team_members.)
 */
export async function updateProfile(
  profileId: string,
  patch: ProfileUpdatePayload
): Promise<{ success: boolean; error?: string }> {
  const supabase = await supabaseServer();

  // Only allow updating known columns (defensive)
  const clean: ProfileUpdatePayload = {};
  if ("first_name" in patch) clean.first_name = patch.first_name ?? null;
  if ("last_name" in patch) clean.last_name = patch.last_name ?? null;
  if ("display_name" in patch) clean.display_name = patch.display_name ?? null;
  if ("handle" in patch) clean.handle = patch.handle ?? null;
  if ("role_id" in patch) clean.role_id = patch.role_id ?? null;

  const { error } = await supabase
    .from("user_profiles")
    .update(clean)
    .eq("profile_id", profileId);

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

  return (data || []) as Department[];
}

/**
 * Get all roles
 */
export async function getRoles(): Promise<Role[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("roles")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching roles:", error);
    return [];
  }

  return (data || []) as Role[];
}

/**
 * Get all user profiles (for admin views)
 */
export async function getAllProfiles(): Promise<UserProfile[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(PROFILE_SELECT)
    .order("display_name", { ascending: true });

  if (error) {
    console.error("Error fetching profiles:", error);
    return [];
  }

  return (data || []).map(mapRowToProfile);
}
