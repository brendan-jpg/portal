// components/deals/CreateDealInline.tsx
"use client";

import * as React from "react";
import NewDealCard, {
  type DealStage,
  type DealServiceOption,
  type Deal,
} from "@/components/deals/NewDealCard";
import type { CreateDealInput } from "@/lib/deals/types";

type Props = {
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];

  onCreate: (input: CreateDealInput) => Promise<Deal>;
  onCreated: (created: Deal) => void;
  onClose: () => void;

  initialDeal?: Partial<Omit<Deal, "id">>;
};

export default function CreateDealInline({
  stageOptions,
  serviceOptions,
  onCreate,
  onCreated,
  onClose,
  initialDeal,
}: Props) {

  async function handleCreate(input: CreateDealInput) {
    const created = await onCreate(input);
    onCreated(created);
    onClose();
    return created;
  }

  return (
    <NewDealCard
      stageOptions={stageOptions}
      serviceOptions={serviceOptions}
      initialDeal={initialDeal}
      onCreateDeal={handleCreate as any}/>
  );
}
