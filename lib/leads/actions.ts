// lib/leads/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Lead, LeadConversation, LeadMessage } from "@/lib/leads/types";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY || "");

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

/**
 * 🔥 CRITICAL
 * Resend inbound bodies are NOT guaranteed to exist immediately.
 * We MUST retry until html/text appears.
 */
async function fetchInboundBody(emailId: string): Promise<{ html: string | null; text: string | null }> {
  if (isBlank(process.env.RESEND_API_KEY)) {
    throw new Error("Missing RESEND_API_KEY");
  }

  const delays = [0, 500, 1500, 3000, 6000, 10000];

  let lastKeys: string[] | null = null;

  for (const delay of delays) {
    if (delay) await new Promise((r) => setTimeout(r, delay));

    const { data, error } = await resend.emails.receiving.get(emailId);

    if (error) {
      throw new Error(error.message);
    }

    lastKeys = data ? Object.keys(data) : null;

    // Helpful local debugging (won't break prod)
    console.log("[RESEND RECEIVING CHECK]", {
      emailId,
      delay,
      hasHtml: !!data?.html,
      hasText: !!data?.text,
      keys: lastKeys,
    });

    if (data?.html || data?.text) {
      return {
        html: data.html ?? null,
        text: data.text ?? null,
      };
    }
  }

  throw new Error(
    `Inbound email body not available after retries (emailId=${emailId}, keys=${lastKeys?.join(",") ?? "none"})`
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

  const { data: existing, error: selErr } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("email", email)
    .maybeSingle();

  if (selErr) throw new Error(selErr.message);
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

export async function getOrCreateLeadConversation(leadId: string): Promise<LeadConversation> {
  const supabase = await supabaseServer();

  const { data: existing, error: selErr } = await supabase
    .from("lead_conversations")
    .select(CONVO_SELECT)
    .eq("lead_id", leadId)
    .maybeSingle();

  if (selErr) throw new Error(selErr.message);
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
   outbound email
====================== */

export type SendLeadEmailInput = {
  lead_id: string;
  subject: string;
  text?: string | null;
  html?: string | null;
};

export async function sendLeadEmail(input: SendLeadEmailInput): Promise<LeadMessage> {
  if (isBlank(process.env.RESEND_API_KEY)) throw new Error("Missing RESEND_API_KEY");
  if (isBlank(process.env.RESEND_FROM_EMAIL)) throw new Error("Missing RESEND_FROM_EMAIL");
  if (isBlank(input.subject)) throw new Error("Subject is required.");
  if (isBlank(input.text) && isBlank(input.html)) throw new Error("Email must include text or html.");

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

  // Avoid CreateEmailOptions TS union headaches by casting
  const emailPayload = {
    from: process.env.RESEND_FROM_EMAIL!,
    to: (lead as any).email,
    subject: input.subject,
    ...(input.text ? { text: input.text } : {}),
    ...(input.html ? { html: input.html } : {}),
  } as any;

  const res = await resend.emails.send(emailPayload as any);

  const occurred_at = new Date().toISOString();

  const { data: msg, error } = await supabase
    .from("lead_messages")
    .insert({
      conversation_id: convo.id,
      lead_id: (lead as any).id,
      direction: "outbound",
      status: "sent",
      from_email: process.env.RESEND_FROM_EMAIL!,
      to_email: (lead as any).email,
      subject: input.subject,
      text_body: input.text ?? null,
      html_body: input.html ?? null,
      occurred_at,
      provider: "resend",
      provider_message_id: (res as any)?.data?.id ?? (res as any)?.id ?? null,
      provider_error: (res as any)?.error?.message ?? null,
    })
    .select(MESSAGE_SELECT)
    .single();

  if (error) throw new Error(error.message);

  await supabase
    .from("lead_conversations")
    .update({
      last_message_at: occurred_at,
      last_message_preview: previewFromText(input.text ?? null),
    })
    .eq("id", convo.id);

  revalidatePath("/leads");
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

export async function getLeadMessages(input: { lead_id: string; limit?: number }): Promise<LeadMessageRow[]> {
  const supabase = await supabaseServer();
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);

  const { data, error } = await supabase
    .from("lead_messages")
    .select("id, lead_id, direction, subject, text_body, from_email, to_email, occurred_at")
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
  text?: string | null;
  html?: string | null;
  occurred_at?: string | null;

  // 🔥 REQUIRED: Resend "email_id" for receiving.get(...)
  provider_message_id: string;
}): Promise<void> {
  if (isBlank(process.env.RESEND_API_KEY)) throw new Error("Missing RESEND_API_KEY");

  const admin = supabaseAdmin();

  const fromEmailNorm = normEmail(params.from_email);
  if (isBlank(fromEmailNorm)) throw new Error("Inbound missing from_email");
  if (isBlank(params.provider_message_id)) throw new Error("Inbound missing provider_message_id (email_id)");

  // 1) lead
  const { data: leadRow, error: leadSelErr } = await admin
    .from("leads")
    .select("id")
    .eq("email", fromEmailNorm)
    .maybeSingle();

  if (leadSelErr) throw new Error(leadSelErr.message);

  let leadId = (leadRow as any)?.id ?? null;

  if (!leadId) {
    const { data: newLead, error: leadInsErr } = await admin
      .from("leads")
      .insert({ email: fromEmailNorm, status: "new" })
      .select("id")
      .single();

    if (leadInsErr) throw new Error(leadInsErr.message);
    leadId = (newLead as any).id;
  }

  // 2) conversation (1 per lead)
  const { data: convoRow, error: convoSelErr } = await admin
    .from("lead_conversations")
    .select("id")
    .eq("lead_id", leadId)
    .maybeSingle();

  if (convoSelErr) throw new Error(convoSelErr.message);

  let convoId = (convoRow as any)?.id ?? null;

  if (!convoId) {
    const { data: newConvo, error: convoInsErr } = await admin
      .from("lead_conversations")
      .insert({ lead_id: leadId, status: "open" })
      .select("id")
      .single();

    if (convoInsErr) throw new Error(convoInsErr.message);
    convoId = (newConvo as any).id;
  }

  const occurred_at = params.occurred_at ?? new Date().toISOString();

  // 3) dedupe by provider_message_id (Resend email_id is unique per received email)
  const { data: existingMsg, error: msgSelErr } = await admin
    .from("lead_messages")
    .select("id, text_body, html_body")
    .eq("provider", "resend")
    .eq("provider_message_id", params.provider_message_id)
    .maybeSingle();

  if (msgSelErr) throw new Error(msgSelErr.message);

  let messageId = (existingMsg as any)?.id ?? null;

  if (!messageId) {
    const { data: inserted, error: insertErr } = await admin
      .from("lead_messages")
      .insert({
        conversation_id: convoId,
        lead_id: leadId,
        direction: "inbound",
        status: "received",
        from_name: params.from_name ?? null,
        from_email: fromEmailNorm,
        to_email: params.to_email ?? null,
        subject: params.subject ?? null,
        text_body: params.text ?? null, // if webhook ever includes it
        html_body: params.html ?? null,
        occurred_at,
        provider: "resend",
        provider_message_id: params.provider_message_id,
        provider_error: null,
      })
      .select("id")
      .single();

    if (insertErr) throw new Error(insertErr.message);
    messageId = (inserted as any).id;
  }

  // 4) ALWAYS fetch body if missing (this is the whole point)
  const alreadyHasBody = !!(existingMsg as any)?.text_body || !!(existingMsg as any)?.html_body;
  const webhookHasBody = !!params.text || !!params.html;

  if (!alreadyHasBody && !webhookHasBody) {
    try {
      const body = await fetchInboundBody(params.provider_message_id);

      await admin
        .from("lead_messages")
        .update({
          text_body: body.text,
          html_body: body.html,
          provider_error: null,
        })
        .eq("id", messageId);

      await admin
        .from("lead_conversations")
        .update({
          last_message_at: occurred_at,
          last_message_preview: previewFromText(body.text),
        })
        .eq("id", convoId);
    } catch (err: any) {
      await admin
        .from("lead_messages")
        .update({
          provider_error: err?.message ?? "Failed to fetch inbound body",
        })
        .eq("id", messageId);

      // still update convo metadata so UI shows the inbound happened
      await admin
        .from("lead_conversations")
        .update({
          last_message_at: occurred_at,
          last_message_preview: previewFromText(params.subject ?? "Inbound email"),
        })
        .eq("id", convoId);
    }
  } else {
    // If we already had body (or webhook provided it), ensure convo is updated
    const preview = previewFromText(params.text ?? (existingMsg as any)?.text_body ?? null) ?? previewFromText(params.subject ?? null);

    await admin
      .from("lead_conversations")
      .update({
        last_message_at: occurred_at,
        last_message_preview: preview,
      })
      .eq("id", convoId);
  }

  revalidatePath("/leads");
}
