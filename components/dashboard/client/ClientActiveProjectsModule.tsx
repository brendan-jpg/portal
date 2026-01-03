// components/dashboard/client/ClientActiveProjectsModule.tsx
import * as React from "react";
import Link from "next/link";

export default async function ClientActiveProjectsModule({
  companyId,
}: {
  companyId: string;
}) {
  // TODO: fetch active projects scoped to companyId
  // const projects = await getClientActiveProjects(companyId);

  const activeCount = 0; // placeholder

  return (
    <section className="module-card" data-entity="project">
      <div className="module-card__top">
        <div className="module-card__title">Projects</div>
        <div className="module-card__kicker">Client</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Active projects</div>
          <div className="module-metric-value">{activeCount}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Current focus</div>
          <div className="module-metric-value muted">—</div>
        </div>
      </div>

      <div className="module-card__footer">
        <Link className="module-card__link" href="/projects">
          View projects
        </Link>
      </div>
    </section>
  );
}
