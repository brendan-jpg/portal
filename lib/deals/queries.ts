import { supabaseServer } from "@/lib/supabase/server";
import type { DealRow } from "./types";

export async function getDeals() {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("deals")
    .select("id, name, stage, value, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  // assume DB stage values are valid keys
  return (data ?? []) as DealRow[];
}
