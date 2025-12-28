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
    <div className="card">
      <div className="card-header">
        <span className="card-title">Sales</span>
      </div>

      <div className="card-body">
        <div className="metric-row">
          <div className="metric-label">Total leads</div>
          <div className="metric-value">{totalLeads}</div>
        </div>

        <div className="metric-row">
          <div className="metric-label">Pipeline value</div>
          <div className="metric-value">${pipeline.toLocaleString()}</div>
        </div>

        <div className="metric-row">
          <div className="metric-label">Closed-won value</div>
          <div className="metric-value">${totalWon.toLocaleString()}</div>
        </div>

        <div className="divider" />

        <div className="muted" style={{ marginBottom: 8 }}>
          Deals by stage
        </div>

        {Object.entries(perStage).length ? (
          <div className="mini-list">
            {Object.entries(perStage).map(([stage, count]) => (
              <div key={stage} className="mini-row">
                <div className="mini-label">{stage}</div>
                <div className="mini-value">{count}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">No deals yet.</p>
        )}
      </div>
    </div>
  );
}
