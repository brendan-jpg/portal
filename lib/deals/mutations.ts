import { supabaseServer } from "@/lib/supabase/server";
import type { DealStage } from "./stages";

export async function moveDealStage(dealId: string, stage: DealStage) {
  const supabase = await supabaseServer();

  const { error } = await supabase
    .from("deals")
    .update({ stage })
    .eq("id", dealId);

  if (error) throw new Error(error.message);
}

export async function createDeal(input: { name: string; value?: number | null; stage?: DealStage }) {
  const supabase = await supabaseServer();

  const payload = {
    name: input.name,
    value: input.value ?? null,
    stage: input.stage ?? ("discovery" as DealStage),
  };

  const { error } = await supabase.from("deals").insert(payload);

  if (error) throw new Error(error.message);
}
