"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getSignedProposalPdfUrl(storagePath: string): Promise<string> {
  const admin = supabaseAdmin();

  const { data, error } = await admin.storage
    .from("proposal-pdfs")
    .createSignedUrl(storagePath, 60 * 10); // 10 minutes

  if (error) throw new Error(error.message);
  if (!data?.signedUrl) throw new Error("Failed to create signed URL.");

  return data.signedUrl;
}
