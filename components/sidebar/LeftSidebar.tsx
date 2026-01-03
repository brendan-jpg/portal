// components/sidebar/LeftSidebar.tsx
import * as React from "react";
import { getCurrentRoleSlug } from "@/lib/auth/getCurrentRoleSlug";
import { LeftSidebarClient } from "./LeftSidebarClient";

export async function LeftSidebar() {
  const roleSlug = await getCurrentRoleSlug();
  return <LeftSidebarClient roleSlug={roleSlug} />;
}
