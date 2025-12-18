// lib/auth/getCurrentRoleSlug.ts
import { supabaseServer } from "@/lib/supabase/server";

export async function getCurrentRoleSlug(): Promise<string | null> {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) return null;

  const { data, error } = await supabase
    .from("user_profiles")
    .select("roles:role_id(slug)")
    .eq("auth_user_id", user.id)
    .single();

  if (error) return null;

  return (data as any)?.roles?.slug ?? null;
}
