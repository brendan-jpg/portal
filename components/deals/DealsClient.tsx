"use client";

import * as React from "react";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ArchiveCreate from "@/components/archive/ArchiveCreate";
import CreateDealForm from "@/components/deals/CreateDealForm";
import DealsView from "@/components/deals/DealsView";

import type { Deal, CreateDealInput } from "@/lib/deals/types";
import type { DealStage } from "@/lib/deals/stages";

type StageOption = { value: DealStage; label: string };
type ServiceOption = { id: string; label: string };
type BudgetOption = { value: number; label?: string };

export default function DealsClient({
  deals,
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
  onCreateDeal: (input: CreateDealInput) => Promise<void>;
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
}) {
  return (
    <>
      <ArchiveIntro
        entity="base"
        title="Deals"
        showNewButton={false}
        right={
          <ArchiveCreate buttonLabel="New deal">
            {({ close }) => (
              <CreateDealForm
                onCreate={async (input) => {
                  await onCreateDeal(input);
                  close();
                }}
              />
            )}
          </ArchiveCreate>
        }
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
