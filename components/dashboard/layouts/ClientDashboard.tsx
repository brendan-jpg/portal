// components/dashboard/layouts/ClientDashboard.tsx
import * as React from "react";

import ClientActiveProjectsModule from "@/components/dashboard/client/ClientActiveProjectsModule";
import ClientReportingModule from "@/components/dashboard/client/ClientReportingModule";
import ClientUploadsModule from "@/components/dashboard/client/ClientUploadsModule";
import ClientCompaniesModule from "@/components/dashboard/client/ClientCompaniesModule";

export default async function ClientDashboard({
  companyIds,
}: {
  companyIds: string[];
}) {
  const companyId = companyIds[0] ?? null;

  if (!companyId) {
    return (
      <div className="page-grid" data-entity="base">
        <div className="page-main">
          <section className="module-card" data-entity="company">
            <div className="module-card__top">
              <div className="module-card__title">Company</div>
              <div className="module-card__kicker">Client</div>
            </div>
            <div className="module-card__body">
              <div className="module-metric-row">
                <div className="module-metric-label">Status</div>
                <div className="module-metric-value muted">
                  No linked companies
                </div>
              </div>
            </div>
          </section>
        </div>
        <div className="page-side" />
      </div>
    );
  }

  return (
    <div className="page-grid" data-entity="base">
      {/* LEFT COLUMN */}
      <div className="page-main">
        <div className="modules-grid">
          <ClientCompaniesModule companyIds={companyIds} />
          <ClientActiveProjectsModule companyId={companyId} />
          <ClientReportingModule companyId={companyId} />
          <ClientUploadsModule companyId={companyId} />
        </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className="page-side">{/* later: quick links, announcements */}</div>
    </div>
  );
}
