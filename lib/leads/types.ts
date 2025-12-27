export type LeadStatus =
  | "new"
  | "outbound"
  | "inbound"
  | "converted"
  | "lost";

export type ConversationStatus = "open" | "closed";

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

  last_contacted_at: string | null; // renamed to last_outbound_at in DB
  last_inbound_at: string | null;

  created_at: string;
  // ✅ updated_at removed
};

export type LeadConversation = {
  id: string;
  lead_id: string;
  status: ConversationStatus;

  subject_canonical: string | null;
  last_message_at: string | null;
  last_message_preview: string | null;

  created_at: string;
  updated_at: string;
};

export type LeadMessageDirection = "inbound" | "outbound";
export type LeadMessageStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "failed"
  | "received";

export type LeadMessage = {
  id: string;

  conversation_id: string;
  lead_id: string;

  direction: LeadMessageDirection;
  status: LeadMessageStatus;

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
