import DealsView from "@/components/deals/DealsView";
import { getDeals } from "@/lib/deals/queries";
import { createDeal, patchDeal } from "@/lib/deals/actions";
import { DEAL_STAGES } from "@/lib/deals/stages";

export default async function DealsPage() {
  const deals = await getDeals();

  // Stage options for DealCard select
  const stageOptions = DEAL_STAGES.map((s) => ({ value: s.key, label: s.label }));

  // TODO: populate from your service_categories table later
  const serviceOptions: { id: string; label: string }[] = [];

  // Keep your existing budget options (or generate)
  const budgetOptions: { value: number; label?: string }[] = [
    { value: 250, label: "$250/m" },
    { value: 500, label: "$500/m" },
    { value: 1000, label: "$1,000/m" },
    { value: 2000, label: "$2,000/m" },
  ];

  return (
    <DealsView
      initialDeals={deals}
      title="Deals"
      stageOptions={stageOptions}
      serviceOptions={serviceOptions}
      budgetOptions={budgetOptions}
      onCreateDeal={createDeal}
      onPatchDeal={patchDeal}
    />
  );
}
