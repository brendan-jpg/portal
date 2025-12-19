import { notFound } from "next/navigation";
import { getProposalByToken } from "@/lib/deals/deal-proposals/actions";
import ProposalSignClient from "../../../app/proposal/[token]/ui/ProposalSignClient";

type Props = { params: Promise<{ token?: string }> };

export default async function ProposalTokenPage({ params }: Props) {
  const { token } = await params;
  if (!token || token === "undefined") notFound();

  try {
    const proposal = await getProposalByToken(token);

    return (
      <section className="pm-section" data-entity="proposal" data-token={token}>
        <div className="pm-container">
          <ProposalSignClient token={token} proposal={proposal} />
        </div>
      </section>
    );
  } catch {
    notFound();
  }
}
