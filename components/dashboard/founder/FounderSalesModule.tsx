import * as React from "react";
import { getAgencySettingsSingleton } from "@/lib/agency/queries";

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export default async function FounderSalesModule() {
  const s = await getAgencySettingsSingleton();

  const totalLeads = n(s?.total_leads);
  const pipeline = n(s?.pipeline_mrr);
  const totalWon = n(s?.total_mrr);
  const perStage = s?.deals_per_stage ?? {};

  return (
    <div className="module-card">
      <div className="module-card-header">
        <span className="module-card-title">Sales</span>
      </div>

      <div className="module-card-body">
        <div className="module-metric-row">
          <div className="module-metric-label">Total leads</div>
          <div className="module-metric-value">{totalLeads}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Pipeline value</div>
          <div className="module-metric-value">
            ${pipeline.toLocaleString()}
          </div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Closed-won value</div>
          <div className="module-metric-value">
            ${totalWon.toLocaleString()}
          </div>
        </div>

        <div className="module-divider" />

        <div className="module-muted" style={{ marginBottom: 8 }}>
          Deals by stage
        </div>

        {Object.entries(perStage).length ? (
          <div className="module-mini-list">
            {Object.entries(perStage).map(([stage, count]) => (
              <div key={stage} className="module-mini-row">
                <div className="module-mini-label">{stage}</div>
                <div className="module-mini-value">{count}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="module-muted">No deals yet.</p>
        )}
      </div>
    </div>
  );
}
