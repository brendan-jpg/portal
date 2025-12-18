"use client";

import * as React from "react";
import DealCard, {
  type DealStage,
  type DealServiceOption,
  type DealBudgetOption,
  type Deal,
} from "@/components/deals/DealsCard";
import type { CreateDealInput } from "@/lib/deals/types";

type Props = {
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  onCreate: (input: CreateDealInput) => Promise<Deal>;
  onCreated: (created: Deal) => void;
  onClose: () => void;
};

export default function CreateDealInline({
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreate,
  onCreated,
  onClose,
}: Props) {
  async function handleCreate(input: Omit<Deal, "id">) {
    const created = await onCreate(input as unknown as CreateDealInput);
    onCreated(created);
    onClose();
  }

  return (
    <DealCard
      mode="create"
      deal={{
        id: "draft",
        company_name: "",
        stage: "discovery",
        service_category_id: null,
        budget: null,
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        website: "",
      }}
      stageOptions={stageOptions}
      serviceOptions={serviceOptions}
      budgetOptions={budgetOptions}
      proposalHref={null}
      onCreateDeal={handleCreate}
      /* no onCancelCreate anymore */
    />
  );
}
