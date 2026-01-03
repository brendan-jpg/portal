// app/(app)/page.tsx
import * as React from "react";
import { redirect } from "next/navigation";
import FounderDashboard from "@/components/dashboard/layouts/FounderDashboard";
import ClientDashboard from "@/components/dashboard/layouts/ClientDashboard";
import { getViewerContext } from "@/lib/auth/getViewerContext";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const viewer = await getViewerContext();

  if (!viewer) redirect("/login");

  if (viewer.roleSlug === "client") {
    if (!viewer.companyIds?.length) {
      throw new Error(
        "Client user has no company link (contact_companies) for their profile_id"
      );
    }

    return <ClientDashboard companyIds={viewer.companyIds} />;
  }

  return <FounderDashboard />;
}
