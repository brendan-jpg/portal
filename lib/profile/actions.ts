// lib/profile/actions.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { UserProfile } from "@/lib/profile/types";
import { revalidatePath } from "next/cache";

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
  } as UserProfile;
}

export async function patchProfile(
  profileId: string,
  patch: Partial<UserProfile>
): Promise<UserProfile> {
  const supabase = await supabaseServer();

  const allowed: (keyof UserProfile)[] = [
    "first_name",
    "last_name",
    "display_name",
    "handle",
    "role_id",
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