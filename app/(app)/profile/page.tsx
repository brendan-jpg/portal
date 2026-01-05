// ========================================
// FILE PATH: app/(app)/profile/page.tsx
// ========================================

import { notFound, redirect } from "next/navigation";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import { supabaseServer } from "@/lib/supabase/server";
import InlineProfileCardClient from "@/components/profile/InlineProfileCardClient";
import {
  getDepartments,
  getRoles,
} from "@/lib/profile/queries";

export const dynamic = 'force-dynamic';

export default async function CurrentUserProfilePage() {
  const viewer = await getViewerContext();
  
  if (!viewer) {
    redirect("/login");
  }

  const supabase = await supabaseServer();

  // Query user_profiles directly by auth_user_id
  // This works for BOTH internal team members AND external clients
  const { data: profileData, error } = await supabase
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
    .eq("auth_user_id", viewer.authUserId)
    .single();

  if (error) {
    console.error("Profile query error:", error);
    notFound();
  }

  if (!profileData) {
    console.error("No profile found for user:", viewer.authUserId);
    notFound();
  }

  const row: any = profileData;
  
  const profile = {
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
  };

  // Fetch departments and roles for dropdowns
  const [departmentOptions, roleOptions] = await Promise.all([
    getDepartments(),
    getRoles(),
  ]);

  // Determine permissions - own profile
  const isFounder = viewer.roleSlug?.toLowerCase() === "founder";
  const canEdit = true; // Always true for own profile
  const canEditRole = isFounder; // Only founders can change roles
  const canEditCompensation = isFounder; // Only founders can edit compensation

  return (
    <div className="page-grid" data-entity="profile" data-id={profile.id}>
      {/* LEFT (2/3): main content */}
      <div className="page-main">
        <div className="section-grid">
          <InlineProfileCardClient
            profile={profile}
            departmentOptions={departmentOptions.map((d) => ({ id: d.id, label: d.name }))}
            roleOptions={roleOptions.map((r) => ({ id: r.id, label: r.name }))}
            canEdit={canEdit}
            canEditRole={canEditRole}
            canEditCompensation={canEditCompensation}
          />
        </div>
      </div>

      {/* RIGHT (1/3): rail slot */}
      <aside className="page-side" id="profile-rail">
        {/* Future: Add profile-related modules here */}
        {/* Examples: Activity log, Recent tasks, Projects assigned, etc. */}
      </aside>
    </div>
  );
}