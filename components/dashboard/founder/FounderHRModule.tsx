import * as React from "react";
import { getAgencySettingsSingleton } from "@/lib/agency/queries";

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export default async function FounderHRModule() {
  const s = await getAgencySettingsSingleton();
  const employees = n(s?.employee_count);

  return (
    <section className="module-card" data-entity="team">
      <div className="module-card__top">
        <div className="module-card__title">HR</div>
        <div className="module-card__kicker">Founder</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Team size</div>
          <div className="module-metric-value">{employees}</div>
        </div>
      </div>
    </section>
  );
}
