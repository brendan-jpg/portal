export type DealProposalStatus = "draft" | "sent" | "signed" | "void";

export type DealProposal = {
  id: string;
  deal_id: string;

  version: number;
  status: DealProposalStatus;

  editor_json: any;

  prospect_name?: string | null;
  prospect_email?: string | null;

  internal_name?: string | null;
  internal_email?: string | null;

  submitted_at?: string | null;
  signed_at?: string | null;

  created_at?: string;
  updated_at?: string;
};

export type DealProposalFile = {
  id: string;
  proposal_id: string;
  kind: "draft_pdf" | "signed_pdf";
  storage_path: string;
  created_at?: string;
};

export type DealProposalLink = {
  id: string;
  proposal_id: string;
  purpose: "review_sign";
  token_hash: string;
  expires_at: string;
  revoked_at?: string | null;
  created_at?: string;
};

export type DealProposalSignature = {
  id: string;
  proposal_id: string;
  role: "internal" | "prospect";
  name: string;
  email?: string | null;
  signed_at: string;

  signature_path?: string | null;

  ip?: string | null;
  user_agent?: string | null;

  created_at?: string;
};
