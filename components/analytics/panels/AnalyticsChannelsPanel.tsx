"use client";

import useSWR from "swr";
import type { RangeKey } from "../CompanyAnalyticsDashboard";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function AnalyticsChannelsPanel({
  companyId,
  range,
}: {
  companyId: string;
  range: RangeKey;
}) {
  const { data, error } = useSWR(
    `/api/companies/${companyId}/analytics/top-channels?range=${range}&limit=10`,
    fetcher
  );

  if (error) return <div className="pm-muted">Error loading channels</div>;
  if (!data) return <div className="pm-muted">Loading channels…</div>;

  return (
    <div className="pm-client-dash-data-card pm-card">
      <div className="pm-ga4-card-header">
        <div className="pm-ga4-card-title">Top Channels</div>
        <div className="pm-ga4-date-value">
          {data.startDate} → {data.endDate}
        </div>
      </div>

      <table className="pm-ga4-table" style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Channel</th>
            <th style={{ textAlign: "right" }}>Sessions</th>
          </tr>
        </thead>
        <tbody>
          {(data.rows ?? []).map((row: any, idx: number) => (
            <tr key={`${row.channel}-${idx}`}>
              <td>{row.channel}</td>
              <td style={{ textAlign: "right" }}>{row.sessions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

