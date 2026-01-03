// lib/auth/getViewerContext.ts
import "server-only";
import { supabaseServer } from "@/lib/supabase/server";

export type ViewerContext = {
  authUserId: string;
  roleSlug: string | null;
  profileId: string | null;
  companyIds: string[];
};

export async function getViewerContext(): Promise<ViewerContext | null> {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) return null;

  const { data: up, error: upErr } = await supabase
    .from("user_profiles")
    .select("profile_id, roles:role_id(slug)")
    .eq("auth_user_id", user.id)
    .single();

  const roleSlug = (up as any)?.roles?.slug ?? null;
  let profileId: string | null = (up as any)?.profile_id ?? null;

  // Fallback: if profileId is wrong/missing, derive it from contacts.linked_user_id
  if (profileId) {
    const { data: contactCheck } = await supabase
      .from("contacts")
      .select("id")
      .eq("id", profileId)
      .maybeSingle();

    if (!contactCheck) profileId = null;
  }

  if (!profileId) {
    const { data: contact } = await supabase
      .from("contacts")
      .select("id")
      .eq("linked_user_id", user.id)
      .maybeSingle();

    profileId = (contact as any)?.id ?? null;
  }

  let companyIds: string[] = [];
  if (profileId) {
    const { data: links } = await supabase
      .from("contact_companies")
      .select("company_id")
      .eq("contact_id", profileId);

    companyIds = (links ?? []).map((r: any) => r.company_id).filter(Boolean);
  }

  return {
    authUserId: user.id,
    roleSlug,
    profileId,
    companyIds,
  };
}
