// ========================================
// FILE PATH: app/(app)/profile/[id]/page.tsx
// ========================================

import { notFound, redirect } from "next/navigation";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import InlineProfileCardClient from "@/components/profile/InlineProfileCardClient";
import {
  getProfileById,
  getDepartments,
  getRoles,
} from "@/lib/profile/queries";

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProfilePageRoute({ params }: PageProps) {
  const { id } = await params;
  
  if (!id || id === "undefined") notFound();
  
  const viewer = await getViewerContext();
  
  if (!viewer) {
    redirect("/login");
  }

  // Fetch the profile being viewed by profile_id
  const [profile, departmentOptions, roleOptions] = await Promise.all([
    getProfileById(id),
    getDepartments(),
    getRoles(),
  ]);
  
  if (!profile) {
    notFound();
  }

  // Permission checks
  const isOwnProfile = viewer.authUserId === profile.auth_user_id;
  const isFounder = viewer.roleSlug?.toLowerCase() === "founder";
  const isClient = viewer.roleSlug?.toLowerCase() === "client";
  const profileIsClient = profile.role_slug?.toLowerCase() === "client";

  // Block clients from viewing other profiles
  if (isClient && !isOwnProfile) {
    notFound();
  }

  // Block team from viewing client profiles (unless founder)
  if (!isFounder && !isClient && profileIsClient && !isOwnProfile) {
    notFound();
  }

  // Determine permissions
  const canEdit = isOwnProfile || isFounder;
  const canEditRole = isFounder;
  const canEditCompensation = isFounder;

  return (
    <div className="page-grid" data-entity="profile" data-id={id}>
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