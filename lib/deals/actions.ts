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
  updated_at,

  source_entity_id,
  is_locked,
  locked_at,
  locked_reason,
  converted_project_id,
  converted_at,
  signed_proposal_path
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

    // ✅ lead linkage (for conversion)
    source_entity_id: input.source_entity_id ?? null,
  };

  const { data, error } = await supabase
    .from("deals")
    .insert(payload)
    .select(DEAL_SELECT)
    .single();

  if (error) throw new Error(error.message);

  // ✅ If this deal was created from a lead, mark that lead converted
  if (input.source_entity_id) {
    const { error: leadErr } = await supabase
      .from("leads")
      .update({
        status: "converted",
        converted_at: new Date().toISOString(),
        converted_deal_id: data.id,
      })
      .eq("id", input.source_entity_id);

    if (leadErr) throw new Error(leadErr.message);

    revalidatePath("/leads");
  }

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

    // keep these patchable if you want, otherwise remove:
    "signed_proposal_path",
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
