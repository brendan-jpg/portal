"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Lead, LeadConversation, LeadMessage } from "@/lib/leads/types";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);

/* ======================
   helpers
====================== */

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function normEmail(v: any): string {
  return String(v ?? "").trim().toLowerCase();
}

function previewFromText(text: string | null, max = 160) {
  const s = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!s) return null;
  return s.length <= max ? s : s.slice(0, max - 1) + "…";
}

function cleanMessageId(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (s.startsWith("<") && s.endsWith(">")) return s;
  const m = s.match(/<[^>]+>/);
  return m ? m[0] : `<${s}>`;
}

function dedupe(arr: string[]) {
  return Array.from(new Set(arr));
}

/**
 * Resend inbound bodies are NOT guaranteed immediately after webhook.
 * Retry until html/text is present.
 */
async function fetchInboundBody(emailId: string) {
  if (isBlank(process.env.RESEND_API_KEY)) {
    throw new Error("Missing RESEND_API_KEY");
  }

  // keep it reasonable for serverless
  const delays = [0, 300, 900, 1800, 3000, 4500];

  let lastErr: any = null;

  for (const delay of delays) {
    if (delay) await new Promise((r) => setTimeout(r, delay));

    try {
      const { data, error } = await resend.emails.receiving.get(emailId);
      if (error) throw new Error(error.message);

      const hasHtml = !!(data as any)?.html;
      const hasText = !!(data as any)?.text;

      // optional debug (leave on while you’re fixing it)
      console.log("[resend.receiving.get]", {
        emailId,
        delay,
        hasHtml,
        hasText,
        keys: data ? Object.keys(data as any) : null,
      });

      if (hasHtml || hasText) {
        return {
          html: ((data as any).html ?? null) as string | null,
          text: ((data as any).text ?? null) as string | null,
        };
      }
    } catch (e: any) {
      lastErr = e;
    }
  }

  throw new Error(
    lastErr?.message ??
      "Inbound email body not available after retries (receiving.get)"
  );
}

/* ======================
   selects
====================== */

const LEAD_SELECT = `
  id, email, first_name, last_name, company_name, phone, website,
  status, owner_user_id, notes, last_contacted_at, last_inbound_at,
  created_at, updated_at
`;

const CONVO_SELECT = `
  id, lead_id, status, subject_canonical,
  last_message_at, last_message_preview,
  created_at, updated_at
`;

const MESSAGE_SELECT = `
  id, conversation_id, lead_id, direction, status,
  from_name, from_email, to_email,
  cc_email, bcc_email,
  subject, text_body, html_body, occurred_at,
  message_id, in_reply_to, reference_ids,
  provider, provider_message_id, provider_error,
  created_at, updated_at
`;

/* ======================
   lead helpers
====================== */

export async function upsertLeadByEmail(input: {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  website?: string | null;
}): Promise<Lead> {
  const supabase = await supabaseServer();
  const email = normEmail(input.email);
  if (isBlank(email)) throw new Error("Email is required.");

  const { data: existing, error: exErr } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("email", email)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (existing) return existing as Lead;

  const { data, error } = await supabase
    .from("leads")
    .insert({
      email,
      first_name: input.first_name ?? null,
      last_name: input.last_name ?? null,
      company_name: input.company_name ?? null,
      phone: input.phone ?? null,
      website: input.website ?? null,
      status: "new",
    })
    .select(LEAD_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/leads");
  return data as Lead;
}

export async function getOrCreateLeadConversation(
  leadId: string
): Promise<LeadConversation> {
  const supabase = await supabaseServer();

  const { data: existing, error: exErr } = await supabase
    .from("lead_conversations")
    .select(CONVO_SELECT)
    .eq("lead_id", leadId)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (existing) return existing as LeadConversation;

  const { data, error } = await supabase
    .from("lead_conversations")
    .insert({ lead_id: leadId, status: "open" })
    .select(CONVO_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return data as LeadConversation;
}

/* ======================
   create lead (UI)
====================== */

export type CreateLeadInput = {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  website?: string | null;
  status?: string | null;
  owner_user_id?: string | null;
  notes?: string | null;
};

export type LeadRow = Lead & {
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

const LEAD_WITH_CONVO_SELECT = `
  ${LEAD_SELECT},
  convo:lead_conversations!lead_conversations_lead_id_fkey (
    id,
    last_message_at,
    last_message_preview
  )
`;

export async function createLead(input: CreateLeadInput): Promise<LeadRow> {
  const supabase = await supabaseServer();

  const email = normEmail(input.email);
  if (isBlank(email)) throw new Error("Email is required.");
  if (!email.includes("@") || email.startsWith("@")) {
    throw new Error("Please enter a valid email address.");
  }

  // If it already exists, return it (nice UX)
  const { data: existing, error: exErr } = await supabase
    .from("leads")
    .select(LEAD_WITH_CONVO_SELECT)
    .eq("email", email)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (existing) {
    revalidatePath("/leads");
    return existing as unknown as LeadRow;
  }

  const status = isBlank(input.status) ? "new" : String(input.status).trim();

  // 1) insert lead
  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .insert({
      email,
      first_name: isBlank(input.first_name) ? null : input.first_name,
      last_name: isBlank(input.last_name) ? null : input.last_name,
      company_name: isBlank(input.company_name) ? null : input.company_name,
      phone: isBlank(input.phone) ? null : input.phone,
      website: isBlank(input.website) ? null : input.website,
      status,
      owner_user_id: isBlank(input.owner_user_id) ? null : input.owner_user_id,
      notes: isBlank(input.notes) ? null : input.notes,
    })
    .select(LEAD_SELECT)
    .single();

  if (leadErr) {
    if ((leadErr as any)?.code === "23505") {
      throw new Error("A lead with this email already exists.");
    }
    throw new Error(leadErr.message);
  }

  // 2) insert conversation (one per lead)
  const { data: convo, error: convoErr } = await supabase
    .from("lead_conversations")
    .insert({ lead_id: (lead as any).id, status: "open" })
    .select("id, last_message_at, last_message_preview")
    .single();

  if (convoErr) throw new Error(convoErr.message);

  const row: LeadRow = {
    ...(lead as any),
    convo: convo as any,
  };

  revalidatePath("/leads");
  revalidatePath(`/leads/${row.id}`);

  return row;
}

/* ======================
   outbound email
====================== */

export type SendLeadEmailInput = {
  lead_id: string;
  subject: string;
  text?: string | null;
  html?: string | null;

  // ✅ UI uses this
  reply_to_message_id?: string | null;
};

export async function sendLeadEmail(
  input: SendLeadEmailInput
): Promise<LeadMessage> {
  if (isBlank(process.env.RESEND_FROM_EMAIL)) throw new Error("Missing RESEND_FROM_EMAIL");
  if (isBlank(input.subject)) throw new Error("Subject is required.");
  if (isBlank(input.text) && isBlank(input.html)) {
    throw new Error("Email must include text or html.");
  }

  const supabase = await supabaseServer();

  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("id", input.lead_id)
    .maybeSingle();

  if (leadErr) throw new Error(leadErr.message);
  if (!lead) throw new Error("Lead not found");
  if (isBlank((lead as any).email)) throw new Error("Lead email missing");

  const convo = await getOrCreateLeadConversation((lead as any).id);

  // Threading from an existing message (optional)
  let in_reply_to: string | null = null;
  let reference_ids: string[] | null = null;

  if (!isBlank(input.reply_to_message_id)) {
    const { data: m, error: mErr } = await supabase
      .from("lead_messages")
      .select("message_id, reference_ids")
      .eq("id", String(input.reply_to_message_id))
      .eq("conversation_id", convo.id)
      .maybeSingle();

    if (mErr) throw new Error(mErr.message);

    in_reply_to = cleanMessageId((m as any)?.message_id ?? null);
    const refs = (m as any)?.reference_ids;
    reference_ids = Array.isArray(refs) ? (refs as string[]) : null;
  }

  const emailPayload: any = {
    from: process.env.RESEND_FROM_EMAIL!,
    to: (lead as any).email,
    subject: input.subject,
  };

  if (!isBlank(input.text)) emailPayload.text = input.text;
  if (!isBlank(input.html)) emailPayload.html = input.html;

  if (in_reply_to || (reference_ids && reference_ids.length)) {
    emailPayload.headers = {
      ...(in_reply_to ? { "In-Reply-To": in_reply_to } : {}),
      ...(reference_ids?.length ? { References: reference_ids.join(" ") } : {}),
    };
  }

  // ✅ cast avoids Resend TS union issues
  const res = await resend.emails.send(emailPayload as any);

  const occurred_at = new Date().toISOString();

  const provider_message_id =
    (res as any)?.data?.id ?? (res as any)?.id ?? null;
  const provider_error =
    (res as any)?.error?.message ?? null;

  const { data: msg, error } = await supabase
    .from("lead_messages")
    .insert({
      conversation_id: convo.id,
      lead_id: (lead as any).id,
      direction: "outbound",
      status: provider_error ? "failed" : "sent",
      from_email: process.env.RESEND_FROM_EMAIL!,
      to_email: (lead as any).email,
      subject: input.subject,
      text_body: input.text ?? null,
      html_body: input.html ?? null,
      occurred_at,
      message_id: null,
      in_reply_to,
      reference_ids,
      provider: "resend",
      provider_message_id,
      provider_error,
    })
    .select(MESSAGE_SELECT)
    .single();

  if (error) throw new Error(error.message);

  await supabase
    .from("leads")
    .update({
      status: "contacted",
      last_contacted_at: occurred_at,
    })
    .eq("id", (lead as any).id);

  await supabase
    .from("lead_conversations")
    .update({
      last_message_at: occurred_at,
      last_message_preview: previewFromText(input.text ?? null),
      subject_canonical: convo.subject_canonical ?? input.subject,
    })
    .eq("id", convo.id);

  revalidatePath("/leads");
  revalidatePath(`/leads/${(lead as any).id}`);

  return msg as LeadMessage;
}

/* ======================
   message list (UI)
====================== */

export type LeadMessageRow = {
  id: string;
  lead_id: string;
  direction: "inbound" | "outbound" | string;
  subject: string | null;
  preview: string | null;
  from_email: string | null;
  to_email: string | null;
  occurred_at: string | null;
};

export async function getLeadMessages(input: {
  lead_id: string;
  limit?: number;
}): Promise<LeadMessageRow[]> {
  const supabase = await supabaseServer();
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);

  const { data, error } = await supabase
    .from("lead_messages")
    .select(
      `id, lead_id, direction, subject, text_body, from_email, to_email, occurred_at`
    )
    .eq("lead_id", input.lead_id)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data ?? []).map((m: any) => ({
    id: m.id,
    lead_id: m.lead_id,
    direction: m.direction ?? "inbound",
    subject: m.subject ?? null,
    preview: previewFromText(m.text_body ?? null),
    from_email: m.from_email ?? null,
    to_email: m.to_email ?? null,
    occurred_at: m.occurred_at ?? null,
  }));
}

/* ======================
   inbound webhook helper
====================== */

export async function adminUpsertInboundForLead(params: {
  from_email: string;
  from_name?: string | null;
  to_email?: string | null;
  subject?: string | null;
  occurred_at?: string | null;

  // webhook metadata
  message_id?: string | null;
  in_reply_to?: string | null;
  reference_ids?: string[] | null;

  // 🔥 REQUIRED: Resend "email_id" used for receiving.get
  provider_message_id: string;
}): Promise<void> {
  const admin = supabaseAdmin();

  const from_email = normEmail(params.from_email);
  if (isBlank(from_email)) throw new Error("Missing from_email");

  const occurred_at = params.occurred_at ?? new Date().toISOString();

  // 1) lead
  const { data: leadRow, error: leadErr } = await admin
    .from("leads")
    .select("id")
    .eq("email", from_email)
    .maybeSingle();

  if (leadErr) throw new Error(leadErr.message);

  let leadId = (leadRow as any)?.id ?? null;

  if (!leadId) {
    const { data: created, error: cErr } = await admin
      .from("leads")
      .insert({ email: from_email, status: "new" })
      .select("id")
      .single();

    if (cErr) throw new Error(cErr.message);
    leadId = (created as any).id;
  }

  // 2) conversation (one per lead)
  const { data: convoRow, error: convoErr } = await admin
    .from("lead_conversations")
    .select("id")
    .eq("lead_id", leadId)
    .maybeSingle();

  if (convoErr) throw new Error(convoErr.message);

  let convoId = (convoRow as any)?.id ?? null;

  if (!convoId) {
    const { data: created, error: cErr } = await admin
      .from("lead_conversations")
      .insert({ lead_id: leadId, status: "open" })
      .select("id")
      .single();

    if (cErr) throw new Error(cErr.message);
    convoId = (created as any).id;
  }

  // 3) dedupe by message_id (you have unique index)
  const message_id = cleanMessageId(params.message_id ?? null);
  const in_reply_to = cleanMessageId(params.in_reply_to ?? null);
  const reference_ids = params.reference_ids?.length
    ? dedupe(params.reference_ids.map((x) => cleanMessageId(x)).filter(Boolean) as string[])
    : null;

  if (message_id) {
    const { data: dup, error: dupErr } = await admin
      .from("lead_messages")
      .select("id, text_body, html_body, provider_message_id")
      .eq("message_id", message_id)
      .maybeSingle();

    if (dupErr) throw new Error(dupErr.message);

    // already inserted -> but we can still try to backfill body if missing
    if ((dup as any)?.id) {
      const existingId = (dup as any).id as string;

      const hasBody = !isBlank((dup as any)?.text_body) || !isBlank((dup as any)?.html_body);
      if (!hasBody) {
        const body = await fetchInboundBody(params.provider_message_id);
        await admin
          .from("lead_messages")
          .update({
            text_body: body.text,
            html_body: body.html,
            provider_message_id: params.provider_message_id,
            provider_error: null,
          })
          .eq("id", existingId);
      }

      await admin
        .from("leads")
        .update({
          status: "replied",
          last_inbound_at: occurred_at,
        })
        .eq("id", leadId);

      await admin
        .from("lead_conversations")
        .update({
          last_message_at: occurred_at,
          last_message_preview: previewFromText(
            !hasBody ? (await fetchInboundBody(params.provider_message_id)).text : ((dup as any)?.text_body ?? null)
          ),
          subject_canonical: params.subject ?? null,
        })
        .eq("id", convoId);

      revalidatePath("/leads");
      revalidatePath(`/leads/${leadId}`);
      return;
    }
  }

  // 4) insert stub message first (no bodies)
  const { data: inserted, error: insertErr } = await admin
    .from("lead_messages")
    .insert({
      conversation_id: convoId,
      lead_id: leadId,
      direction: "inbound",
      status: "received",
      from_name: params.from_name ?? null,
      from_email,
      to_email: params.to_email ?? null,
      subject: params.subject ?? null,
      text_body: null,
      html_body: null,
      occurred_at,
      message_id,
      in_reply_to,
      reference_ids,
      provider: "resend",
      provider_message_id: params.provider_message_id,
      provider_error: null,
    })
    .select("id")
    .single();

  if (insertErr) throw new Error(insertErr.message);
  if (!inserted?.id) throw new Error("Failed to insert inbound lead message");

  // 5) fetch body + update message
  try {
    const body = await fetchInboundBody(params.provider_message_id);

    await admin
      .from("lead_messages")
      .update({
        text_body: body.text,
        html_body: body.html,
        provider_error: null,
      })
      .eq("id", inserted.id);

    await admin
      .from("lead_conversations")
      .update({
        last_message_at: occurred_at,
        last_message_preview: previewFromText(body.text),
        subject_canonical: params.subject ?? null,
      })
      .eq("id", convoId);
  } catch (e: any) {
    await admin
      .from("lead_messages")
      .update({
        provider_error: e?.message ?? "Failed to fetch inbound body",
      })
      .eq("id", inserted.id);

    // still update conversation timestamps, just preview null
    await admin
      .from("lead_conversations")
      .update({
        last_message_at: occurred_at,
        last_message_preview: null,
        subject_canonical: params.subject ?? null,
      })
      .eq("id", convoId);
  }

  // 6) update lead
  await admin
    .from("leads")
    .update({
      status: "replied",
      last_inbound_at: occurred_at,
    })
    .eq("id", leadId);

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
}
