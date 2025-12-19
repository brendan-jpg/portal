import { supabaseServer } from "@/lib/supabase/server";
import type { DealAction } from "./types";

const ACTION_SELECT = `
  id,
  deal_id,
  action,
  notes,
  action_date,
  status,
  created_at,
  updated_at
`;

export async function getDealActionsByDealId(dealId: string): Promise<DealAction[]> {
  const supabase = await supabaseServer();

  if (!dealId || dealId === "undefined") return [];

  const { data, error } = await supabase
    .from("deal_actions")
    .select(ACTION_SELECT)
    .eq("deal_id", dealId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as DealAction[];
}

export async function getDealActionsByDealIds(
  dealIds: string[]
): Promise<Record<string, DealAction[]>> {
  const supabase = await supabaseServer();

  const ids = (dealIds ?? []).filter(Boolean);
  if (!ids.length) return {};

  const { data, error } = await supabase
    .from("deal_actions")
    .select(ACTION_SELECT)
    .in("deal_id", ids)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as DealAction[];

  const grouped: Record<string, DealAction[]> = {};
  for (const row of rows) {
    (grouped[row.deal_id] ??= []).push(row);
  }

  // Optional: ensure keys exist for every deal
  for (const id of ids) grouped[id] ??= [];

  return grouped;
}
