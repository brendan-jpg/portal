// ========================================
// FILE PATH: app/(app)/profile/page.tsx
// FULL REPLACE (aligned to lib/profile/types.ts)
// ========================================

import { notFound, redirect } from "next/navigation";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import { supabaseServer } from "@/lib/supabase/server";
import InlineProfileCardClient from "@/components/profile/InlineProfileCardClient";
import type { UserProfile } from "@/lib/profile/types";
import { getDepartments, getRoles } from "@/lib/profile/queries";

export const dynamic = "force-dynamic";

export default async function CurrentUserProfilePage() {
  const viewer = await getViewerContext();

  if (!viewer) {
    redirect("/login");
  }

  const supabase = await supabaseServer();

  // Query user_profiles directly by auth_user_id
  // This works for BOTH internal team members AND external clients
  // NOTE: department + comp are team_members now, and are intentionally NOT fetched here
  const { data, error } = await supabase
    .from("user_profiles")
    .select(
      `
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
    `
    )
    .eq("auth_user_id", viewer.authUserId)
    .single();

  if (error) {
    console.error("Profile query error:", error);
    notFound();
  }

  if (!data) {
    console.error("No profile found for user:", viewer.authUserId);
    notFound();
  }

  const row: any = data;

  const profile: UserProfile = {
    id: row.profile_id, // for your UI, id === profile_id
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

  // Fetch departments and roles for dropdowns
  // (departments may still be used elsewhere on the profile UI, even though profile itself has no department_id now)
  const [departments, roles] = await Promise.all([getDepartments(), getRoles()]);

  const currentUserRole = viewer.roleSlug ?? "client";
  const currentUserAuthId = viewer.authUserId;

  // Permissions - own profile page
  const isFounder = currentUserRole.toLowerCase() === "founder";
  const canEdit = true;
  const canEditRole = isFounder;

  return (
    <div className="page-grid" data-entity="profile" data-id={profile.id}>
      {/* LEFT (2/3): main content */}
      <div className="page-main">
        <div className="section-grid">
          <InlineProfileCardClient
            profile={profile}
            // InlineProfileCardClient currently expects options arrays.
            // Provide them from the canonical lists.
            departmentOptions={departments.map((d) => ({
              id: d.id,
              label: d.name,
            }))}
            roleOptions={roles.map((r) => ({ id: r.id, label: r.name }))}
            canEdit={canEdit}
            canEditRole={canEditRole}
            // department/comp edit is now team_members; keep false here unless your component supports it
            canEditCompensation={isFounder}
          />
        </div>
      </div>

      {/* RIGHT (1/3): rail slot */}
      <aside className="page-side" id="profile-rail" />
    </div>
  );
}
