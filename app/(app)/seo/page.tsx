// app/(app)/(clients)/seo/page.tsx
import * as React from "react";
import { redirect } from "next/navigation";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import CompanyAnalyticsSectionClient from "@/components/analytics/CompanyAnalyticsSectionClient";

export const dynamic = "force-dynamic";

export default async function SeoDataPage() {
  const viewer = await getViewerContext();

  if (!viewer) redirect("/login");

  if (viewer.roleSlug === "client") {
    const companyId = viewer.companyIds[0];
    if (!companyId) {
      throw new Error("Client user has no linked company");
    }

    return (
      <div className="page-grid" data-entity="base">
        <div className="page-main">
          <CompanyAnalyticsSectionClient companyId={companyId} />
        </div>

        <div className="page-side" />
      </div>
    );
  }

  // Optional: internal users could reuse this later
  return (
    <div className="page-grid" data-entity="base">
      <div className="page-main muted">SEO analytics not available.</div>
      <div className="page-side" />
    </div>
  );
}
