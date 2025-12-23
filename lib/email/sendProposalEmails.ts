"use server";

import { resend } from "@/lib/email/resend";
import type { DealProposal } from "@/lib/deals/deal-proposals/types";

type Input = {
  internalTo: string; // your email
  fromEmail?: string; // onboarding@resend.dev for now
  companyName?: string | null;

  proposal: DealProposal;
  signingUrl: string;

  // optional attachments
  draftPdf?: { filename: string; content: Buffer } | null;
  signedPdf?: { filename: string; content: Buffer } | null;
};

export async function sendProposalEmails(input: Input) {
  const from = input.fromEmail ?? "Portal <brendan@mail.stratalogik.io>";

  const prospectEmail = (input.proposal.prospect_email ?? "").trim();
  const prospectName = (input.proposal.prospect_name ?? "").trim() || "there";

  // 1) internal
  await resend.emails.send({
    from,
    to: [input.internalTo],
    subject: `Proposal submitted${input.companyName ? `: ${input.companyName}` : ""}`,
    html: `
      <h2>Proposal submitted</h2>
      <p><strong>Deal ID:</strong> ${input.proposal.deal_id}</p>
      <p><strong>Proposal:</strong> v${input.proposal.version} (${input.proposal.status})</p>
      <p><strong>Signing link:</strong> <a href="${input.signingUrl}">${input.signingUrl}</a></p>
    `,
    attachments: input.draftPdf
      ? [{ filename: input.draftPdf.filename, content: input.draftPdf.content }]
      : undefined,
  });

  // 2) prospect (only if you have an email)
  if (prospectEmail) {
    await resend.emails.send({
      from,
      to: [prospectEmail],
      subject: "Your proposal is ready to review",
      html: `
        <p>Hi ${prospectName},</p>
        <p>Your proposal is ready. Please review and sign using the secure link below:</p>
        <p><a href="${input.signingUrl}">Review & Sign Proposal</a></p>
        <p>This link may expire.</p>
      `,
      attachments: input.draftPdf
        ? [{ filename: input.draftPdf.filename, content: input.draftPdf.content }]
        : undefined,
    });
  }
}
