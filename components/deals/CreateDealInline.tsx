// components/deals/CreateDealInline.tsx
"use client";

import * as React from "react";
import NewDealCard, {
  type DealStage,
  type DealServiceOption,
  type DealBudgetOption,
  type Deal,
} from "@/components/deals/NewDealCard";
import type { CreateDealInput } from "@/lib/deals/types";

type Props = {
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  onCreate: (input: CreateDealInput) => Promise<Deal>;
  onCreated: (created: Deal) => void;
  onClose: () => void;

  initialDeal?: Partial<Omit<Deal, "id">>;
};

export default function CreateDealInline({
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreate,
  onCreated,
  onClose,
  initialDeal,
}: Props) {
  async function handleCreate(input: Omit<Deal, "id">) {
    const created = await onCreate(input as unknown as CreateDealInput);
    onCreated(created);
    onClose();
  }

  return (
    <NewDealCard
      stageOptions={stageOptions}
      serviceOptions={serviceOptions}
      budgetOptions={budgetOptions}
      onCreateDeal={handleCreate}
      initialDeal={initialDeal}
    />
  );
}