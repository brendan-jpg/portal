// lib/analytics/ga4Snapshot.ts
import "server-only";
import { ga4 } from "@/lib/analytics/ga4-client";

export type Ga4TrafficSnapshot = {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (inclusive, for GA4)
  totals: {
    sessions: number;
    users: number;
    pageviews: number;
  };
  byDay: { date: string; sessions: number; users: number }[]; // date = YYYYMMDD
  topPages: { path: string; views: number }[];
  channels: { channel: string; sessions: number }[];
};

function toInt(v: unknown) {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

function subtractDays(yyyyMmDd: string, days: number) {
  const d = new Date(yyyyMmDd);
  d.setDate(d.getDate() - days);
  return ymd(d);
}

/**
 * GA4 expects endDate INCLUSIVE.
 * Your cycles use period_end EXCLUSIVE, so we convert:
 *   [period_start, period_end) -> startDate=period_start, endDate=period_end - 1 day
 */
export async function getGa4TrafficSnapshotForCycleWindow(args: {
  ga4PropertyId: string | null | undefined;
  periodStart: string; // YYYY-MM-DD
  periodEndExclusive: string; // YYYY-MM-DD
  topLimit?: number;
}): Promise<Ga4TrafficSnapshot | null> {
  const { ga4PropertyId, periodStart, periodEndExclusive } = args;
  const topLimit = args.topLimit ?? 10;

  if (!ga4PropertyId) return null;

  const endInclusive = subtractDays(periodEndExclusive, 1);
  if (endInclusive < periodStart) return null;

  const property = `properties/${ga4PropertyId}`;

  // 1) Daily series (sessions/users)
  const [seriesResp] = await ga4.runReport({
    property,
    dateRanges: [{ startDate: periodStart, endDate: endInclusive }],
    dimensions: [{ name: "date" }],
    metrics: [{ name: "sessions" }, { name: "totalUsers" }],
    orderBys: [{ dimension: { dimensionName: "date" } }],
  });

  const byDay =
    (seriesResp.rows ?? []).map((r) => ({
      date: r.dimensionValues?.[0]?.value ?? "",
      sessions: toInt(r.metricValues?.[0]?.value),
      users: toInt(r.metricValues?.[1]?.value),
    })) ?? [];

  const totals = byDay.reduce(
    (acc, r) => {
      acc.sessions += r.sessions;
      acc.users += r.users;
      return acc;
    },
    { sessions: 0, users: 0, pageviews: 0 }
  );

  // 2) Total pageviews (faster to fetch separately)
  const [pvResp] = await ga4.runReport({
    property,
    dateRanges: [{ startDate: periodStart, endDate: endInclusive }],
    metrics: [{ name: "screenPageViews" }],
  });

  totals.pageviews = toInt(pvResp.rows?.[0]?.metricValues?.[0]?.value);

  // 3) Top pages by views
  const [pagesResp] = await ga4.runReport({
    property,
    dateRanges: [{ startDate: periodStart, endDate: endInclusive }],
    dimensions: [{ name: "pagePath" }],
    metrics: [{ name: "screenPageViews" }],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit: topLimit,
  });

  const topPages =
    (pagesResp.rows ?? []).map((r) => ({
      path: r.dimensionValues?.[0]?.value ?? "/",
      views: toInt(r.metricValues?.[0]?.value),
    })) ?? [];

  // 4) Channel sessions
  const [chanResp] = await ga4.runReport({
    property,
    dateRanges: [{ startDate: periodStart, endDate: endInclusive }],
    dimensions: [{ name: "sessionDefaultChannelGroup" }],
    metrics: [{ name: "sessions" }],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 8,
  });

  const channels =
    (chanResp.rows ?? []).map((r) => ({
      channel: r.dimensionValues?.[0]?.value ?? "Unknown",
      sessions: toInt(r.metricValues?.[0]?.value),
    })) ?? [];

  return {
    startDate: periodStart,
    endDate: endInclusive,
    totals: {
      sessions: totals.sessions,
      users: totals.users,
      pageviews: totals.pageviews,
    },
    byDay,
    topPages,
    channels,
  };
}
