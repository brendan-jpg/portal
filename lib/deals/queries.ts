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
      website,
      display_name,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as Deal[];
}


export async function getDealServiceOptions(): Promise<
  { id: string; label: string }[]
> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("service_categories")
    .select("id, name, slug")
    .neq("slug", "paid-media") // ✅ hide parent category from deal selects
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((s: any) => ({ id: s.id, label: s.name }));
}


export async function getDealById(dealId: string): Promise<Deal | null> {
  const supabase = await supabaseServer();

  if (!dealId || dealId === "undefined") return null;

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
      website,
      display_name,
      created_at,
      updated_at
    `)
    .eq("id", dealId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Deal) ?? null;
}
