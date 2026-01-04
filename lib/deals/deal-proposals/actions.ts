"use server";
import "server-only";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { generateToken, hashToken } from "@/lib/security/tokens";
import type { DealProposal, DealProposalFile } from "./types";
import { proposalHtmlTemplate } from "./templates/proposal.html";
import { renderHtmlToPdfBuffer } from "@/lib/pdf/renderProposalPdf";
import { detectAndStoreRegistrar } from "@/lib/companies/detectAndStoreRegistrar";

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

function escapeHtml(s: string) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function looksLikeEmail(v: string) {
  const s = (v ?? "").trim();
  return s.includes("@") && s.includes(".");
}

function pickEditorSections(editor: any): {
  phases: {
    title: string;
    groups: {
      title: string;
      items: { qty: string; label: string; notes?: string }[];
    }[];
  }[];
  terms: string;
  authorization: string;
} {
  const terms = safeStr(editor?.terms);
  const authorization = safeStr(editor?.authorization);

  const phasesRaw = Array.isArray(editor?.phases) ? editor.phases : null;
  const legacyGroups = Array.isArray(editor?.groups) ? editor.groups : null;

  // Back-compat: wrap legacy groups into Month 1
  const phasesInput: any[] =
    phasesRaw ??
    (legacyGroups
      ? [{ key: "month_1", title: "Month 1", groups: legacyGroups }]
      : []);

  // Type guards so TS stops screaming about nulls
  const isNonNull = <T,>(v: T | null | undefined): v is T => v != null;

  const isPhase = (v: any): v is { title: string; groups: any[] } =>
    v &&
    typeof v === "object" &&
    typeof v.title === "string" &&
    Array.isArray(v.groups);

  const isGroup = (v: any): v is { title: string; items: any[] } =>
    v &&
    typeof v === "object" &&
    typeof v.title === "string" &&
    Array.isArray(v.items);

  // Clean into the exact shape proposalHtmlTemplate expects
  const cleaned = phasesInput
    .map((ph) => {
      const phaseKey = safeStr(ph?.key).toLowerCase();
      let phaseTitle = safeStr(ph?.title).trim();

      // If title missing, infer from key
      if (!phaseTitle) {
        if (phaseKey === "month_1") phaseTitle = "Month 1";
        else if (phaseKey === "month_2") phaseTitle = "Month 2";
        else if (phaseKey === "month_3_plus") phaseTitle = "Month 3+";
        else phaseTitle = "Month";
      }

      const groups = safeArr(ph?.groups)
        .map((g: any) => {
          const groupTitle =
            safeStr(g?.title).trim() ||
            safeStr(g?.key).trim() ||
            safeStr(g?.group_key).trim() ||
            "General";

          const items = safeArr(g?.items)
            .filter((it: any) => Boolean(it?.included))
            .map((it: any) => {
              const label = safeStr(it?.label ?? it?.name ?? "").trim();
              if (!label) return null;

              return {
                qty: it?.qty == null ? "" : safeStr(it?.qty),
                label,
                notes: safeStr(it?.notes ?? "").trim() || undefined,
              };
            })
            .filter(isNonNull);

          if (!items.length) return null;

          return { title: groupTitle, items };
        })
        .filter(isNonNull);

      if (!groups.length) return null;

      // IMPORTANT: return NO `key` field here — template doesn’t want it
      return { title: phaseTitle, groups };
    })
    .filter(isNonNull)
    .filter(isPhase)
    .map((ph) => ({
      title: ph.title,
      groups: ph.groups.filter(isGroup),
    }));

  // Month N+ rule:
  // - The last phase should be Month N+ (ongoing recurring)
  if (cleaned.length) {
    const lastIdx = cleaned.length - 1;
    const last = cleaned[lastIdx];

    // If it doesn't already have "+", add it
    if (!last.title.includes("+")) {
      const m = last.title.match(/^Month\s+(\d+)/i);
      if (m?.[1]) {
        cleaned[lastIdx] = { ...last, title: `Month ${m[1]}+` };
      } else if (last.title.toLowerCase() === "month 3") {
        cleaned[lastIdx] = { ...last, title: "Month 3+" };
      } else if (last.title.toLowerCase() === "month 2") {
        cleaned[lastIdx] = { ...last, title: "Month 2+" };
      } else if (last.title.toLowerCase() === "month 1") {
        cleaned[lastIdx] = { ...last, title: "Month 1+" };
      }
    }
  }

  return { phases: cleaned, terms, authorization };
}

async function fetchDealBasics(dealId: string) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("deals")
    .select(
      `
      id,
      company_name,
      website,
      first_name,
      last_name,
      email,
      phone,
      budget,
      service_category_id,
      converted_project_id
    `
    )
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
    converted_project_id?: string | null;
  };
}

async function sendResendEmail(input: {
  to: string[];
  subject: string;
  html: string;
  attachments?: { filename: string; content: Buffer }[];
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY missing; skipping email send.");
    return;
  }

  const from =
    (process.env.RESEND_FROM_ADDRESS ?? "").trim() ||
    "Portal <brendan@mail.stratalogik.io>";

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);

    await resend.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      attachments: input.attachments,
    });
  } catch (e) {
    console.error("Resend email failed:", e);
  }
}

function splitName(full: string) {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  return {
    first: parts[0] ?? null,
    last: parts.length > 1 ? parts.slice(1).join(" ") : null,
  };
}

/**
 * INTERNAL: after a proposal is signed, convert it into:
 * - company
 * - contact
 * - contact_companies link
 * - project
 * - tasks (from editor_json.phases/groups, included only)
 *
 * Idempotency: uses deals.converted_project_id / deals.converted_at.
 */
async function convertSignedProposalToProject(input: {
  admin: ReturnType<typeof supabaseAdmin>;
  proposal: DealProposal;
  signerName: string;
  signerEmail: string | null;
}): Promise<{ projectId: string }> {
  const admin = input.admin;

  // Load deal + idempotency guard
  const { data: deal, error: dealErr } = await admin
    .from("deals")
    .select(
      `id, company_name, website, first_name, last_name, email, phone, budget, service_category_id, converted_project_id`
    )
    .eq("id", input.proposal.deal_id)
    .single();

  if (dealErr) throw new Error(dealErr.message);

  if (deal.converted_project_id) {
    return { projectId: deal.converted_project_id as string };
  }

  // Contact fields: signer > proposal > deal
  const fallbackName = `${deal.first_name ?? ""} ${deal.last_name ?? ""}`.trim();
  const fullName =
    (input.signerName ?? "").trim() ||
    (input.proposal.prospect_name ?? "").trim() ||
    fallbackName ||
    "—";

  const email =
    (input.signerEmail ?? "").trim() ||
    (input.proposal.prospect_email ?? "").trim() ||
    (deal.email ?? "").trim() ||
    null;

  const { first, last } = splitName(fullName);

  // Create company (companies.name is NOT NULL)
  const companyNameSafe = (deal.company_name ?? "").trim() || "New Company";

  const { data: company, error: compErr } = await admin
    .from("companies")
    .insert({
      name: companyNameSafe,
      website: deal.website ?? null,
      business_phone: deal.phone ?? null,
      primary_contact_id: null,
    })
    .select(`id`)
    .single();

  if (compErr) throw new Error(compErr.message);
  if (!company?.id) throw new Error("Failed to create company.");

  const companyId = company.id as string;

  // 🔥 AUTO-DETECT REGISTRAR (non-blocking)
  if (deal.website) {
    detectAndStoreRegistrar(companyId, deal.website)
      .then((result) => {
        console.log(
          `✅ Auto-detected registrar: ${result.registrar} (${result.confidence})`
        );
      })
      .catch((error) => {
        console.error("⚠️ Registrar detection failed (non-critical):", error);
      });
  }

  // Create contact
  const { data: contact, error: contactErr } = await admin
    .from("contacts")
    .insert({
      first_name: first,
      last_name: last,
      email,
      phone: deal.phone ?? null,
      linked_user_id: null,
    })
    .select(`id`)
    .single();

  if (contactErr) throw new Error(contactErr.message);
  if (!contact?.id) throw new Error("Failed to create contact.");

  const contactId = contact.id as string;

  // Link contact <-> company
  const { error: linkErr } = await admin.from("contact_companies").insert({
    contact_id: contactId,
    company_id: companyId,
  });
  if (linkErr) throw new Error(linkErr.message);

  // Set company primary_contact_id
  const { error: pcErr } = await admin
    .from("companies")
    .update({ primary_contact_id: contactId })
    .eq("id", companyId);
  if (pcErr) throw new Error(pcErr.message);

  // Create project
  const startDate = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const { data: project, error: projErr } = await admin
    .from("projects")
    .insert({
      company_id: companyId,
      service_category_id: deal.service_category_id ?? null,
      start_date: startDate,
      budget: deal.budget ?? null,
      display_name: null,
      status: "active",
    })
    .select(`id`)
    .single();

  if (projErr) throw new Error(projErr.message);
  if (!project?.id) throw new Error("Failed to create project.");

  function addDaysYmd(startYmd: string, days: number) {
    const [y, m, d] = startYmd.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + days);
    return dt.toISOString().slice(0, 10);
  }

  function dueDateForPhase(startYmd: string, phaseTitle?: string) {
    const t = (phaseTitle ?? "").toLowerCase();

    if (t.includes("month 1")) return addDaysYmd(startYmd, 7);
    if (t.includes("month 2")) return addDaysYmd(startYmd, 37);
    if (t.includes("month 3")) return addDaysYmd(startYmd, 67);
    if (t.includes("+")) return addDaysYmd(startYmd, 67); // treat Month N+ as Month 3+

    return addDaysYmd(startYmd, 7); // fallback
  }

  const projectId = project.id as string;

  // Map task_groups and task_types for this service category
  const serviceCategoryId = (deal.service_category_id ?? "").trim();

  let groupBySlug = new Map<string, string>();
  let typeByName = new Map<string, { id: string; task_group_id: string | null }>();

  if (serviceCategoryId) {
    const { data: taskGroups, error: tgErr } = await admin
      .from("task_groups")
      .select(`id, slug`)
      .eq("service_category_id", serviceCategoryId);

    if (tgErr) throw new Error(tgErr.message);

    groupBySlug = new Map((taskGroups ?? []).map((g) => [g.slug, g.id]));

    const { data: taskTypes, error: ttErr } = await admin
      .from("task_types")
      .select(`id, name, task_group_id`)
      .eq("service_category_id", serviceCategoryId);

    if (ttErr) throw new Error(ttErr.message);

    typeByName = new Map(
      (taskTypes ?? []).map((t) => [
        (t.name ?? "").trim().toLowerCase(),
        { id: t.id, task_group_id: t.task_group_id ?? null },
      ])
    );
  }

  // Create tasks from editor_json (new: phases, old: groups)
  const editor: any = input.proposal.editor_json ?? {};
  const phases = Array.isArray(editor?.phases) ? editor.phases : null;
  const legacyGroups = safeArr(editor?.groups);

  const taskRows: any[] = [];

  function pushFromGroups(groupsArr: any[], phaseTitle?: string) {
    for (const g of groupsArr) {
      const groupKey = safeStr(g?.key ?? g?.group_key ?? g?.slug ?? "").trim();
      const items = safeArr(g?.items);

      for (const it of items) {
        if (!Boolean(it?.included)) continue;

        const label = safeStr(it?.label ?? it?.name ?? "").trim();
        if (!label) continue;

        const qtyRaw = it?.qty ?? it?.quantity ?? null;
        const qty =
          qtyRaw == null
            ? null
            : Number.isFinite(Number(qtyRaw))
            ? Number(qtyRaw)
            : null;

        const notes = safeStr(it?.notes ?? it?.description ?? "").trim() || null;

        const groupIdFromSlug = groupKey
          ? groupBySlug.get(groupKey) ?? null
          : null;

        const typeRec = typeByName.get(label.toLowerCase()) ?? null;

        // Preserve phase info in description
        const finalDescription =
          phaseTitle && phaseTitle.trim()
            ? [`[${phaseTitle.trim()}]`, notes].filter(Boolean).join(" ")
            : notes;

        const due_date = dueDateForPhase(startDate, phaseTitle);

        // frequency must be task_frequency enum; fallback to "none"
        const frequency =
          typeof it?.frequency === "string" &&
          ["none", "daily", "weekly", "monthly"].includes(it.frequency)
            ? it.frequency
            : "none";

        taskRows.push({
          name: label,
          project_id: projectId,
          quantity: qty,
          description: finalDescription,
          due_date,
          frequency,
          completed: false,
          task_type_id: typeRec?.id ?? null,
          task_type_custom: typeRec ? null : label,
          task_group_id: groupIdFromSlug ?? typeRec?.task_group_id ?? null,
        });
      }
    }
  }

  if (phases) {
    for (const ph of phases) {
      const phTitle = safeStr(ph?.title) || safeStr(ph?.key) || "";
      const phGroups = Array.isArray(ph?.groups) ? ph.groups : [];
      pushFromGroups(phGroups, phTitle);
    }
  } else {
    // legacy: month 1 only
    pushFromGroups(legacyGroups, "Month 1");
  }

  if (taskRows.length) {
    const { error: insTasksErr } = await admin.from("tasks").insert(taskRows);
    if (insTasksErr) throw new Error(insTasksErr.message);
  }

  // Mark deal converted (idempotency lock)
  const { error: updDealErr } = await admin
    .from("deals")
    .update({
      converted_project_id: projectId,
      converted_at: nowIso(),
    })
    .eq("id", deal.id)
    .is("converted_project_id", null);

  if (updDealErr) throw new Error(updDealErr.message);

  return { projectId };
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

  // ✅ Block any draft upserts once the deal is locked / won
  const { data: deal, error: dealErr } = await supabase
    .from("deals")
    .select(`is_locked, stage`)
    .eq("id", input.dealId)
    .single();

  if (dealErr) throw new Error(dealErr.message);

  if (deal?.is_locked || deal?.stage === "won") {
    throw new Error("This deal is locked (proposal signed).");
  }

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
 * - render template HTML -> PDF
 * - upload PDF to bucket proposal-pdfs (private)
 * - insert file row
 * - create secure link token (hash stored)
 * - emails:
 *    - internal always (with pdf)
 *    - prospect if email exists (with pdf + signing link)
 */
export async function submitProposal(
  dealId: string
): Promise<{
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

  // block submitting if deal locked
  {
    const { data: d, error } = await supabase
      .from("deals")
      .select("is_locked, stage")
      .eq("id", dealId)
      .single();

    if (error) throw new Error(error.message);
    if (d?.is_locked || d?.stage === "won") {
      throw new Error("This deal is locked (proposal signed).");
    }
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

  const contactEmail =
    (sent.prospect_email ?? "").trim() || (deal.email ?? "") || "—";

  const contactPhone = (deal.phone ?? "") || "—";

  const { phases, terms, authorization } = pickEditorSections(sent.editor_json);

  // build template html
  const html = proposalHtmlTemplate({
    contactName,
    contactEmail,
    contactPhone,

    companyName: deal.company_name ?? "—",
    website: deal.website ?? "",

    service: "",
    budget:
      deal.budget != null
        ? `$${Number(deal.budget).toLocaleString("en-US")}/m`
        : "",

    phases,
    terms,
    authorization,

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

  const base = process.env.APP_BASE_URL ?? "https://www.stratalogik.io/";
  const signingUrl = `${base}/proposal/${rawToken}`;

  // ---- EMAILS (non-blocking) ----
  const internalTo =
    (process.env.RESEND_REPLY_TO_EMAIL ?? "").trim() ||
    "brendan@mail.stratalogik.io";

  const internalSubject = `Proposal submitted: ${deal.company_name ?? "Deal"}`;

  await sendResendEmail({
    to: [internalTo],
    subject: internalSubject,
    html: `
      <h2>Proposal submitted</h2>
      <p><strong>Company:</strong> ${escapeHtml(deal.company_name ?? "—")}</p>
      <p><strong>Prospect:</strong> ${escapeHtml(contactName)}</p>
      <p><strong>Prospect email:</strong> ${escapeHtml(
        (sent.prospect_email ?? deal.email ?? "—").toString()
      )}</p>
      <p><strong>Signing link:</strong> <a href="${signingUrl}">${signingUrl}</a></p>
      <p><strong>Version:</strong> v${sent.version}</p>
    `,
    attachments: [
      {
        filename: `proposal_v${sent.version}.pdf`,
        content: pdfBuf,
      },
    ],
  });

  const prospectTo = (sent.prospect_email ?? deal.email ?? "").trim();
  if (looksLikeEmail(prospectTo)) {
    await sendResendEmail({
      to: [prospectTo],
      subject: "Your proposal is ready to review",
      html: `
        <p>Hi ${escapeHtml(contactName)},</p>
        <p>Your proposal is ready. Please review and sign using the secure link below:</p>
        <p><a href="${signingUrl}">Review & Sign Proposal</a></p>
        <p>If you have any issues opening the link, reply to this email.</p>
      `,
      attachments: [
        {
          filename: `proposal_v${sent.version}.pdf`,
          content: pdfBuf,
        },
      ],
    });
  }

  revalidatePath(`/deals/${dealId}`);

  return {
    proposal: sent as DealProposal,
    signingUrl,
    draftPdf: fileRow as DealProposalFile,
  };
}

/**
 * PUBLIC: validate token and return proposal (server-only via admin client).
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
  if (new Date(link.expires_at).getTime() < Date.now())
    throw new Error("Link expired.");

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
 * - uploads signature image (proposal-signatures bucket)
 * - uploads signed PDF (proposal-pdfs bucket)
 * - emails internal + optionally prospect confirmation
 */
export async function signProposal(input: {
  token: string;
  signerName: string;
  signerEmail?: string | null;
  signatureDataUrl: string;

  ip?: string | null;
  userAgent?: string | null;
}): Promise<{ proposalId: string; signedPdfPath: string; redirectTo?: string }> {
  const admin = supabaseAdmin();
  const tokenHash = hashToken(input.token);

  // 🔒 Atomically claim link (single-use) so double-clicks can't duplicate work
  const { data: claimed, error: claimErr } = await admin
    .from("deal_proposal_links")
    .update({ revoked_at: nowIso() })
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .select(`proposal_id, expires_at`)
    .maybeSingle();

  if (claimErr) throw new Error(claimErr.message);
  if (!claimed) throw new Error("Link already used or revoked.");
  if (new Date(claimed.expires_at).getTime() < Date.now())
    throw new Error("Link expired.");

  // Load proposal
  const { data: proposal, error: propErr } = await admin
    .from("deal_proposals")
    .select(PROPOSAL_SELECT)
    .eq("id", claimed.proposal_id)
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
  const deal = await fetchDealBasics(proposal.deal_id);

  const contactName = input.signerName || "—";
  const contactEmail =
    (input.signerEmail ?? "").trim() ||
    (proposal.prospect_email ?? "").trim() ||
    (deal.email ?? "") ||
    "—";

  const contactPhone = deal.phone ?? "—";

  const { phases, terms, authorization } = pickEditorSections(proposal.editor_json);

  // Generate signed PDF (embed signature into HTML)
  const html = proposalHtmlTemplate({
    contactName,
    contactEmail,
    contactPhone,

    companyName: deal.company_name ?? "—",
    website: deal.website ?? "",

    service: "",
    budget:
      deal.budget != null
        ? `$${Number(deal.budget).toLocaleString("en-US")}/m`
        : "",

    phases,
    terms,
    authorization,

    clientSignatureDataUrl: input.signatureDataUrl,
  });

  const signedPdfBuf = await renderHtmlToPdfBuffer(html);

  const signedPdfPath = `deal_${proposal.deal_id}/proposal_${proposal.id}_SIGNED_v${proposal.version}.pdf`;

  const { error: pdfUpErr } = await admin.storage
    .from("proposal-pdfs")
    .upload(signedPdfPath, signedPdfBuf, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (pdfUpErr) throw new Error(pdfUpErr.message);

  const { error: fileErr } = await admin.from("deal_proposal_files").insert({
    proposal_id: proposal.id,
    kind: "signed_pdf",
    storage_path: signedPdfPath,
  });

  if (fileErr) throw new Error(fileErr.message);

  // Store signed proposal metadata directly on the deal (for easy UI rendering)
  const { error: dealSigErr } = await admin
    .from("deals")
    .update({
      signed_proposal_path: signedPdfPath,
      signed_proposal_at: signedAtIso,
    })
    .eq("id", proposal.deal_id);

  if (dealSigErr) throw new Error(dealSigErr.message);

  // Mark proposal signed
  const { error: signedErr } = await admin
    .from("deal_proposals")
    .update({ status: "signed", signed_at: signedAtIso })
    .eq("id", proposal.id);

  if (signedErr) throw new Error(signedErr.message);

  // Convert signed proposal -> create company/contact/project/tasks (+ client user)
  let convertedProjectId: string | null = null;
  let clientEmailTo: string | null = null;

  try {
    // ✅ optional: use RPC if you have it; if not, fallback to JS converter.
    // If you have NOT created the SQL function yet, this will throw and you'll hit the fallback.
    try {
      const { data: conv, error: convErr } = await admin.rpc(
        "convert_signed_proposal_to_project",
        {
          p_proposal_id: proposal.id,
          p_signer_name: input.signerName,
          p_signer_email: input.signerEmail ?? null,
        }
      );

      if (convErr) throw convErr;

      const row = Array.isArray(conv) ? conv[0] : conv;
      convertedProjectId = row?.project_id ?? null;
    } catch (rpcErr) {
      console.warn(
        "convert_signed_proposal_to_project RPC not available or failed; falling back to JS conversion.",
        rpcErr
      );

      const res = await convertSignedProposalToProject({
        admin,
        proposal: proposal as DealProposal,
        signerName: input.signerName,
        signerEmail: input.signerEmail ?? null,
      });

      convertedProjectId = res.projectId ?? null;
    }

    // Set deal to Closed Won + lock it + store conversion link
    await admin
      .from("deals")
      .update({
        stage: "won",
        is_locked: true,
        locked_at: nowIso(),
        locked_reason: "Proposal signed",
        converted_project_id: convertedProjectId,
        converted_at: nowIso(),
      })
      .eq("id", proposal.deal_id);

    // Invite client user (if we have an email) and send them straight to dashboard after auth
    clientEmailTo = contactEmail?.trim() || null;

    if (clientEmailTo && looksLikeEmail(clientEmailTo)) {
      // Find client role id (you already have roles table)
      const { data: clientRole, error: roleErr } = await admin
        .from("roles")
        .select("id")
        .eq("slug", "client")
        .single();

      if (roleErr) throw new Error(roleErr.message);

      const base = process.env.APP_BASE_URL ?? "https://www.stratalogik.io/";

      // Create user account (email confirmed, but no password yet)
      const { data: authData, error: createErr } =
        await admin.auth.admin.createUser({
          email: clientEmailTo,
          email_confirm: true,
          user_metadata: {
            role: "client",
            deal_id: proposal.deal_id,
            proposal_id: proposal.id,
            project_id: convertedProjectId,
            name: input.signerName,
          },
        });

      if (createErr) throw new Error(createErr.message);

      const authUserId = authData.user?.id ?? null;

      try {
        // Generate magic link token
        const { data: magicLinkData, error: magicError } =
          await admin.auth.admin.generateLink({
            type: "magiclink",
            email: clientEmailTo,
            options: {
              redirectTo: `${base}/`,
            },
          });

        if (magicError) {
          console.error("Magic link generation failed:", magicError);
          throw magicError;
        }

        // Send via your Resend API
        if (magicLinkData?.properties?.action_link) {
          await sendResendEmail({
            to: [clientEmailTo],
            subject: "Welcome to Peak Marketing Portal",
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
                <div style="text-align: center; margin-bottom: 40px;">
                  <h1 style="color: #111; font-size: 28px; font-weight: 700; margin: 0 0 10px 0;">
                    Welcome to Peak Marketing!
                  </h1>
                  <p style="color: #666; font-size: 16px; margin: 0;">
                    Your proposal has been signed. Let's get started.
                  </p>
                </div>

                <div style="background: #f8f9fa; border-radius: 12px; padding: 30px; margin-bottom: 30px;">
                  <p style="color: #333; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                    Click the button below to access your client dashboard:
                  </p>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${magicLinkData.properties.action_link}"
                      style="display: inline-block; background: #4f9eff; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                      Access Dashboard
                    </a>
                  </div>

                  <p style="color: #666; font-size: 13px; line-height: 1.5; margin: 20px 0 0 0;">
                    Or copy and paste this link into your browser:<br>
                    <span style="color: #4f9eff; word-break: break-all;">${magicLinkData.properties.action_link}</span>
                  </p>
                </div>

                <div style="border-top: 1px solid #e5e7eb; padding-top: 20px;">
                  <p style="color: #999; font-size: 13px; line-height: 1.5; margin: 0;">
                    <strong>Note:</strong> This link expires in 24 hours and can only be used once.
                  </p>
                  <p style="color: #999; font-size: 12px; line-height: 1.5; margin: 10px 0 0 0;">
                    If you didn't request this, you can safely ignore this email.
                  </p>
                </div>
              </div>
            `,
          });

          console.log(`✅ Magic link sent to ${clientEmailTo} via Resend API`);
        }
      } catch (error) {
        console.error("⚠️ Magic link email failed:", error);
        // Don't throw - account still created, user can use "forgot password" later
      }

      // Ensure user_profiles row exists + is client
      if (authUserId) {
        await admin.from("user_profiles").upsert(
          {
            auth_user_id: authUserId,
            role_id: (clientRole as any).id,
          },
          { onConflict: "auth_user_id" }
        );
      }
    }
  } catch (e) {
    console.error("Conversion failed:", e);
    // Don't throw - signing already persisted; you can retry conversion later
  }

  // Email internal (signed)
  const internalTo =
    (process.env.RESEND_REPLY_TO_EMAIL ?? "").trim() ||
    "brendan@mail.stratalogik.io";

  await sendResendEmail({
    to: [internalTo],
    subject: `Proposal signed: ${deal.company_name ?? "Deal"}`,
    html: `
      <h2>Proposal signed</h2>
      <p><strong>Company:</strong> ${escapeHtml(deal.company_name ?? "—")}</p>
      <p><strong>Signed by:</strong> ${escapeHtml(contactName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(contactEmail)}</p>
      <p><strong>Signed at:</strong> ${escapeHtml(toMDY(signedAtIso))}</p>
      <p><strong>Proposal:</strong> v${proposal.version}</p>
      ${
        convertedProjectId
          ? `<p><strong>Project created:</strong> ${escapeHtml(convertedProjectId)}</p>`
          : ""
      }
    `,
    attachments: [
      {
        filename: `proposal_SIGNED_v${proposal.version}.pdf`,
        content: signedPdfBuf,
      },
    ],
  });

  // Optional: prospect confirmation
  const prospectTo = contactEmail.trim();
  if (looksLikeEmail(prospectTo)) {
    await sendResendEmail({
      to: [prospectTo],
      subject: "Thanks — we received your signed proposal",
      html: `
        <p>Hi ${escapeHtml(contactName)},</p>
        <p>Thanks — we received your signed proposal.</p>
        <p>You’ll receive next steps shortly.</p>
        <p><strong>Next:</strong> Check your email for a secure link to access your dashboard.</p>
      `,
      attachments: [
        {
          filename: `proposal_SIGNED_v${proposal.version}.pdf`,
          content: signedPdfBuf,
        },
      ],
    });
  }

  revalidatePath(`/deals/${proposal.deal_id}`);

  return {
    proposalId: proposal.id,
    signedPdfPath,
    redirectTo: `/check-email?email=${encodeURIComponent(
      clientEmailTo || contactEmail
    )}`,
  };
}
