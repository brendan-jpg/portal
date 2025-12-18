"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { DealStage } from "@/lib/deals/stages";
import type { CreateDealInput, Deal } from "@/lib/deals/types";
import { revalidatePath } from "next/cache";

const DEAL_SELECT = `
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
`;

export async function createDeal(input: CreateDealInput): Promise<Deal> {
  const supabase = await supabaseServer();

  const payload = {
    company_name: input.company_name,
    stage: (input.stage ?? "discovery") as DealStage,

    service_category_id: input.service_category_id ?? null,
    budget: input.budget ?? null,

    first_name: input.first_name ?? null,
    last_name: input.last_name ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    website: input.website ?? null,
  };

  const { data, error } = await supabase
    .from("deals")
    .insert(payload)
    .select(DEAL_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/deals");
  return data as Deal;
}

export async function moveDealStage(dealId: string, stage: DealStage) {
  const supabase = await supabaseServer();

  const { error } = await supabase.from("deals").update({ stage }).eq("id", dealId);
  if (error) throw new Error(error.message);

  revalidatePath("/deals");
}

export async function patchDeal(dealId: string, patch: Partial<Deal>) {
  const supabase = await supabaseServer();

  // Whitelist allowed patch keys
  const allowed: (keyof Deal)[] = [
    "company_name",
    "service_category_id",
    "budget",
    "stage",
    "first_name",
    "last_name",
    "email",
    "phone",
    "website",
  ];

  const safePatch: Partial<Deal> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("deals")
    .update(safePatch)
    .eq("id", dealId)
    .select(DEAL_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/deals");
  return data as Deal;
}
