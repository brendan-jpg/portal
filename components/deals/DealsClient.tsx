"use client";

import * as React from "react";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import CreateDealInline from "@/components/deals/CreateDealInline";

import Icon from "@/components/ui/icons";
import DealsView from "@/components/deals/DealsView";

import type { Deal, CreateDealInput } from "@/lib/deals/types";
import type { DealStage } from "@/lib/deals/stages";

type StageOption = { value: DealStage; label: string };
type ServiceOption = { id: string; label: string };
type BudgetOption = { value: number; label?: string };

export default function DealsClient({
  deals: initialDeals,
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreateDeal,
  onPatchDeal,
}: {
  deals: Deal[];
  stageOptions: StageOption[];
  serviceOptions: ServiceOption[];
  budgetOptions: BudgetOption[];
  onCreateDeal: (input: CreateDealInput) => Promise<Deal>;
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
}) {
  const [deals, setDeals] = React.useState<Deal[]>(initialDeals);

  React.useEffect(() => {
    setDeals(initialDeals);
  }, [initialDeals]);

  return (
    <>
      <ArchiveIntro
        entity="base"
        title="Deals"
create={{
  label: "New deal",
  icon: <Icon name="plus" />,
  ariaLabel: "New deal",
  panel: ({ close }) => (
    <CreateDealInline
      stageOptions={stageOptions}
      serviceOptions={serviceOptions}
      budgetOptions={budgetOptions}
      onCreate={onCreateDeal}
      onCreated={(created) => setDeals((prev) => [created, ...prev])}
      onClose={close}
    />
  ),
}}

      />

      <DealsView
        initialDeals={deals}
        stageOptions={stageOptions}
        serviceOptions={serviceOptions}
        budgetOptions={budgetOptions}
        onPatchDeal={onPatchDeal}
      />
    </>
  );
}
