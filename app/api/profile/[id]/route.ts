// ========================================
// FILE PATH: app/api/profile/[id]/route.ts
// ========================================

import { NextRequest, NextResponse } from "next/server";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import { updateProfile, getProfileById, getProfileByAuthId } from "@/lib/profile/queries";
import type { ProfileUpdatePayload } from "@/lib/profile/types";

/**
 * PATCH /api/profile/[id]
 * Update a user profile
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get current user context using your existing auth helper
    const viewer = await getViewerContext();
    
    if (!viewer) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get the profile being updated
    const profile = await getProfileById(params.id);
    
    if (!profile) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 }
      );
    }

    // Check permissions
    const isOwnProfile = viewer.authUserId === profile.auth_user_id;
    const isFounder = viewer.roleSlug?.toLowerCase() === "founder";

    if (!isOwnProfile && !isFounder) {
      return NextResponse.json(
        { error: "Forbidden: You can only edit your own profile or be a founder" },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const updates: ProfileUpdatePayload = {};

    // Personal info - can be updated by owner or founder
    if (body.display_name !== undefined) {
      updates.display_name = body.display_name;
    }
    if (body.handle !== undefined) {
      updates.handle = body.handle;
    }

    // Role - only founder can update
    if (body.role_id !== undefined) {
      if (!isFounder) {
        return NextResponse.json(
          { error: "Only founders can update roles" },
          { status: 403 }
        );
      }
      updates.role_id = body.role_id;
    }

    // Department - can be updated by owner or founder
    if (body.department_id !== undefined) {
      updates.department_id = body.department_id;
    }

    // Compensation - only founder can update
    if (body.wage !== undefined || body.salary !== undefined || body.rev_share !== undefined) {
      if (!isFounder) {
        return NextResponse.json(
          { error: "Only founders can update compensation" },
          { status: 403 }
        );
      }
      
      if (body.wage !== undefined) updates.wage = body.wage;
      if (body.salary !== undefined) updates.salary = body.salary;
      if (body.rev_share !== undefined) updates.rev_share = body.rev_share;
    }

    // Perform the update
    const result = await updateProfile(params.id, updates);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to update profile" },
        { status: 500 }
      );
    }

    // Fetch and return the updated profile
    const updatedProfile = await getProfileById(params.id);

    return NextResponse.json({
      success: true,
      profile: updatedProfile,
    });

  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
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
    // Get current user context using your existing auth helper
    const viewer = await getViewerContext();
    
    if (!viewer) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const profile = await getProfileById(params.id);
    
    if (!profile) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 }
      );
    }

    // Check permissions for viewing compensation
    const isOwnProfile = viewer.authUserId === profile.auth_user_id;
    const isFounder = viewer.roleSlug?.toLowerCase() === "founder";

    // Hide compensation unless viewing own profile or is founder
    if (!isOwnProfile && !isFounder) {
      profile.wage = null;
      profile.salary = null;
      profile.rev_share = null;
    }

    return NextResponse.json({
      success: true,
      profile,
    });

  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}