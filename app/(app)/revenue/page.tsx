// app/(app)/revenue/page.tsx
import RevenueClient from "@/components/revenue/RevenueClient";
import { getRevenuePageData } from "@/lib/revenue/queries";

export const dynamic = "force-dynamic";

export default async function RevenuePage() {
  const { projects } = await getRevenuePageData();
  return <RevenueClient projects={projects} />;
}
