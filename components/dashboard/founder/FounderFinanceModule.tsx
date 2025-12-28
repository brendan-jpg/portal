import * as React from "react";
import { getAgencySettingsSingleton } from "@/lib/agency/queries";

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export default async function FounderFinanceModule() {
  const s = await getAgencySettingsSingleton();

  const total = n(s?.total_mrr);
  const payroll = n(s?.total_payroll);
  const profit = n(s?.total_profit); // currently 0 by design

  return (
    <section className="card" data-entity="base">
      <div className="card__top">
        <div className="card__title">Finance</div>
        <div className="card__kicker">Founder</div>
      </div>

      <div className="card__body">
        <div className="metric-row">
          <div className="metric-label">Closed-won value</div>
          <div className="metric-value">${total.toLocaleString()}</div>
        </div>

        <div className="metric-row">
          <div className="metric-label">Payroll</div>
          <div className="metric-value">${payroll.toLocaleString()}</div>
        </div>

        <div className="metric-row">
          <div className="metric-label">Profit</div>
          <div className="metric-value">${profit.toLocaleString()}</div>
        </div>
      </div>
    </section>
  );
}
