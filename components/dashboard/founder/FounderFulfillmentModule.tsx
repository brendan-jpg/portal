import * as React from "react";
import { getAgencySettingsSingleton } from "@/lib/agency/queries";

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export default async function FounderFulfillmentModule() {
  const s = await getAgencySettingsSingleton();

  const projects = n(s?.active_projects_count);
  const openTasks = n(s?.open_tasks_count);

  return (
    <section className="card" data-entity="project">
      <div className="card__top">
        <div className="card__title">Fulfillment</div>
        <div className="card__kicker">Founder</div>
      </div>

      <div className="card__body">
        <div className="metric-row">
          <div className="metric-label">Projects</div>
          <div className="metric-value">{projects}</div>
        </div>

        <div className="metric-row">
          <div className="metric-label">Open tasks</div>
          <div className="metric-value">{openTasks}</div>
        </div>
      </div>
    </section>
  );
}
