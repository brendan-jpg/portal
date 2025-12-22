// components/deals/CreateDealInline.tsx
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

  initialDeal?: Partial<Omit<Deal, "id">>; // ✅ add
};

const EMPTY: Omit<Deal, "id"> = {
  company_name: "",
  stage: "discovery",
  service_category_id: null,
  budget: null,
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  website: "",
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

  const draft = React.useMemo(
    () => ({ ...EMPTY, ...(initialDeal ?? {}) }),
    [initialDeal]
  );

  return (
    <DealCard
      mode="create"
      actions={[]}
      deal={{
        id: "draft",
        ...draft,
      }}
      stageOptions={stageOptions}
      serviceOptions={serviceOptions}
      budgetOptions={budgetOptions}
      onCreateDeal={handleCreate}
    />
  );
}
