"use server";

import { createClient } from "@supabase/supabase-js";

type DownloadResult = {
  signed_url: string | null;
  created_at: string | null;
  filename: string | null;
};

function mustEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

// Server-side Supabase client (no session persistence)
const supabase = createClient(
  mustEnv("NEXT_PUBLIC_SUPABASE_URL"),
  mustEnv("SUPABASE_SERVICE_ROLE_KEY"), // or whatever your new secret key env is
  { auth: { persistSession: false } }
);

export async function getLatestDealFileDownload(
  dealId: string,
  kind: string = "proposal_signed"
): Promise<DownloadResult> {
  // 1) Get latest file row for this deal + kind
  const { data, error } = await supabase
    .from("company_files")
    .select("bucket, path, created_at, filename")
    .eq("deal_id", dealId)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data?.bucket || !data?.path) {
    return { signed_url: null, created_at: null, filename: null };
  }

  // 2) Create signed URL to the storage object
  const { data: signed, error: signErr } = await supabase.storage
    .from(data.bucket)
    .createSignedUrl(data.path, 60 * 10); // 10 minutes

  if (signErr) throw new Error(signErr.message);

  return {
    signed_url: signed?.signedUrl ?? null,
    created_at: data.created_at ?? null,
    filename: data.filename ?? null,
  };
}
