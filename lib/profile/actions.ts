// ========================================
// FILE PATH: lib/profile/actions.ts
// ========================================

"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { UserProfile } from "@/lib/profile/types";
import { revalidatePath } from "next/cache";

const PROFILE_SELECT = `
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
`;

function mapRowToProfile(row: any): UserProfile {
  return {
    id: row.profile_id,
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

export async function patchProfile(
  profileId: string,
  patch: Partial<UserProfile>
): Promise<UserProfile> {
  const supabase = await supabaseServer();

  const allowed: (keyof UserProfile)[] = [
    "display_name",
    "handle",
    "role_id",
    "department_id",
    "wage",
    "salary",
    "rev_share",
  ];

  const safePatch: Partial<UserProfile> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .update(safePatch)
    .eq("profile_id", profileId)
    .select(PROFILE_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/profile");
  revalidatePath(`/profile/${profileId}`);
  
  return mapRowToProfile(data);
}