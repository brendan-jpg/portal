"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import type { DealProposal, DealProposalFile } from "./types";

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

export async function getLatestProposalByDealId(
  dealId: string
): Promise<DealProposal | null> {
  const supabase = await supabaseServer();

  if (!dealId || dealId === "undefined") return null;

  const { data, error } = await supabase
    .from("deal_proposals")
    .select(PROPOSAL_SELECT)
    .eq("deal_id", dealId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as DealProposal) ?? null;
}

export async function getProposalFiles(
  proposalId: string
): Promise<DealProposalFile[]> {
  const supabase = await supabaseServer();

  if (!proposalId || proposalId === "undefined") return [];

  const { data, error } = await supabase
    .from("deal_proposal_files")
    .select(`id, proposal_id, kind, storage_path, created_at`)
    .eq("proposal_id", proposalId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DealProposalFile[];
}

export async function getDraftPdfPathByProposalId(proposalId: string): Promise<string | null> {
  const admin = supabaseAdmin();

  const { data, error } = await admin
    .from("deal_proposal_files")
    .select("storage_path")
    .eq("proposal_id", proposalId)
    .eq("kind", "draft_pdf")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data?.storage_path ?? null;
}
