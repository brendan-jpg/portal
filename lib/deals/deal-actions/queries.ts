import { supabaseServer } from "@/lib/supabase/server";
import type { DealAction } from "./types";

export async function getDealActionsByDealId(dealId: string): Promise<DealAction[]> {
  const supabase = await supabaseServer();

  if (!dealId || dealId === "undefined") return [];

  const { data, error } = await supabase
    .from("deal_actions")
    .select(`
      id,
      deal_id,
      action,
      notes,
      action_date,
      status,
      created_at,
      updated_at
    `)
    .eq("deal_id", dealId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as DealAction[];
}
