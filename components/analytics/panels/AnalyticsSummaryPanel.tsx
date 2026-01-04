"use client";

import * as React from "react";
import useSWR from "swr";
import Chart from "chart.js/auto";
import type { RangeKey } from "../CompanyAnalyticsDashboard";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function fmtLabel(yyyymmdd: string) {
  // "20251216" -> "12/16"
  if (yyyymmdd.length !== 8) return yyyymmdd;
  const mm = yyyymmdd.slice(4, 6);
  const dd = yyyymmdd.slice(6, 8);
  return `${mm}/${dd}`;
}

export default function AnalyticsSummaryPanel({
  companyId,
  range,
}: {
  companyId: string;
  range: RangeKey;
}) {
  const { data, error } = useSWR(
    `/api/companies/${companyId}/analytics/summary?range=${range}`,
    fetcher
  );

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const chartRef = React.useRef<Chart | null>(null);

  React.useEffect(() => {
    if (!data?.rows?.length || !canvasRef.current) return;

    const labels = data.rows.map((r: any) => fmtLabel(r.date));
    const sessions = data.rows.map((r: any) => Number(r.sessions || 0));
    const users = data.rows.map((r: any) => Number(r.users || 0));

    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "Sessions", data: sessions, tension: 0.25 },
          { label: "Users", data: users, tension: 0.25 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: true } },
        scales: {
          x: { ticks: { maxRotation: 0 } },
          y: { beginAtZero: true },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, range]);

  if (error) return <div className="muted">Error loading summary</div>;
  if (!data) return <div className="muted">Loading summary…</div>;

const sessionsTotal = data.rows
  ?.reduce((sum: number, r: any) => sum + Number(r.sessions || 0), 0)
  .toLocaleString();

const usersTotal = data.rows
  ?.reduce((sum: number, r: any) => sum + Number(r.users || 0), 0)
  .toLocaleString();


return (
  <div className="client-dash-data-card card">
    <div className="ga4-summary-wrapper">
      <div className="ga4-card-header">
        <div className="ga4-card-title">Users & Sessions</div>
        <div className="date-value-wrap">
        <div className="ga4-date-value">
          {data.startDate} → {data.endDate}
        </div>
          <div className="ga4-summary">
        <div>
          <div className="ga4-label">Sessions</div>
          <div className="ga4-value">{sessionsTotal}</div>
        </div>
        <div>
          <div className="ga4-label">Users</div>
          <div className="ga4-value">{usersTotal}</div>
        </div>
      </div>
      </div>
</div>
      <div className="ga4-chart-wrapper">
        <canvas ref={canvasRef} />
      </div>
    </div>
  </div>
);

}
