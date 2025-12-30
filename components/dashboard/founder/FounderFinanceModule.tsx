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
    <section className="module-card" data-entity="base">
      <div className="module-card__top">
        <div className="module-card__title">Finance</div>
        <div className="module-card__kicker">Founder</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Revenue</div>
          <div className="module-metric-value">
            ${total.toLocaleString()}
          </div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Payroll</div>
          <div className="module-metric-value">
            ${payroll.toLocaleString()}
          </div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Profit</div>
          <div className="module-metric-value">
            ${profit.toLocaleString()}
          </div>
        </div>
      </div>
    </section>
  );
}
