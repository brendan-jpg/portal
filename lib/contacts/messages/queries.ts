// lib/contacts/messages/queries.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

/* ======================
   types
====================== */

export type ContactConversationRow = {
  id: string;
  entity_type: "contact" | string;
  entity_id: string;
  status: "open" | "closed" | string;
  subject_canonical: string | null;
  last_message_at: string | null;
  last_message_preview: string | null;
  created_at: string;
  updated_at: string;
};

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

/* ======================
   selects
====================== */

const CONVO_SELECT = `
  id,
  entity_type,
  entity_id,
  status,
  subject_canonical,
  last_message_at,
  last_message_preview,
  created_at,
  updated_at
`;

const MESSAGE_SELECT = `
  id,
  conversation_id,
  direction,
  subject,
  text_body,
  from_email,
  to_email,
  occurred_at
`;

/* ======================
   conversation
====================== */

export async function getContactConversation(
  contactId: string
): Promise<ContactConversationRow | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("conversations")
    .select(CONVO_SELECT)
    .eq("entity_type", "contact")
    .eq("entity_id", contactId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as ContactConversationRow) ?? null;
}

export async function getOrCreateContactConversation(
  contactId: string
): Promise<ContactConversationRow> {
  const supabase = await supabaseServer();

  const existing = await getContactConversation(contactId);
  if (existing) return existing;

  const { data, error } = await supabase
    .from("conversations")
    .insert({
      entity_type: "contact",
      entity_id: contactId,
      status: "open",
    })
    .select(CONVO_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return data as ContactConversationRow;
}

/* ======================
   messages (UI)
====================== */

// ✅ matches your UI + avoids the “entity_id/contact_id” confusion
export async function getContactMessages(args: {
  contact_id: string;
  limit?: number;
}): Promise<ContactMessageRow[]> {
  const supabase = await supabaseServer();
  const limit = Math.min(Math.max(args.limit ?? 50, 1), 200);

  const contactId = String(args.contact_id ?? "").trim();
  if (isBlank(contactId)) throw new Error("Missing contact_id");

  const convo = await getOrCreateContactConversation(contactId);

  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_SELECT)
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
  })) as ContactMessageRow[];
}
