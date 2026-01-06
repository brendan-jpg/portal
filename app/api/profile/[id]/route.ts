// ========================================
// FILE PATH: app/api/profile/[id]/route.ts
// FULL REPLACE (aligned to lib/profile/types.ts + dept/comp moved to team_members)
// ========================================

import { NextRequest, NextResponse } from "next/server";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import { getProfileById, updateProfile } from "@/lib/profile/queries";
import type { ProfileUpdatePayload } from "@/lib/profile/types";
import { supabaseServer } from "@/lib/supabase/server";

type TeamMemberPatch = {
  department_id?: string | null;
  wage?: number | null;
  salary?: number | null;
  rev_share?: number | null;
};

async function patchTeamMemberByProfileId(profileId: string, patch: TeamMemberPatch) {
  const supabase = await supabaseServer();

  // Ensure a team_members row exists, then update.
  // Clients may not have a team_members row.
  const { data: existing, error: selErr } = await supabase
    .from("team_members")
    .select("id, profile_id")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (selErr) return { success: false as const, error: selErr.message };

  if (!existing) {
    // Create if we have anything meaningful to store
    const shouldCreate =
      patch.department_id !== undefined ||
      patch.wage !== undefined ||
      patch.salary !== undefined ||
      patch.rev_share !== undefined;

    if (!shouldCreate) return { success: true as const };

    const { error: insErr } = await supabase.from("team_members").insert({
      profile_id: profileId,
      department_id: patch.department_id ?? null,
      wage: patch.wage ?? null,
      salary: patch.salary ?? null,
      rev_share: patch.rev_share ?? null,
    });

    if (insErr) return { success: false as const, error: insErr.message };
    return { success: true as const };
  }

  const { error: updErr } = await supabase
    .from("team_members")
    .update(patch)
    .eq("profile_id", profileId);

  if (updErr) return { success: false as const, error: updErr.message };
  return { success: true as const };
}

/**
 * PATCH /api/profile/[id]
 * Update a user profile (+ team_members fields when present)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const viewer = await getViewerContext();

    if (!viewer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // The profile being updated (by profile_id)
    const profile = await getProfileById(params.id);

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Permissions
    const isOwnProfile = viewer.authUserId === profile.auth_user_id;
    const isFounder = viewer.roleSlug?.toLowerCase() === "founder";

    if (!isOwnProfile && !isFounder) {
      return NextResponse.json(
        { error: "Forbidden: You can only edit your own profile or be a founder" },
        { status: 403 }
      );
    }

    const body = await request.json();

    // =========================
    // user_profiles updates
    // =========================
    const updates: ProfileUpdatePayload = {};

    // personal info (owner or founder)
    if (body.first_name !== undefined) updates.first_name = body.first_name;
    if (body.last_name !== undefined) updates.last_name = body.last_name;
    if (body.display_name !== undefined) updates.display_name = body.display_name;
    if (body.handle !== undefined) updates.handle = body.handle;

    // role (founder only)
    if (body.role_id !== undefined) {
      if (!isFounder) {
        return NextResponse.json({ error: "Only founders can update roles" }, { status: 403 });
      }
      updates.role_id = body.role_id;
    }

    // =========================
    // team_members updates
    // =========================
    const tmPatch: TeamMemberPatch = {};

    // department (owner or founder) -> TEAM MEMBERS NOW
    if (body.department_id !== undefined) {
      tmPatch.department_id = body.department_id;
    }

    // comp (founder only) -> TEAM MEMBERS NOW
    if (
      body.wage !== undefined ||
      body.salary !== undefined ||
      body.rev_share !== undefined
    ) {
      if (!isFounder) {
        return NextResponse.json(
          { error: "Only founders can update compensation" },
          { status: 403 }
        );
      }
      if (body.wage !== undefined) tmPatch.wage = body.wage;
      if (body.salary !== undefined) tmPatch.salary = body.salary;
      if (body.rev_share !== undefined) tmPatch.rev_share = body.rev_share;
    }

    // 1) Update user_profiles if needed
    const hasProfileUpdates = Object.keys(updates).length > 0;
    if (hasProfileUpdates) {
      const result = await updateProfile(params.id, updates);
      if (!result.success) {
        return NextResponse.json(
          { error: result.error || "Failed to update profile" },
          { status: 500 }
        );
      }
    }

    // 2) Update team_members if needed
    const hasTeamUpdates = Object.keys(tmPatch).length > 0;
    if (hasTeamUpdates) {
      const tmRes = await patchTeamMemberByProfileId(params.id, tmPatch);
      if (!tmRes.success) {
        return NextResponse.json(
          { error: tmRes.error || "Failed to update team member record" },
          { status: 500 }
        );
      }
    }

    // Return the updated profile view (whatever getProfileById returns)
    const updatedProfile = await getProfileById(params.id);

    return NextResponse.json({
      success: true,
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * GET /api/profile/[id]
 * Get a user profile
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const viewer = await getViewerContext();

    if (!viewer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await getProfileById(params.id);

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Check permissions for viewing compensation (team_members fields may be present in getProfileById output)
    const isOwnProfile = viewer.authUserId === profile.auth_user_id;
    const isFounder = viewer.roleSlug?.toLowerCase() === "founder";

    // Hide comp unless own or founder (only if these props exist on the returned object)
    if (!isOwnProfile && !isFounder) {
      (profile as any).wage = null;
      (profile as any).salary = null;
      (profile as any).rev_share = null;
    }

    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
