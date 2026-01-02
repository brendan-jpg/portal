// lib/contacts/messages/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);

/* ======================
   helpers
====================== */

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function previewFromText(text: string | null, max = 160) {
  const s = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!s) return null;
  return s.length <= max ? s : s.slice(0, max - 1) + "…";
}

function dedupe(arr: string[]) {
  return Array.from(new Set(arr));
}

function cleanMessageId(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (s.startsWith("<") && s.endsWith(">")) return s;
  const m = s.match(/<[^>]+>/);
  return m ? m[0] : `<${s}>`;
}

/* ======================
   selects
====================== */

const CONVO_SELECT = `
  id, entity_type, entity_id, status, subject_canonical,
  last_message_at, last_message_preview,
  created_at, updated_at
`;

const MESSAGE_SELECT = `
  id, conversation_id, entity_id, direction, status,
  from_name, from_email, to_email,
  cc_email, bcc_email,
  subject, text_body, html_body, occurred_at,
  message_id, in_reply_to, reference_ids,
  provider, provider_message_id, provider_error,
  created_at, updated_at
`;

/* ======================
   conversation
====================== */

export type ContactConversation = {
  id: string;
  entity_type: string;
  entity_id: string;
  status: string;
  subject_canonical: string | null;
  last_message_at: string | null;
  last_message_preview: string | null;
  created_at: string;
  updated_at: string;
};

export async function getOrCreateContactConversation(
  contactId: string
): Promise<ContactConversation> {
  const supabase = await supabaseServer();

  const cid = String(contactId ?? "").trim();
  if (isBlank(cid)) throw new Error("Missing contactId");

  const { data: existing, error: exErr } = await supabase
    .from("conversations")
    .select(CONVO_SELECT)
    .eq("entity_type", "contact")
    .eq("entity_id", cid)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (existing) return existing as ContactConversation;

  // IMPORTANT: this must only insert entity_type/entity_id/status (new system)
  // If your DB still has legacy NOT NULL lead_id, remove it or make it nullable.
  const { data, error } = await supabase
    .from("conversations")
    .insert({ entity_type: "contact", entity_id: cid, status: "open" })
    .select(CONVO_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return data as ContactConversation;
}

/* ======================
   message list (UI)
====================== */

export type ContactMessageRow = {
  id: string;
  contact_id: string;
  direction: "inbound" | "outbound" | string;
  subject: string | null;
  preview: string | null;
  from_email: string | null;
  to_email: string | null;
  occurred_at: string | null;
};

export async function getContactMessages(input: {
  contact_id: string;
  limit?: number;
}): Promise<ContactMessageRow[]> {
  const supabase = await supabaseServer();
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);

  const contactId = String(input.contact_id ?? "").trim();
  if (isBlank(contactId)) throw new Error("Missing contact_id");

  const convo = await getOrCreateContactConversation(contactId);

  const { data, error } = await supabase
    .from("messages")
    .select(`id, direction, subject, text_body, from_email, to_email, occurred_at`)
    .eq("conversation_id", convo.id)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data ?? []).map((m: any) => ({
    id: m.id,
    contact_id: contactId,
    direction: m.direction ?? "inbound",
    subject: m.subject ?? null,
    preview: previewFromText(m.text_body ?? null),
    from_email: m.from_email ?? null,
    to_email: m.to_email ?? null,
    occurred_at: m.occurred_at ?? null,
  }));
}

/* ======================
   outbound email
====================== */

export type SendContactEmailInput = {
  contact_id: string;
  subject: string;
  text: string;
  html?: string | null;
  reply_to_message_id?: string | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  entity_id: string;
  direction: "inbound" | "outbound" | string;
  status: string;
  from_name: string | null;
  from_email: string | null;
  to_email: string | null;
  subject: string | null;
  text_body: string | null;
  html_body: string | null;
  occurred_at: string;
  message_id: string | null;
  in_reply_to: string | null;
  reference_ids: string[] | null;
  provider: string;
  provider_message_id: string | null;
  provider_error: string | null;
  created_at: string;
  updated_at: string;
};

export async function sendContactEmail(input: SendContactEmailInput): Promise<Message> {
  const supabase = await supabaseServer();

  const contactId = String(input.contact_id ?? "").trim();
  const subject = String(input.subject ?? "").trim();
  const text = String(input.text ?? "").trim();

  if (isBlank(contactId)) throw new Error("Missing contact_id");
  if (isBlank(subject)) throw new Error("Subject is required.");
  if (isBlank(text)) throw new Error("Message is required.");

  // 1) contact
  const { data: contact, error: cErr } = await supabase
    .from("contacts")
    .select("id,email")
    .eq("id", contactId)
    .maybeSingle();

  if (cErr) throw new Error(cErr.message);
  if (!contact) throw new Error("Contact not found.");
  if (isBlank((contact as any).email)) throw new Error("Contact has no email.");

  const toEmail = String((contact as any).email).trim();

  // 2) convo
  const convo = await getOrCreateContactConversation(contactId);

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

    const mid = cleanMessageId((replyMsg as any)?.message_id ?? null);
    if (mid) {
      in_reply_to = mid;
      const base = ((replyMsg as any)?.reference_ids ?? []).filter(Boolean);
      reference_ids = dedupe([...base, mid]);
    }
  }

  // 4) send via Resend
  const fromAddress = process.env.RESEND_FROM_ADDRESS!;
  if (isBlank(fromAddress)) throw new Error("Missing RESEND_FROM_ADDRESS env");

  const { data: resendData, error: resendErr } = await resend.emails.send({
    from: fromAddress,
    to: toEmail,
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

  const provider_message_id = (resendData as any)?.id ?? null;
  const occurred_at = new Date().toISOString();

  // 5) insert message (entity_id = contactId, convo_id = convo.id)
  const { data: msg, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: convo.id,
      entity_id: contactId,
      direction: "outbound",
      status: "sent",
      from_email: fromAddress,
      to_email: toEmail,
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

  // 6) update conversation rollup
  await supabase
    .from("conversations")
    .update({
      last_message_at: occurred_at,
      last_message_preview: previewFromText(text),
      subject_canonical: (msg as any)?.subject ?? convo.subject_canonical,
    })
    .eq("id", convo.id);

  revalidatePath("/contacts");
  revalidatePath(`/contacts/${contactId}`);

  return msg as Message;
}
