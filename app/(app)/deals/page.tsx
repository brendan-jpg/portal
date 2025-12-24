// app/(app)/deals/page.tsx
import DealsClient from "@/components/deals/DealsClient";
import { getDeals, getDealServiceOptions } from "@/lib/deals/queries";
import { createDeal, patchDeal } from "@/lib/deals/actions";
import { DEAL_STAGES } from "@/lib/deals/stages";
import { getDealActionsByDealIds } from "@/lib/deals/deal-actions/queries";
import { getLeadById } from "@/lib/leads/queries";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const raw = sp.convert_lead;
  const convertLeadId = typeof raw === "string" ? raw : null;

  const [deals, serviceOptions, lead] = await Promise.all([
    getDeals(),
    getDealServiceOptions(),
    convertLeadId ? getLeadById(convertLeadId) : Promise.resolve(null),
  ]);

  const actionsByDealId = await getDealActionsByDealIds(deals.map((d) => d.id));

  const stageOptions = DEAL_STAGES.map((s) => ({ value: s.key, label: s.label }));

  const budgetOptions: { value: number; label?: string }[] = [
    { value: 250, label: "$250/m" },
    { value: 500, label: "$500/m" },
    { value: 750, label: "$750/m" },
    { value: 1000, label: "$1,000/m" },
  ];

  const initialDealFromLead = lead
    ? {
        company_name: lead.company_name ?? "",
        first_name: lead.first_name ?? "",
        last_name: lead.last_name ?? "",
        email: lead.email ?? "",
        phone: lead.phone ?? "",
        website: lead.website ?? "",
        service_category_id: null,
        budget: null,
      }
    : undefined;

  return (
    <div className="pm-page-grid" data-entity="deal">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <DealsClient
          deals={deals}
          actionsByDealId={actionsByDealId}
          stageOptions={stageOptions}
          serviceOptions={serviceOptions}
          budgetOptions={budgetOptions}
          onCreateDeal={createDeal}
          onPatchDeal={patchDeal}
          initialDeal={initialDealFromLead}
        />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
