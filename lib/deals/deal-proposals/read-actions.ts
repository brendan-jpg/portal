"use server";
import "server-only";

import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getLatestSignedProposalDownload(dealId: string): Promise<{
  storage_path: string | null;
  signed_url: string | null;
  created_at: string | null;
}> {
  const supabase = await supabaseServer();

  // latest SIGNED proposal for this deal
  const { data: proposal, error: propErr } = await supabase
    .from("deal_proposals")
    .select("id, signed_at")
    .eq("deal_id", dealId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (propErr) throw new Error(propErr.message);
  if (!proposal?.id) {
    return { storage_path: null, signed_url: null, created_at: null };
  }

  // latest signed pdf file row for that proposal
  const { data: fileRow, error: fileErr } = await supabase
    .from("deal_proposal_files")
    .select("storage_path, created_at")
    .eq("proposal_id", proposal.id)
    .eq("kind", "signed_pdf")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fileErr) throw new Error(fileErr.message);

  const storage_path = fileRow?.storage_path ?? null;
  if (!storage_path) {
    return { storage_path: null, signed_url: null, created_at: fileRow?.created_at ?? null };
  }

const admin = supabaseAdmin();

const { data: signed, error: urlErr } = await admin.storage
  .from("proposal-pdfs")
  .createSignedUrl(storage_path, 60 * 10);

  if (urlErr) throw new Error(urlErr.message);

  return {
    storage_path,
    signed_url: signed?.signedUrl ?? null,
    created_at: fileRow?.created_at ?? null,
  };
}
