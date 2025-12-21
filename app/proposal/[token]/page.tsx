import { notFound } from "next/navigation";
import { getProposalByToken } from "@/lib/deals/deal-proposals/actions";
import { supabaseAdmin } from "@/lib/supabase/admin";
import ProposalSignClient from "./ui/ProposalSignClient";

type Props = { params: Promise<{ token?: string }> };

async function getDraftPdfSignedUrl(proposalId: string): Promise<string> {
  const admin = supabaseAdmin();

  // find latest draft pdf for this proposal
  const { data: fileRow, error: fileErr } = await admin
    .from("deal_proposal_files")
    .select("storage_path")
    .eq("proposal_id", proposalId)
    .eq("kind", "draft_pdf")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fileErr) throw new Error(fileErr.message);
  if (!fileRow?.storage_path) throw new Error("Draft PDF not found.");

  // signed url (private bucket)
  const { data, error } = await admin.storage
    .from("proposal-pdfs")
    .createSignedUrl(fileRow.storage_path, 60 * 10); // 10 minutes

  if (error) throw new Error(error.message);
  if (!data?.signedUrl) throw new Error("Failed to create signed PDF URL.");

  return data.signedUrl;
}

export default async function ProposalTokenPage({ params }: Props) {
  const { token } = await params;
  if (!token || token === "undefined") notFound();

  try {
    const proposal = await getProposalByToken(token);
    const pdfUrl = await getDraftPdfSignedUrl(proposal.id);

return (
  <main className="pm-proposalStack" data-entity="proposal" data-token={token}>
    {/* PDF */}
    <section className="pm-proposalStack__pdf">

      <div className="pm-proposalStack__pdfFrame">
        <iframe
          className="pm-proposalStack__iframe"
          src={pdfUrl}
          title="Proposal PDF"
        />
      </div>
    </section>

    {/* Sign */}
    <section className="pm-proposalStack__sign">
      <ProposalSignClient token={token} proposal={proposal} />
    </section>
  </main>
);

  } catch {
    notFound();
  }
}
