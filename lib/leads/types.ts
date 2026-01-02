// lib/leads/types.ts

/* ======================
   LEADS
====================== */

export type LeadStatus =
  | "new"
  | "outbound"
  | "inbound"
  | "converted"
  | "lost";

export type Lead = {
  id: string;
  email: string;

  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  website: string | null;

  status: LeadStatus;
  owner_user_id: string | null;
  notes: string | null;

  last_contacted_at: string | null; // outbound timestamp
  last_inbound_at: string | null;

  created_at: string;
  // updated_at intentionally omitted
};

/* ======================
   CONVERSATIONS
====================== */

export type ConversationStatus = "open" | "closed";

/**
 * Conversations are polymorphic.
 * entity_type + entity_id uniquely identify the owner
 * (lead, contact, etc.)
 */
export type Conversation = {
  id: string;

  entity_type: "lead" | "contact";
  entity_id: string;

  status: ConversationStatus;

  subject_canonical: string | null;
  last_message_at: string | null;
  last_message_preview: string | null;

  created_at: string;
  updated_at: string;
};

/* ======================
   MESSAGES
====================== */

export type MessageDirection = "inbound" | "outbound";

export type MessageStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "failed"
  | "received";

/**
 * Messages are polymorphic and always belong to a conversation.
 * entity_type + entity_id mirror the parent conversation
 * for fast filtering and safety.
 */
export type Message = {
  id: string;

  conversation_id: string;

  entity_type: "lead" | "contact";
  entity_id: string;

  direction: MessageDirection;
  status: MessageStatus;

  from_name: string | null;
  from_email: string | null;
  to_email: string | null;
  cc_email?: string | null;
  bcc_email?: string | null;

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
