"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { generateToken, hashToken } from "@/lib/security/tokens";
import type { DealProposal, DealProposalFile } from "./types";
import { proposalHtmlTemplate } from "./templates/proposal.html";
import { renderHtmlToPdfBuffer } from "@/lib/pdf/renderProposalPdf";

const PROPOSAL_SELECT = `
  id,
  deal_id,
  version,
  status,
  editor_json,
  prospect_name,
  prospect_email,
  internal_name,
  internal_email,
  submitted_at,
  signed_at,
  created_at,
  updated_at
`;

function nowIso() {
  return new Date().toISOString();
}

function addDaysIso(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function toMDY(dateIsoOrYmd?: string | null) {
  if (!dateIsoOrYmd) return "";
  const d = new Date(dateIsoOrYmd);
  if (Number.isNaN(d.getTime())) return String(dateIsoOrYmd);
  return d.toLocaleDateString("en-US"); // M/D/YYYY
}

function dataUrlToBuffer(dataUrl: string) {
  const m = dataUrl.match(/^data:(.+);base64,(.*)$/);
  if (!m) throw new Error("Invalid signature data URL");
  return Buffer.from(m[2], "base64");
}

function safeStr(v: any) {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

function safeArr(v: any) {
  return Array.isArray(v) ? v : [];
}

function pickEditorSections(editor: any) {
  // You can evolve this over time. For now, support either:
  // 1) editor_json.month1Items / month2Overview / tasks / terms / authorization
  // 2) or editor_json.sections (generic builder)
  const month1Items = safeArr(editor?.month1Items).map((x) => safeStr(x)).filter(Boolean);

  const month2Overview = safeStr(editor?.month2Overview);

  const tasks = safeArr(editor?.tasks).map((t) => ({
    qty: safeStr(t?.qty ?? t?.quantity ?? ""),
    label: safeStr(t?.label ?? t?.task ?? t?.name ?? ""),
  }));

  const terms = safeStr(editor?.terms);
  const authorization = safeStr(editor?.authorization);

  // If you’re using a sections array instead, you can map it here later.
  return { month1Items, month2Overview, tasks, terms, authorization };
}

async function fetchDealBasics(dealId: string) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("deals")
    .select(`
      id,
      company_name,
      website,
      first_name,
      last_name,
      email,
      phone,
      budget,
      service_category_id
    `)
    .eq("id", dealId)
    .single();

  if (error) throw new Error(error.message);
  return data as {
    id: string;
    company_name: string;
    website: string | null;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    budget: number | null;
    service_category_id: string | null;
  };
}

/**
 * INTERNAL: create/update latest draft proposal for a deal.
 * - if none exists: create v1 draft
 * - if latest not draft: create v+1 draft
 * - else update existing draft
 */
export async function upsertDraftProposal(input: {
  dealId: string;
  editor: any;
  prospectName?: string | null;
  prospectEmail?: string | null;
  internalName?: string | null;
  internalEmail?: string | null;
}): Promise<DealProposal> {
  const supabase = await supabaseServer();

  const { data: latest, error: latestErr } = await supabase
    .from("deal_proposals")
    .select(PROPOSAL_SELECT)
    .eq("deal_id", input.dealId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestErr) throw new Error(latestErr.message);

  // create v1 draft
  if (!latest) {
    const { data, error } = await supabase
      .from("deal_proposals")
      .insert({
        deal_id: input.dealId,
        version: 1,
        status: "draft",
        editor_json: input.editor ?? {},
        prospect_name: input.prospectName ?? null,
        prospect_email: input.prospectEmail ?? null,
        internal_name: input.internalName ?? null,
        internal_email: input.internalEmail ?? null,
      })
      .select(PROPOSAL_SELECT)
      .single();

    if (error) throw new Error(error.message);
    revalidatePath(`/deals/${input.dealId}`);
    return data as DealProposal;
  }

  // if latest is not draft, create new version draft
  if (latest.status !== "draft") {
    const { data, error } = await supabase
      .from("deal_proposals")
      .insert({
        deal_id: input.dealId,
        version: Number(latest.version ?? 1) + 1,
        status: "draft",
        editor_json: input.editor ?? {},
        prospect_name: input.prospectName ?? null,
        prospect_email: input.prospectEmail ?? null,
        internal_name: input.internalName ?? null,
        internal_email: input.internalEmail ?? null,
      })
      .select(PROPOSAL_SELECT)
      .single();

    if (error) throw new Error(error.message);
    revalidatePath(`/deals/${input.dealId}`);
    return data as DealProposal;
  }

  // update existing draft
  const { data, error } = await supabase
    .from("deal_proposals")
    .update({
      editor_json: input.editor ?? {},
      prospect_name: input.prospectName ?? null,
      prospect_email: input.prospectEmail ?? null,
      internal_name: input.internalName ?? null,
      internal_email: input.internalEmail ?? null,
    })
    .eq("id", latest.id)
    .select(PROPOSAL_SELECT)
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(`/deals/${input.dealId}`);
  return data as DealProposal;
}

/**
 * INTERNAL: submit latest draft proposal:
 * - status -> sent
 * - render WP template HTML -> PDF
 * - upload PDF to bucket proposal-pdfs (private)
 * - insert file row
 * - create secure link token (hash stored)
 * - returns signing URL (no email required yet)
 */
export async function submitProposal(dealId: string): Promise<{
  proposal: DealProposal;
  signingUrl: string;
  draftPdf: DealProposalFile;
}> {
  const supabase = await supabaseServer();
  const admin = supabaseAdmin();

  // load latest proposal for this deal
  const { data: proposal, error: propErr } = await supabase
    .from("deal_proposals")
    .select(PROPOSAL_SELECT)
    .eq("deal_id", dealId)
    .order("version", { ascending: false })
    .limit(1)
    .single();

  if (propErr) throw new Error(propErr.message);

  if (proposal.status !== "draft") {
    throw new Error("Latest proposal is not a draft.");
  }

  // mark sent
  const submittedAt = nowIso();
  const { data: sent, error: sentErr } = await supabase
    .from("deal_proposals")
    .update({ status: "sent", submitted_at: submittedAt })
    .eq("id", proposal.id)
    .select(PROPOSAL_SELECT)
    .single();

  if (sentErr) throw new Error(sentErr.message);

  // fetch deal basics for template (company/site/contact fallbacks)
  const deal = await fetchDealBasics(dealId);

  const contactName =
    (sent.prospect_name ?? "").trim() ||
    `${deal.first_name ?? ""} ${deal.last_name ?? ""}`.trim() ||
    "—";

  const contactEmail = (sent.prospect_email ?? "").trim() || (deal.email ?? "") || "—";
  const contactPhone = (deal.phone ?? "") || "—";

  const { month1Items, month2Overview, tasks, terms, authorization } =
    pickEditorSections(sent.editor_json);

  // build template html
  const html = proposalHtmlTemplate({
    contactName,
    contactEmail,
    contactPhone,

    companyName: deal.company_name ?? "—",
    website: deal.website ?? "",

    // keep these simple for now; you can map service_category_id -> label later
    service: "",
    budget: deal.budget != null ? `$${Number(deal.budget).toLocaleString("en-US")}/m` : "",

    month1Items,
    month2Overview,
    tasks,
    terms,
    authorization,

    // internal / founder block (optional)
    founderSignatureUrl: "",
    founderSignedDate: toMDY(submittedAt),
  });

  const pdfBuf = await renderHtmlToPdfBuffer(html);

  // upload PDF to Storage
  const pdfPath = `deal_${dealId}/proposal_${sent.id}_v${sent.version}.pdf`;

  const { error: upErr } = await admin.storage
    .from("proposal-pdfs")
    .upload(pdfPath, pdfBuf, { contentType: "application/pdf", upsert: true });

  if (upErr) throw new Error(upErr.message);

  const { data: fileRow, error: fileErr } = await supabase
    .from("deal_proposal_files")
    .insert({
      proposal_id: sent.id,
      kind: "draft_pdf",
      storage_path: pdfPath,
    })
    .select(`id, proposal_id, kind, storage_path, created_at`)
    .single();

  if (fileErr) throw new Error(fileErr.message);

  // secure signing link
  const rawToken = generateToken(32);
  const tokenHash = hashToken(rawToken);

  const { error: linkErr } = await supabase.from("deal_proposal_links").insert({
    proposal_id: sent.id,
    purpose: "review_sign",
    token_hash: tokenHash,
    expires_at: addDaysIso(14),
  });

  if (linkErr) throw new Error(linkErr.message);

  const base = process.env.APP_BASE_URL ?? "http://localhost:3000";
  const signingUrl = `${base}/proposal/${rawToken}`;

  revalidatePath(`/deals/${dealId}`);

  return {
    proposal: sent as DealProposal,
    signingUrl,
    draftPdf: fileRow as DealProposalFile,
  };
}

/**
 * PUBLIC: validate token and return proposal (server-only via service role).
 */
export async function getProposalByToken(token: string): Promise<DealProposal> {
  const admin = supabaseAdmin();
  const tokenHash = hashToken(token);

  const { data: link, error: linkErr } = await admin
    .from("deal_proposal_links")
    .select(`proposal_id, expires_at, revoked_at`)
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (linkErr) throw new Error(linkErr.message);
  if (!link) throw new Error("Invalid link.");
  if (link.revoked_at) throw new Error("Link revoked.");
  if (new Date(link.expires_at).getTime() < Date.now()) throw new Error("Link expired.");

  const { data: proposal, error: propErr } = await admin
    .from("deal_proposals")
    .select(PROPOSAL_SELECT)
    .eq("id", link.proposal_id)
    .single();

  if (propErr) throw new Error(propErr.message);

  return proposal as DealProposal;
}

/**
 * PUBLIC: save signature + generate signed PDF + mark proposal signed.
 */
export async function signProposal(input: {
  token: string;
  signerName: string;
  signerEmail?: string | null;
  signatureDataUrl: string;

  ip?: string | null;
  userAgent?: string | null;
}): Promise<{ proposalId: string; signedPdfPath: string }> {
  const admin = supabaseAdmin();
  const tokenHash = hashToken(input.token);

  const { data: link, error: linkErr } = await admin
    .from("deal_proposal_links")
    .select(`proposal_id, expires_at, revoked_at`)
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (linkErr) throw new Error(linkErr.message);
  if (!link) throw new Error("Invalid link.");
  if (link.revoked_at) throw new Error("Link revoked.");
  if (new Date(link.expires_at).getTime() < Date.now()) throw new Error("Link expired.");

  const { data: proposal, error: propErr } = await admin
    .from("deal_proposals")
    .select(PROPOSAL_SELECT)
    .eq("id", link.proposal_id)
    .single();

  if (propErr) throw new Error(propErr.message);

  // Upload signature image
  const sigBuf = dataUrlToBuffer(input.signatureDataUrl);
  const sigPath = `proposal_${proposal.id}/prospect_${Date.now()}.png`;

  const { error: sigUpErr } = await admin.storage
    .from("proposal-signatures")
    .upload(sigPath, sigBuf, { contentType: "image/png", upsert: true });

  if (sigUpErr) throw new Error(sigUpErr.message);

  // Save signature row
  const signedAtIso = nowIso();

  const { error: sigRowErr } = await admin.from("deal_proposal_signatures").insert({
    proposal_id: proposal.id,
    role: "prospect",
    name: input.signerName,
    email: input.signerEmail ?? null,
    signed_at: signedAtIso,
    signature_path: sigPath,
    ip: input.ip ?? null,
    user_agent: input.userAgent ?? null,
  });

  if (sigRowErr) throw new Error(sigRowErr.message);

  // fetch deal basics for template (company/site/contact fallbacks)
  const supabase = await supabaseServer();
  const deal = await fetchDealBasics(proposal.deal_id);

  const contactName = input.signerName || "—";
  const contactEmail = (input.signerEmail ?? "").trim() || (proposal.prospect_email ?? "").trim() || deal.email || "—";
  const contactPhone = deal.phone ?? "—";

  const { month1Items, month2Overview, tasks, terms, authorization } =
    pickEditorSections(proposal.editor_json);

  // Generate signed PDF (embed signature image into HTML)
  const html = proposalHtmlTemplate({
    contactName,
    contactEmail,
    contactPhone,

    companyName: deal.company_name ?? "—",
    website: deal.website ?? "",

    service: "",
    budget: deal.budget != null ? `$${Number(deal.budget).toLocaleString("en-US")}/m` : "",

    month1Items,
    month2Overview,
    tasks,
    terms,
    authorization,

    clientSignatureDataUrl: input.signatureDataUrl,
  });

  const signedPdfBuf = await renderHtmlToPdfBuffer(html);

  const signedPdfPath = `deal_${proposal.deal_id}/proposal_${proposal.id}_SIGNED_v${proposal.version}.pdf`;

  const { error: pdfUpErr } = await admin.storage
    .from("proposal-pdfs")
    .upload(signedPdfPath, signedPdfBuf, { contentType: "application/pdf", upsert: true });

  if (pdfUpErr) throw new Error(pdfUpErr.message);

  const { error: fileErr } = await admin.from("deal_proposal_files").insert({
    proposal_id: proposal.id,
    kind: "signed_pdf",
    storage_path: signedPdfPath,
  });

  if (fileErr) throw new Error(fileErr.message);

  // Mark proposal signed
  const { error: signedErr } = await admin
    .from("deal_proposals")
    .update({ status: "signed", signed_at: signedAtIso })
    .eq("id", proposal.id);

  if (signedErr) throw new Error(signedErr.message);

  // optional: revoke link after signing
  await admin
    .from("deal_proposal_links")
    .update({ revoked_at: nowIso() })
    .eq("token_hash", tokenHash);

  revalidatePath(`/deals/${proposal.deal_id}`);

  return { proposalId: proposal.id, signedPdfPath };
}
