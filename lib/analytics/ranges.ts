// lib/analytics/ranges.ts
export type AnalyticsRange =
  | "this_month"
  | "last_month"
  | "last_30_days"
  | "last_6_months";

export function getDateRange(range: AnalyticsRange) {
  const today = new Date();

  const end = today.toISOString().slice(0, 10);

  if (range === "last_30_days") {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { startDate: start.toISOString().slice(0, 10), endDate: end };
  }

  if (range === "this_month") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: start.toISOString().slice(0, 10), endDate: end };
  }

  if (range === "last_month") {
    const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const endDate = new Date(today.getFullYear(), today.getMonth(), 0);
    return {
      startDate: start.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
    };
  }

  // last_6_months
  const start = new Date(today);
  start.setMonth(start.getMonth() - 6);
  return { startDate: start.toISOString().slice(0, 10), endDate: end };
}
