import { supabaseServer } from "@/lib/supabase/server";
import type { Deal } from "./types";

export async function getDeals(): Promise<Deal[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("deals")
    .select(`
      id,
      company_name,
      stage,
      budget,
      service_category_id,
      first_name,
      last_name,
      email,
      phone,
      website
    `)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []) as Deal[];
}
