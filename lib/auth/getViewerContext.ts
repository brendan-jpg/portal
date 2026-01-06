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

  // Get user profile with role
  const { data: up, error: upErr } = await supabase
    .from("user_profiles")
    .select("profile_id, roles:role_id(slug)")
    .eq("auth_user_id", user.id)
    .single();

  if (upErr || !up) {
    console.error("getViewerContext: No user_profiles found for auth_user_id:", user.id);
    return null;
  }

  const roleSlug = (up as any)?.roles?.slug ?? null;
  const profileId: string = (up as any)?.profile_id ?? null;

  // If user is a client, get their company associations
  let companyIds: string[] = [];
  if (roleSlug === 'client') {
    // For clients, check if they have a contact record
    const { data: contact } = await supabase
      .from("contacts")
      .select("id")
      .eq("linked_user_id", user.id)
      .maybeSingle();

    const contactId = (contact as any)?.id;

    if (contactId) {
      // Get companies linked to this contact
      const { data: links } = await supabase
        .from("contact_companies")
        .select("company_id")
        .eq("contact_id", contactId);

      companyIds = (links ?? []).map((r: any) => r.company_id).filter(Boolean);
    }
  }

  return {
    authUserId: user.id,
    roleSlug,
    profileId,
    companyIds,
  };
}