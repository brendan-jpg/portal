import { NextResponse } from "next/server";
import { ga4 } from "@/lib/analytics/ga4-client";
import { getDateRange, type AnalyticsRange } from "@/lib/analytics/ranges";
import { supabaseServer } from "@/lib/supabase/server";

function toProperty(prop: string) {
  return prop.startsWith("properties/") ? prop : `properties/${prop}`;
}

const ALLOWED: AnalyticsRange[] = [
  "this_month",
  "last_month",
  "last_30_days",
  "last_6_months",
];

function normalizeRange(r: string | null): AnalyticsRange {
  return (ALLOWED.includes(r as AnalyticsRange) ? r : "last_30_days") as AnalyticsRange;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const range = normalizeRange(searchParams.get("range"));

  const supabase = await supabaseServer();
  const { data: company, error } = await supabase
    .from("companies")
    .select("ga4_property_id")
    .eq("id", id)
    .single();

  if (error || !company?.ga4_property_id) {
    return NextResponse.json({ error: "No GA4 property connected" }, { status: 400 });
  }

  const { startDate, endDate } = getDateRange(range);
  const property = toProperty(company.ga4_property_id);

  const [res] = await ga4.runReport({
    property,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: "date" }],
    metrics: [{ name: "sessions" }, { name: "totalUsers" }],
    orderBys: [{ dimension: { dimensionName: "date" } }],
  });

  const rows =
    res.rows?.map((r) => ({
      date: r.dimensionValues?.[0]?.value ?? "", // YYYYMMDD
      sessions: r.metricValues?.[0]?.value ?? "0",
      users: r.metricValues?.[1]?.value ?? "0",
    })) ?? [];

  const totals = {
    sessions: res.totals?.[0]?.metricValues?.[0]?.value ?? "0",
    users: res.totals?.[0]?.metricValues?.[1]?.value ?? "0",
  };

  return NextResponse.json({ range, startDate, endDate, totals, rows });
}
