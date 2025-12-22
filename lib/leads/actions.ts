"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Lead, LeadConversation, LeadMessage } from "@/lib/leads/types";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);

/** --------------------
 * small helpers
 * -------------------*/
function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function normEmail(v: any): string {
  return String(v ?? "").trim().toLowerCase();
}

function cleanMessageId(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  // Keep as-is, but ensure it’s wrapped with <>
  if (s.startsWith("<") && s.endsWith(">")) return s;
  if (s.includes("<") && s.includes(">")) {
    const m = s.match(/<[^>]+>/);
    return m ? m[0] : s;
  }
  return `<${s}>`;
}

function parseReferences(refs: any): string[] | null {
  if (refs == null) return null;

  // Could be string, array, or a single "<...> <...>"
  if (Array.isArray(refs)) {
    const out = refs.map(cleanMessageId).filter(Boolean) as string[];
    return out.length ? dedupe(out) : null;
  }

  const s = String(refs).trim();
  if (!s) return null;

  const matches = s.match(/<[^>]+>/g);
  if (matches?.length) return dedupe(matches);

  // fallback split
  const parts = s.split(/\s+/).map(cleanMessageId).filter(Boolean) as string[];
  return parts.length ? dedupe(parts) : null;
}

function dedupe(arr: string[]) {
  return Array.from(new Set(arr));
}

function previewFromText(text: string | null, max = 160) {
  const s = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!s) return null;
  return s.length <= max ? s : s.slice(0, max - 1) + "…";
}

/** --------------------
 * queries / upserts
 * -------------------*/

const LEAD_SELECT = `
  id, email, first_name, last_name, company_name, phone, website,
  status, owner_user_id, notes, last_contacted_at, last_inbound_at,
  created_at, updated_at
`;

const CONVO_SELECT = `
  id, lead_id, status, subject_canonical, last_message_at, last_message_preview,
  created_at, updated_at
`;

const MESSAGE_SELECT = `
  id, conversation_id, lead_id, direction, status,
  from_name, from_email, to_email,
  subject, text_body, html_body, occurred_at,
  message_id, in_reply_to, reference_ids,
  provider, provider_message_id, provider_error,
  created_at, updated_at
`;

/**
 * Create or fetch lead by email (server/RLS client).
 * If you want: set owner_user_id = current user when creating.
 */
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

  // current user to default owner on create
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr) throw new Error(userErr.message);

  // Upsert using the unique index (lower(email)) is tricky via supabase-js,
  // so we do: try select; if none insert.
  const { data: existing } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("email", email)
    .maybeSingle();

  if (existing) return existing as any;

  const payload = {
    email,
    first_name: input.first_name ?? null,
    last_name: input.last_name ?? null,
    company_name: input.company_name ?? null,
    phone: input.phone ?? null,
    website: input.website ?? null,
    owner_user_id: user?.id ?? null,
  };

  const { data, error } = await supabase
    .from("leads")
    .insert(payload)
    .select(LEAD_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/leads");
  return data as any;
}

/** Single-thread: ensure one conversation exists for lead */
export async function getOrCreateLeadConversation(
  leadId: string
): Promise<LeadConversation> {
  const supabase = await supabaseServer();

  const { data: existing } = await supabase
    .from("lead_conversations")
    .select(CONVO_SELECT)
    .eq("lead_id", leadId)
    .maybeSingle();

  if (existing) return existing as any;

  const { data, error } = await supabase
    .from("lead_conversations")
    .insert({
      lead_id: leadId,
      status: "open",
    })
    .select(CONVO_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return data as any;
}

export async function patchLead(
  leadId: string,
  patch: Partial<
    Pick<
      Lead,
      | "first_name"
      | "last_name"
      | "company_name"
      | "phone"
      | "website"
      | "status"
      | "owner_user_id"
      | "notes"
    >
  >
): Promise<Lead> {
  const supabase = await supabaseServer();

  const allowed = [
    "first_name",
    "last_name",
    "company_name",
    "phone",
    "website",
    "status",
    "owner_user_id",
    "notes",
  ] as const;

  const safePatch: Record<string, any> = {};
  for (const k of allowed) {
    if (k in patch) safePatch[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("leads")
    .update(safePatch)
    .eq("id", leadId)
    .select(LEAD_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
  return data as any;
}

/** --------------------
 * SEND (outbound) with threading
 * -------------------*/

export type SendLeadEmailInput = {
  lead_id: string;
  subject: string;
  html?: string | null;
  text?: string | null;

  // optional: if replying to a specific message; otherwise we pick latest in conversation
  reply_to_message_id?: string | null;
};

export async function sendLeadEmail(
  input: SendLeadEmailInput
): Promise<LeadMessage> {
  const supabase = await supabaseServer();

  const leadId = input.lead_id;
  const subject = String(input.subject ?? "").trim();
  if (isBlank(subject)) throw new Error("Subject is required.");

  const html = input.html?.trim() ?? "";
  const text = input.text?.trim() ?? "";
  if (!html && !text) {
    throw new Error("Email must include text or html.");
  }

  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("id", leadId)
    .single();

  if (leadErr) throw new Error(leadErr.message);

  const to = (lead as any).email as string;
  if (isBlank(to)) throw new Error("Lead email missing.");

  const convo = await getOrCreateLeadConversation(leadId);

  // Determine which message we are replying to (for proper threading)
  let replyTo: any = null;

  if (!isBlank(input.reply_to_message_id)) {
    const { data: m } = await supabase
      .from("lead_messages")
      .select(MESSAGE_SELECT)
      .eq("id", String(input.reply_to_message_id))
      .eq("conversation_id", convo.id)
      .maybeSingle();

    replyTo = m ?? null;
  } else {
    const { data: m } = await supabase
      .from("lead_messages")
      .select(MESSAGE_SELECT)
      .eq("conversation_id", convo.id)
      .order("occurred_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    replyTo = m ?? null;
  }

  const inReplyTo = cleanMessageId(replyTo?.message_id ?? null);
  const refChain = dedupe(
    [
      ...(parseReferences(replyTo?.reference_ids ?? null) ?? []),
      ...(replyTo?.message_id ? [cleanMessageId(replyTo.message_id)!] : []),
    ].filter(Boolean) as string[]
  );

  // Your current sending identity (edit these):
  const from = process.env.RESEND_FROM_EMAIL!; // e.g. "Peak Portal <leads@mail.yourdomain.com>"
  const replyToAddress = process.env.RESEND_REPLY_TO_EMAIL ?? null; // e.g. "leads@mail.yourdomain.com"

  // Build headers for threading
  const headers: Record<string, string> = {};
  if (inReplyTo) headers["In-Reply-To"] = inReplyTo;
  if (refChain.length) headers["References"] = refChain.join(" ");

  // Build payload in a TS-proof way (Resend CreateEmailOptions union is brittle in some versions)
  const payload: any = {
    from,
    to,
    subject,
    headers,
  };

  if (replyToAddress && String(replyToAddress).trim()) {
    payload.replyTo = replyToAddress;
  }

  if (html) payload.html = html;
  if (text) payload.text = text;

  const sendRes = await resend.emails.send(payload);

  // Resend returns { id } when accepted
  const provider_message_id =
    (sendRes as any)?.data?.id ?? (sendRes as any)?.id ?? null;
  const provider_error = (sendRes as any)?.error?.message ?? null;

  const occurred_at = new Date().toISOString();
  const preview = previewFromText(text || null);

  // Log outbound message
  const { data: msg, error: insErr } = await supabase
    .from("lead_messages")
    .insert({
      conversation_id: convo.id,
      lead_id: leadId,
      direction: "outbound",
      status: provider_error ? "failed" : "sent",
      from_name: null,
      from_email: String(from),
      to_email: to,
      subject,
      text_body: text || null,
      html_body: html || null,
      occurred_at,
      message_id: null, // usually not available; provider id tracked below
      in_reply_to: inReplyTo,
      reference_ids: refChain.length ? refChain : null,
      provider: "resend",
      provider_message_id,
      provider_error,
    })
    .select(MESSAGE_SELECT)
    .single();

  if (insErr) throw new Error(insErr.message);

  // Update lead + conversation summary
  await supabase
    .from("leads")
    .update({
      status: "contacted",
      last_contacted_at: occurred_at,
    })
    .eq("id", leadId);

  await supabase
    .from("lead_conversations")
    .update({
      subject_canonical: convo.subject_canonical ?? subject,
      last_message_at: occurred_at,
      last_message_preview: preview,
    })
    .eq("id", convo.id);

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);

  return msg as any;
}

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
      `
      id,
      lead_id,
      direction,
      subject,
      text_body,
      from_email,
      to_email,
      occurred_at
    `
    )
    .eq("lead_id", input.lead_id)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Array<{
    id: string;
    lead_id: string;
    direction: string | null;
    subject: string | null;
    text_body: string | null;
    from_email: string | null;
    to_email: string | null;
    occurred_at: string | null;
  }>;

  return rows.map((m) => ({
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

/** --------------------
 * ADMIN helper used by inbound webhook
 * -------------------*/
export async function adminUpsertInboundForLead(params: {
  from_email: string;
  from_name?: string | null;
  to_email?: string | null;
  subject?: string | null;
  text?: string | null;
  html?: string | null;
  occurred_at?: string | null;

  message_id?: string | null;
  in_reply_to?: string | null;
  reference_ids?: string[] | null;

  provider_message_id?: string | null;
}): Promise<void> {
  const admin = supabaseAdmin();

  const email = normEmail(params.from_email);
  if (isBlank(email)) throw new Error("Inbound missing from_email.");

  // 1) lead: select or insert
  const { data: existingLead } = await admin
    .from("leads")
    .select("id,email,status")
    .eq("email", email)
    .maybeSingle();

  let leadId = (existingLead as any)?.id ?? null;

  if (!leadId) {
    const { data: newLead, error: leadErr } = await admin
      .from("leads")
      .insert({
        email,
        first_name: null,
        last_name: null,
        company_name: null,
        phone: null,
        website: null,
        status: "new",
      })
      .select("id")
      .single();

    if (leadErr) throw new Error(leadErr.message);
    leadId = (newLead as any).id;
  }

  // 2) conversation: one per lead
  const { data: convoExisting } = await admin
    .from("lead_conversations")
    .select("id")
    .eq("lead_id", leadId)
    .maybeSingle();

  let convoId = (convoExisting as any)?.id ?? null;

  if (!convoId) {
    const { data: convo, error: convoErr } = await admin
      .from("lead_conversations")
      .insert({ lead_id: leadId, status: "open" })
      .select("id")
      .single();

    if (convoErr) throw new Error(convoErr.message);
    convoId = (convo as any).id;
  }

  // 3) message insert (dedupe by message_id if present)
  const message_id = cleanMessageId(params.message_id ?? null);
  const in_reply_to = cleanMessageId(params.in_reply_to ?? null);
  const reference_ids = params.reference_ids?.length
    ? dedupe(params.reference_ids)
    : null;

  if (message_id) {
    const { data: dup } = await admin
      .from("lead_messages")
      .select("id")
      .eq("message_id", message_id)
      .maybeSingle();

    if ((dup as any)?.id) {
      // already recorded
      return;
    }
  }

  const occurred_at = params.occurred_at ?? new Date().toISOString();
  const preview = previewFromText(params.text ?? null);

  const { data: inserted, error: msgErr } = await admin
    .from("lead_messages")
    .insert({
      conversation_id: convoId,
      lead_id: leadId,
      direction: "inbound",
      status: "received",
      from_name: params.from_name ?? null,
      from_email: email,
      to_email: params.to_email ?? null,
      subject: params.subject ?? null,
      text_body: params.text ?? null,
      html_body: params.html ?? null,
      occurred_at,
      message_id,
      in_reply_to,
      reference_ids,
      provider: "resend",
      provider_message_id: params.provider_message_id ?? null,
      provider_error: null,
    })
    .select("id")
    .single();

  if (msgErr) throw new Error(msgErr.message);

  // 4) Fetch email body from Resend if missing and we have provider id
  if (
    inserted?.id &&
    params.provider_message_id &&
    !params.text &&
    !params.html
  ) {
    try {

const res = await (resend as any).emails.receiving.get(params.provider_message_id);

// Resend returns received email content here:
const text_body =
  (res as any)?.data?.text ??
  (res as any)?.data?.plain_text ??
  (res as any)?.data?.plainText ??
  null;

const html_body =
  (res as any)?.data?.html ??
  (res as any)?.data?.html_body ??
  (res as any)?.data?.htmlBody ??
  null;


      if (text_body || html_body) {
        await admin
          .from("lead_messages")
          .update({ text_body, html_body })
          .eq("id", inserted.id);
      }
    } catch (err: any) {
      await admin
        .from("lead_messages")
        .update({
          provider_error: err?.message ?? "Failed to fetch email body",
        })
        .eq("id", inserted.id);
    }
  }

  // 5) update lead & conversation summary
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
      subject_canonical: params.subject ?? null,
      last_message_at: occurred_at,
      last_message_preview: preview,
    })
    .eq("id", convoId);

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
}
