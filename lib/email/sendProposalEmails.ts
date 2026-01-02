"use server";

import { resend } from "@/lib/email/resend";
import type { DealProposal } from "@/lib/deals/deal-proposals/types";

type Attachment = { filename: string; content: Buffer };

type Input = {
  internalTo: string;
  fromEmail?: string;
  companyName?: string | null;

  proposal: DealProposal;
  signingUrl: string;

  draftPdf?: Attachment | null;
  signedPdf?: Attachment | null; // optional, wire if you want
};

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function escHtml(v: any) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normEmail(v: any) {
  return String(v ?? "").trim();
}

export async function sendProposalEmails(input: Input) {
  const internalTo = normEmail(input.internalTo);
  if (isBlank(internalTo)) throw new Error("sendProposalEmails: internalTo required");

  const from = normEmail(input.fromEmail) || "Portal <brendan@mail.stratalogik.io>";

  const prospectEmail = normEmail(input.proposal.prospect_email);
  const prospectName = String(input.proposal.prospect_name ?? "").trim() || "there";

  const companyName = input.companyName ? String(input.companyName).trim() : "";
  const signingUrl = String(input.signingUrl ?? "").trim();

  const internalSubject = `Proposal submitted${companyName ? `: ${companyName}` : ""}`;

  const draftAttachments = input.draftPdf
    ? [{ filename: input.draftPdf.filename, content: input.draftPdf.content }]
    : undefined;

  // If you want signed PDFs for internal notifications, swap to input.signedPdf when present
  const internalAttachments = draftAttachments;

  // 1) internal
  try {
    await resend.emails.send({
      from,
      to: [internalTo],
      subject: internalSubject,
      html: `
        <h2>Proposal submitted</h2>
        <p><strong>Deal ID:</strong> ${escHtml(input.proposal.deal_id)}</p>
        <p><strong>Proposal:</strong> v${escHtml(input.proposal.version)} (${escHtml(input.proposal.status)})</p>
        <p><strong>Signing link:</strong> <a href="${escHtml(signingUrl)}">${escHtml(signingUrl)}</a></p>
      `,
      attachments: internalAttachments,
    });
  } catch (e: any) {
    // keep error specific
    throw new Error(`sendProposalEmails: failed to send internal email: ${e?.message ?? e}`);
  }

  // 2) prospect (only if you have an email)
  if (prospectEmail) {
    try {
      await resend.emails.send({
        from,
        to: [prospectEmail],
        subject: "Your proposal is ready to review",
        html: `
          <p>Hi ${escHtml(prospectName)},</p>
          <p>Your proposal is ready. Please review and sign using the secure link below:</p>
          <p><a href="${escHtml(signingUrl)}">Review &amp; Sign Proposal</a></p>
          <p>This link may expire.</p>
        `,
        attachments: draftAttachments,
      });
    } catch (e: any) {
      // depending on your preference: throw, or just log and continue
      throw new Error(`sendProposalEmails: failed to send prospect email: ${e?.message ?? e}`);
    }
  }
}
