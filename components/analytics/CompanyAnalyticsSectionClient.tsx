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

export default function CompanyAnalyticsSectionClient({ companyId }: { companyId: string }) {
  const [range, setRange] = React.useState<RangeKey>("last_30_days");

  return (
    <section data-entity="company">
        {/* Header row with filters */}
        <div className="section-label" style={{ justifyContent: "space-between", gap: "var(--gap-s)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--gap-s)" }}>
            <span className="related-section-label__text">Analytics</span>
            <span className="divider" />
          </div>

          <div style={{ display: "flex", gap: "var(--gap-s)", flexWrap: "wrap" }}>
            {(Object.keys(RANGE_LABELS) as RangeKey[]).map((k) => (
              <button
                key={k}
                type="button"
                className={k === range ? "btn is-active" : "btn"}
                aria-pressed={k === range}
                onClick={() => setRange(k)}
              >
                {RANGE_LABELS[k]}
              </button>
            ))}
          </div>
        </div>

        {/* ONE panel wrapper → THREE cards */}
        <div className="ga4-panel">
          <AnalyticsSummaryPanel companyId={companyId} range={range} />
          <AnalyticsTopPagesPanel companyId={companyId} range={range} />
          <AnalyticsChannelsPanel companyId={companyId} range={range} />
        </div>
    </section>
  );
}
