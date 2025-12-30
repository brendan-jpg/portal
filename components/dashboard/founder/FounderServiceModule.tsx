import * as React from "react";
import { getAgencySettingsSingleton } from "@/lib/agency/queries";

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export default async function FounderServiceModule() {
  const s = await getAgencySettingsSingleton();

  const projects = n(s?.active_projects_count);
  const openTasks = n(s?.open_tasks_count);

  return (
    <section className="module-card" data-entity="project">
      <div className="module-card__top">
        <div className="module-card__title">Service</div>
        <div className="module-card__kicker">Founder</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Projects</div>
          <div className="module-metric-value">{projects}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Open tasks</div>
          <div className="module-metric-value">{openTasks}</div>
        </div>
      </div>
    </section>
  );
}
