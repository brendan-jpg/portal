// app/(app)/reports/page.tsx
import * as React from "react";
import { redirect } from "next/navigation";

import { getViewerContext } from "@/lib/auth/getViewerContext";
import ClientReportsPage from "@/components/reports/client/ClientReportsPage";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const viewer = await getViewerContext();
  if (!viewer) redirect("/login");

  if (viewer.roleSlug === "client") {
    if (!viewer.companyIds.length) {
      throw new Error("Client user has no linked companies.");
    }
    return <ClientReportsPage companyIds={viewer.companyIds} />;
  }

  // Wire your internal reports UI here later (unchanged approach like /projects)
  return (
    <div className="page-grid" data-entity="base">
      <div className="page-main muted">TODO: internal Reports page</div>
      <div className="page-side" />
    </div>
  );
}
