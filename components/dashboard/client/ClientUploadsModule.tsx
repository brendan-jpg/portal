// components/dashboard/client/ClientUploadsModule.tsx
import * as React from "react";
import Link from "next/link";

export default async function ClientUploadsModule({
  companyId,
}: {
  companyId: string;
}) {
  // placeholder until upload flow exists
  const lastUpload = "—";

  return (
    <section className="module-card" data-entity="base">
      <div className="module-card__top">
        <div className="module-card__title">Files</div>
        <div className="module-card__kicker">Client</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Last upload</div>
          <div className="module-metric-value">{lastUpload}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Report PDFs</div>
          <div className="module-metric-value muted">—</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Signed proposal</div>
          <div className="module-metric-value muted">—</div>
        </div>
      </div>

      <div className="module-card__footer">
        <Link className="module-card__link" href="/files">
          View files
        </Link>
      </div>
    </section>
  );
}
