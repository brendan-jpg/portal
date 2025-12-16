"use client";

import useSWR from "swr";
import type { RangeKey } from "../CompanyAnalyticsDashboard";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function AnalyticsTopPagesPanel({
  companyId,
  range,
}: {
  companyId: string;
  range: RangeKey;
}) {
  const { data, error } = useSWR(
    `/api/companies/${companyId}/analytics/top-pages?range=${range}&limit=10`,
    fetcher
  );

  if (error) return <div className="pm-muted">Error loading top pages</div>;
  if (!data) return <div className="pm-muted">Loading top pages…</div>;

  return (
    <div className="pm-client-dash-data-card pm-card">
      <div className="pm-ga4-card-header">
        <div className="pm-ga4-card-title">Top Pages</div>
        <div className="pm-ga4-date-value">
          {data.startDate} → {data.endDate}
        </div>
      </div>

      <table className="pm-ga4-table" style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Page</th>
            <th style={{ textAlign: "right" }}>Views</th>
          </tr>
        </thead>
        <tbody>
          {(data.rows ?? []).map((row: any) => (
            <tr key={row.path}>
              <td>{row.path}</td>
              <td style={{ textAlign: "right" }}>{row.views}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
