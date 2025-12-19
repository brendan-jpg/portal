import { notFound } from "next/navigation";
import DealProposalClient from "./ui/DealProposalClient";

import { getDealById } from "@/lib/deals/queries";
import { getLatestProposalByDealId } from "@/lib/deals/deal-proposals/queries";
import { getDealServiceOptions } from "@/lib/deals/queries";

type Props = { params: Promise<{ id?: string }> };

export default async function DealSinglePage({ params }: Props) {
  const { id } = await params;
  if (!id || id === "undefined") notFound();

  const [deal, proposal, serviceOptions] = await Promise.all([
    getDealById(id),
    getLatestProposalByDealId(id),
    getDealServiceOptions(),
  ]);

  if (!deal) notFound();

  return (
    <section className="pm-section" data-entity="deal" data-id={id}>
      <div className="pm-container">
        <DealProposalClient
          dealId={id}
          deal={deal}
          initialProposal={proposal}
          serviceOptions={serviceOptions}
        />
      </div>
    </section>
  );
}
