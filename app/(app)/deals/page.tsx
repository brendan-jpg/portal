import DealsClient from "@/components/deals/DealsClient";
import { getDeals } from "@/lib/deals/queries";
import { createDeal, patchDeal } from "@/lib/deals/actions";
import { DEAL_STAGES } from "@/lib/deals/stages";

export default async function DealsPage() {
  const deals = await getDeals();

  const stageOptions = DEAL_STAGES.map((s) => ({ value: s.key, label: s.label }));

  const serviceOptions: { id: string; label: string }[] = [];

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
