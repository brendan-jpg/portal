"use client";

import * as React from "react";
import AnalyticsSummaryPanel from "./panels/AnalyticsSummaryPanel";
import AnalyticsTopPagesPanel from "./panels/AnalyticsTopPagesPanel";
import AnalyticsChannelsPanel from "./panels/AnalyticsChannelsPanel";


export type RangeKey = "this_month" | "last_month" | "last_30_days" | "last_6_months";

const RANGE_LABELS: Record<RangeKey, string> = {
  this_month: "This month",
  last_month: "Last month",
  last_30_days: "Last 30 days",
  last_6_months: "Last 6 months",
};

export default function CompanyAnalyticsDashboard({ companyId }: { companyId: string }) {
  const [range, setRange] = React.useState<RangeKey>("last_30_days");

  return (
    <div className="pm-ga4-panels">
      {/* Range toggle card */}
      <div className="pm-ga4-panel">
        <div className="pm-client-dash-data-card pm-card" style={{ minHeight: "unset" }}>
          <div className="pm-ga4-card-header" style={{ marginBottom: 0 }}>
            <div className="pm-ga4-card-title">Analytics</div>

            <div style={{ display: "flex", gap: "var(--pm-gap-s)", flexWrap: "wrap" }}>
              {(Object.keys(RANGE_LABELS) as RangeKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={k === range ? "pm-btn is-active" : "pm-btn"}
                  onClick={() => setRange(k)}
                >
                  {RANGE_LABELS[k]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ONE panel → THREE cards */}
      <div className="pm-ga4-panel">
        <AnalyticsSummaryPanel companyId={companyId} range={range} />
        <AnalyticsTopPagesPanel companyId={companyId} range={range} />
        <AnalyticsChannelsPanel companyId={companyId} range={range} />
      </div>
    </div>
  );
}
