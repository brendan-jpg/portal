import * as React from "react";
import { getAgencySettingsSingleton } from "@/lib/agency/queries";

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export default async function FounderHRModule() {
  const s = await getAgencySettingsSingleton();
  const employees = n(s?.employee_count);

  return (
    <section className="card" data-entity="team">
      <div className="card__top">
        <div className="card__title">HR</div>
        <div className="card__kicker">Founder</div>
      </div>

      <div className="card__body">
        <div className="metric-row">
          <div className="metric-label">Team size</div>
          <div className="metric-value">{employees}</div>
        </div>
      </div>
    </section>
  );
}
