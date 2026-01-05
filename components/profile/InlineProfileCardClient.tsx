// ========================================
// FILE PATH: components/profile/InlineProfileCardClient.tsx
// ========================================

"use client";

import * as React from "react";
import InlineProfileCard from "@/components/profile/InlineProfileCard";
import type { UserProfile } from "@/lib/profile/types";
import { patchProfile } from "@/lib/profile/actions";

type Option = { id: string; label: string };

type Props = {
  profile: UserProfile;
  departmentOptions: Option[];
  roleOptions: Option[];
  canEdit: boolean;
  canEditRole: boolean;
  canEditCompensation: boolean;
};

export default function InlineProfileCardClient({
  profile: initialProfile,
  departmentOptions,
  roleOptions,
  canEdit,
  canEditRole,
  canEditCompensation,
}: Props) {
  const [profile, setProfile] = React.useState(initialProfile);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  function onPatchProfile(profileId: string, patch: Partial<UserProfile>) {
    setProfile((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      try {
        const updated = await patchProfile(profileId, patch);
        setProfile(updated);
      } catch (e) {
        console.error("Failed to update profile:", e);
        // Revert on error
        setProfile(initialProfile);
      }
    });
  }

  return (
    <div className={isPending ? "is-saving" : undefined}>
      <InlineProfileCard
        profile={profile}
        departmentOptions={departmentOptions}
        roleOptions={roleOptions}
        canEdit={canEdit}
        canEditRole={canEditRole}
        canEditCompensation={canEditCompensation}
        onPatchProfile={onPatchProfile}
        isSaving={isPending}
      />
    </div>
  );
}