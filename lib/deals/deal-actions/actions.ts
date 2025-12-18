"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { DealAction, CreateDealActionInput } from "./types";
import { revalidatePath } from "next/cache";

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

export async function createDealAction(input: CreateDealActionInput): Promise<DealAction> {
  const supabase = await supabaseServer();

  const payload = {
    deal_id: input.deal_id,
    action: input.action ?? null,
    notes: input.notes ?? null,
    action_date: input.action_date ?? null,
    status: input.status ?? false,
  };

  const { data, error } = await supabase
    .from("deal_actions")
    .insert(payload)
    .select(ACTION_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/deals");
  return data as DealAction;
}

export async function patchDealAction(actionId: string, patch: Partial<DealAction>): Promise<DealAction> {
  const supabase = await supabaseServer();

  const allowed: (keyof DealAction)[] = ["action", "notes", "action_date", "status"];

  const safePatch: Partial<DealAction> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("deal_actions")
    .update(safePatch)
    .eq("id", actionId)
    .select(ACTION_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/deals");
  return data as DealAction;
}

export async function toggleDealAction(actionId: string, status: boolean): Promise<DealAction> {
  return patchDealAction(actionId, { status });
}
