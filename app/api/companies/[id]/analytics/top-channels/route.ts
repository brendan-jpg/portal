import { NextResponse } from "next/server";
import { ga4 } from "@/lib/analytics/ga4-client";
import { getDateRange, type AnalyticsRange } from "@/lib/analytics/ranges";
import { supabaseServer } from "@/lib/supabase/server";

function toProperty(prop: string) {
  return prop.startsWith("properties/") ? prop : `properties/${prop}`;
}

const ALLOWED: AnalyticsRange[] = ["this_month", "last_month", "last_30_days", "last_6_months"];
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
  const limit = Math.min(Number(searchParams.get("limit") ?? 10), 50);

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
    dimensions: [{ name: "sessionDefaultChannelGroup" }],
    metrics: [{ name: "sessions" }],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit,
  });

  const rows =
    res.rows?.map((r) => ({
      channel: r.dimensionValues?.[0]?.value ?? "",
      sessions: r.metricValues?.[0]?.value ?? "0",
    })) ?? [];

  return NextResponse.json({ range, startDate, endDate, rows });
}
