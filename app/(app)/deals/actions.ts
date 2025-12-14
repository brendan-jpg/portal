"use server";

import { revalidatePath } from "next/cache";
import type { DealStage } from "@/lib/deals/stages";
import { createDeal, moveDealStage } from "@/lib/deals/mutations";

export async function actionMoveDealStage(formData: FormData) {
  const dealId = String(formData.get("dealId") || "");
  const stage = String(formData.get("stage") || "") as DealStage;

  if (!dealId) throw new Error("Missing dealId");
  if (!stage) throw new Error("Missing stage");

  await moveDealStage(dealId, stage);

  revalidatePath("/deals");
}

export async function actionCreateDeal(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const valueRaw = String(formData.get("value") || "").trim();

  if (!name) throw new Error("Deal name is required");

  const value = valueRaw ? Number(valueRaw) : null;
  if (valueRaw && Number.isNaN(value)) throw new Error("Value must be a number");

  await createDeal({ name, value });

  revalidatePath("/deals");
}
