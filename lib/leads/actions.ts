"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Lead, Conversation, Message } from "@/lib/leads/types";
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

function normPhone(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const cleaned = s.replace(/[^\d+]/g, "");
  return cleaned || null;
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

      // optional debug (leave on while you're fixing it)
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
  created_at
`;

const CONVO_SELECT = `
  id, entity_type, entity_id, status, subject_canonical,
  last_message_at, last_message_preview,
  created_at, updated_at
`;

const MESSAGE_SELECT = `
  id, conversation_id, entity_type, entity_id, direction, status,
  from_name, from_email, to_email,
  cc_email, bcc_email,
  subject, text_body, html_body, occurred_at,
  message_id, in_reply_to, reference_ids,
  provider, provider_message_id, provider_error,
  created_at, updated_at
`;

/* ======================
   lead owner
====================== */

export async function updateLeadOwner(input: {
  entity_id: string;
  owner_user_id: string | null;
}): Promise<void> {
  const supabase = await supabaseServer();

  const entity_id = String(input.entity_id ?? "").trim();
  if (isBlank(entity_id)) throw new Error("Missing entity_id");

  const owner_user_id = isBlank(input.owner_user_id)
    ? null
    : String(input.owner_user_id).trim();

  const { error } = await supabase
    .from("leads")
    .update({ owner_user_id })
    .eq("id", entity_id);

  if (error) throw new Error(error.message);

  revalidatePath("/leads");
  revalidatePath(`/leads/${entity_id}`);
}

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

  // If it already exists, return it (avoids overwriting status/owner/etc.)
  const { data: existing, error: exErr } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("email", email)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (existing) return existing as Lead;

  // Insert with DB default status ('new') unless you explicitly want to set it
  const { data, error } = await supabase
    .from("leads")
    .insert({
      email,
      first_name: isBlank(input.first_name) ? null : input.first_name,
      last_name: isBlank(input.last_name) ? null : input.last_name,
      company_name: isBlank(input.company_name) ? null : input.company_name,
      phone: normPhone(input.phone),
      website: isBlank(input.website) ? null : input.website,
      status: "new",
    })
    .select(LEAD_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/leads");
  return data as Lead;
}

export async function getOrCreateConversation(leadId: string): Promise<Conversation> {
  const supabase = await supabaseServer();

  const { data: existing, error: exErr } = await supabase
    .from("conversations")
    .select(CONVO_SELECT)
    .eq("entity_type", "lead")
    .eq("entity_id", leadId)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (existing) return existing as Conversation;

  const { data, error } = await supabase
    .from("conversations")
    .insert({ entity_type: "lead", entity_id: leadId, status: "open" })
    .select(CONVO_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return data as Conversation;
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
  convo?:
    | {
        id: string;
        last_message_at: string | null;
        last_message_preview: string | null;
      }
    | null;
};

const LEAD_WITH_CONVO_SELECT = `
  ${LEAD_SELECT}
`;

/* helper to fetch convo header for a lead */
async function getLeadConvoHeader(supabase: any, leadId: string) {
  const { data, error } = await supabase
    .from("conversations")
    .select("id, last_message_at, last_message_preview")
    .eq("entity_type", "lead")
    .eq("entity_id", leadId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ?? null;
}

export async function createLead(input: CreateLeadInput): Promise<LeadRow> {
  const supabase = await supabaseServer();

  // Default owner to the currently logged-in user (UI-created leads)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const defaultOwnerId = user?.id ?? null;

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
    const convo0 = await getLeadConvoHeader(supabase, (existing as any).id);
    revalidatePath("/leads");
    return { ...(existing as any), convo: convo0 };
  }

  // lead_status is an enum in DB; normalize to lowercase to avoid "New" / "NEW"
  const status = isBlank(input.status)
    ? "new"
    : String(input.status).trim().toLowerCase();

  // 1) insert lead
  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .insert({
      email,
      first_name: isBlank(input.first_name) ? null : input.first_name,
      last_name: isBlank(input.last_name) ? null : input.last_name,
      company_name: isBlank(input.company_name) ? null : input.company_name,
      phone: normPhone(input.phone),
      website: isBlank(input.website) ? null : input.website,
      status,
      owner_user_id: isBlank(input.owner_user_id)
        ? defaultOwnerId
        : String(input.owner_user_id).trim(),
      notes: isBlank(input.notes) ? null : input.notes,
      source: "manual",
    })
    .select(LEAD_SELECT)
    .single();

  if (leadErr) {
    // If a duplicate slipped through (race condition), fetch + return existing for UX
    if ((leadErr as any)?.code === "23505") {
      const { data: existing2, error: ex2Err } = await supabase
        .from("leads")
        .select(LEAD_WITH_CONVO_SELECT)
        .eq("email", email)
        .maybeSingle();

      if (ex2Err) throw new Error(ex2Err.message);

      if (existing2) {
        const convo2 = await getLeadConvoHeader(supabase, (existing2 as any).id);
        revalidatePath("/leads");
        return { ...(existing2 as any), convo: convo2 };
      }

      throw new Error("A lead with this email already exists.");
    }

    throw new Error(leadErr.message);
  }

  // 2) insert conversation (one per lead)
  const { data: convo, error: convoErr } = await supabase
    .from("conversations")
    .insert({ entity_type: "lead", entity_id: (lead as any).id, status: "open" })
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
  entity_id: string;
  subject: string;
  text: string;
  html?: string | null;
  reply_to_message_id?: string | null;
};

export async function sendLeadEmail(input: SendLeadEmailInput): Promise<Message> {
  const supabase = await supabaseServer();

  const leadId = input.entity_id;
  const subject = String(input.subject ?? "").trim();
  const text = String(input.text ?? "").trim();

  if (isBlank(leadId)) throw new Error("Missing entity_id");
  if (isBlank(subject)) throw new Error("Subject is required.");
  if (isBlank(text)) throw new Error("Message is required.");

  // 1) lead
  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("id", leadId)
    .maybeSingle();

  if (leadErr) throw new Error(leadErr.message);
  if (!lead) throw new Error("Lead not found.");

  // 2) convo
  const convo = await getOrCreateConversation((lead as any).id);

  // 3) build references
  let in_reply_to: string | null = null;
  let reference_ids: string[] | null = null;

  if (!isBlank(input.reply_to_message_id)) {
    const { data: replyMsg, error: repErr } = await supabase
      .from("messages")
      .select("message_id, in_reply_to, reference_ids")
      .eq("id", input.reply_to_message_id!)
      .maybeSingle();

    if (repErr) throw new Error(repErr.message);

    if (replyMsg?.message_id) {
      in_reply_to = replyMsg.message_id;
      const baseRefs = replyMsg.reference_ids ?? [];
      reference_ids = dedupe([...baseRefs, replyMsg.message_id]);
    }
  }

  // 4) send via Resend
  const fromAddress = process.env.RESEND_FROM_ADDRESS!;
  if (isBlank(fromAddress)) {
    throw new Error("Missing RESEND_FROM_ADDRESS env");
  }

  const { data: resendData, error: resendErr } = await resend.emails.send({
    from: fromAddress,
    to: (lead as any).email,
    subject,
    text,
    html: input.html ?? undefined,
    headers: in_reply_to
      ? {
          "In-Reply-To": in_reply_to,
          References: reference_ids?.join(" ") ?? in_reply_to,
        }
      : undefined,
  });

  if (resendErr) throw new Error(resendErr.message);

  const provider_message_id = resendData?.id ?? null;
  const occurred_at = new Date().toISOString();

  // 5) insert message
  const { data: msg, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: convo.id,
      entity_type: "lead",
      entity_id: (lead as any).id,
      direction: "outbound",
      status: "sent",
      from_email: fromAddress,
      to_email: (lead as any).email,
      subject,
      text_body: text,
      html_body: input.html ?? null,
      occurred_at,
      message_id: null,
      in_reply_to,
      reference_ids,
      provider: "resend",
      provider_message_id,
      provider_error: null,
    })
    .select(MESSAGE_SELECT)
    .single();

  if (error) throw new Error(error.message);

  // 6) update lead status to "outbound" and set last_contacted_at
  await supabase
    .from("leads")
    .update({
      status: "outbound",
      last_contacted_at: occurred_at,
    })
    .eq("id", (lead as any).id);

  // 7) update conversation
  await supabase
    .from("conversations")
    .update({
      last_message_at: occurred_at,
      last_message_preview: previewFromText(input.text ?? null),
      subject_canonical: convo.subject_canonical ?? input.subject,
    })
    .eq("id", convo.id);

  revalidatePath("/leads");
  revalidatePath(`/leads/${(lead as any).id}`);

  return msg as Message;
}

/* ======================
   message list (UI)
====================== */

export type MessageRow = {
  id: string;
  entity_id: string;
  direction: "inbound" | "outbound" | string;
  subject: string | null;
  preview: string | null;
  from_email: string | null;
  to_email: string | null;
  occurred_at: string | null;
};

export async function getMessages(input: {
  entity_type: "lead" | "contact";
  entity_id: string;
  limit?: number;
}): Promise<MessageRow[]> {
  const supabase = await supabaseServer();
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);

  const { data, error } = await supabase
    .from("messages")
    .select(`id, entity_id, direction, subject, text_body, from_email, to_email, occurred_at`)
    .eq("entity_type", input.entity_type)
    .eq("entity_id", input.entity_id)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data ?? []).map((m: any) => ({
    id: m.id,
    entity_id: m.entity_id,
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

  // REQUIRED: Resend "email_id" used for receiving.get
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
      .insert({ email: from_email, status: "new", source: "inbound" })
      .select("id")
      .single();

    if (cErr) throw new Error(cErr.message);
    leadId = (created as any).id;
  }

  // 2) conversation (one per lead)
  const { data: convoRow, error: convoErr } = await admin
    .from("conversations")
    .select("id")
    .eq("entity_type", "lead")
    .eq("entity_id", leadId)
    .maybeSingle();

  if (convoErr) throw new Error(convoErr.message);

  let convoId = (convoRow as any)?.id ?? null;

  if (!convoId) {
    const { data: created, error: cErr } = await admin
      .from("conversations")
      .insert({ entity_type: "lead", entity_id: leadId, status: "open" })
      .select("id")
      .single();

    if (cErr) throw new Error(cErr.message);
    convoId = (created as any).id;
  }

  // 3) dedupe by message_id
  const message_id = cleanMessageId(params.message_id ?? null);
  const in_reply_to = cleanMessageId(params.in_reply_to ?? null);
  const reference_ids = params.reference_ids?.length
    ? dedupe(
        params.reference_ids
          .map((x) => cleanMessageId(x))
          .filter(Boolean) as string[]
      )
    : null;

  if (message_id) {
    const { data: dup, error: dupErr } = await admin
      .from("messages")
      .select("id, text_body, html_body, provider_message_id")
      .eq("message_id", message_id)
      .maybeSingle();

    if (dupErr) throw new Error(dupErr.message);

    // already inserted -> try backfill body if missing
    if ((dup as any)?.id) {
      const existingId = (dup as any).id as string;

      const hasBody =
        !isBlank((dup as any)?.text_body) || !isBlank((dup as any)?.html_body);

      if (!hasBody) {
        const body = await fetchInboundBody(params.provider_message_id);
        await admin
          .from("messages")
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
          status: "inbound",
          last_inbound_at: occurred_at,
          source: "inbound",
        })
        .eq("id", leadId);

      const previewText = !hasBody
        ? (await fetchInboundBody(params.provider_message_id)).text
        : ((dup as any)?.text_body ?? null);

      await admin
        .from("conversations")
        .update({
          last_message_at: occurred_at,
          last_message_preview: previewFromText(previewText),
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
    .from("messages")
    .insert({
      conversation_id: convoId,
      entity_type: "lead",
      entity_id: leadId,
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
      .from("messages")
      .update({
        text_body: body.text,
        html_body: body.html,
        provider_error: null,
      })
      .eq("id", inserted.id);

    await admin
      .from("conversations")
      .update({
        last_message_at: occurred_at,
        last_message_preview: previewFromText(body.text),
        subject_canonical: params.subject ?? null,
      })
      .eq("id", convoId);
  } catch (e: any) {
    await admin
      .from("messages")
      .update({
        provider_error: e?.message ?? "Failed to fetch inbound body",
      })
      .eq("id", inserted.id);

    await admin
      .from("conversations")
      .update({
        last_message_at: occurred_at,
        last_message_preview: null,
        subject_canonical: params.subject ?? null,
      })
      .eq("id", convoId);
  }

  // 6) update lead status to "inbound"
  await admin
    .from("leads")
    .update({
      status: "inbound",
      last_inbound_at: occurred_at,
      source: "inbound",
    })
    .eq("id", leadId);

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
}
