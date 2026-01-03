// components/dashboard/client/ClientReportingModule.tsx
import * as React from "react";
import Link from "next/link";

export default async function ClientReportingModule({
  companyId,
}: {
  companyId: string;
}) {
  // TODO: fetch latest report for companyId
  // const report = await getClientLatestReport(companyId);

  const latestRange = "—";
  const tasksCompleted = 0;

  return (
    <section className="module-card" data-entity="base">
      <div className="module-card__top">
        <div className="module-card__title">Reporting</div>
        <div className="module-card__kicker">Client</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Most recent cycle</div>
          <div className="module-metric-value">{latestRange}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Tasks completed</div>
          <div className="module-metric-value">{tasksCompleted}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Video</div>
          <div className="module-metric-value muted">—</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">PDF</div>
          <div className="module-metric-value muted">—</div>
        </div>
      </div>

      <div className="module-card__footer">
        <Link className="module-card__link" href="/reports">
          View reports
        </Link>
      </div>
    </section>
  );
}
