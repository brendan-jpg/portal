import DealsClient from "@/components/deals/DealsClient";
import { getDeals, getDealServiceOptions } from "@/lib/deals/queries";
import { createDeal, patchDeal } from "@/lib/deals/actions";
import { DEAL_STAGES } from "@/lib/deals/stages";
import { getDealActionsByDealIds } from "@/lib/deals/deal-actions/queries";

export default async function DealsPage() {
  const [deals, serviceOptions] = await Promise.all([
    getDeals(),
    getDealServiceOptions(),
  ]);

  const actionsByDealId = await getDealActionsByDealIds(deals.map((d) => d.id));

  const stageOptions = DEAL_STAGES.map((s) => ({ value: s.key, label: s.label }));

  const budgetOptions: { value: number; label?: string }[] = [
    { value: 250, label: "$250/m" },
    { value: 500, label: "$500/m" },
    { value: 1000, label: "$1,000/m" },
    { value: 2000, label: "$2,000/m" },
  ];

  return (
    <section className="pm-section" data-entity="deal">
      <div className="pm-container">
        <DealsClient
          deals={deals}
          actionsByDealId={actionsByDealId}
          stageOptions={stageOptions}
          serviceOptions={serviceOptions}
          budgetOptions={budgetOptions}
          onCreateDeal={createDeal}
          onPatchDeal={patchDeal}
        />
      </div>
    </section>
  );
}
