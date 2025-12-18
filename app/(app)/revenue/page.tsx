import RevenueClient from "@/components/revenue/RevenueClient";
import { getRevenuePageData } from "@/lib/revenue/queries";

export default async function RevenuePage() {
  const { projects } = await getRevenuePageData();

  return (
    <section className="pm-section" data-entity="revenue">
      <div className="pm-container">
        <RevenueClient projects={projects} />
      </div>
    </section>
  );
}

