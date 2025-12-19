"use client";

import * as React from "react";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import CreateDealInline from "@/components/deals/CreateDealInline";
import Icon from "@/components/ui/icons";
import DealsView from "@/components/deals/DealsView";

import type { Deal, CreateDealInput } from "@/lib/deals/types";
import type { DealStage } from "@/lib/deals/stages";
import type { DealAction } from "@/lib/deals/deal-actions/types";
import { createDealAction } from "@/lib/deals/deal-actions/actions";

type StageOption = { value: DealStage; label: string };
type ServiceOption = { id: string; label: string };
type BudgetOption = { value: number; label?: string };

export default function DealsClient({
  deals: initialDeals,
  actionsByDealId: initialActionsByDealId,
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreateDeal,
  onPatchDeal,
}: {
  deals: Deal[];
  actionsByDealId: Record<string, DealAction[]>;
  stageOptions: StageOption[];
  serviceOptions: ServiceOption[];
  budgetOptions: BudgetOption[];
  onCreateDeal: (input: CreateDealInput) => Promise<Deal>;
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
}) {
  const [deals, setDeals] = React.useState<Deal[]>(initialDeals);
  const [actionsByDealId, setActionsByDealId] = React.useState<Record<string, DealAction[]>>(
    initialActionsByDealId ?? {}
  );

  React.useEffect(() => setDeals(initialDeals), [initialDeals]);
  React.useEffect(() => setActionsByDealId(initialActionsByDealId ?? {}), [initialActionsByDealId]);

  async function onCreateAction(
    dealId: string,
    action: { text: string; date: string; notes: string; done: boolean }
  ) {
    const created = await createDealAction({
      deal_id: dealId,
      action: action.text ?? null,
      notes: action.notes ?? null,
      action_date: action.date || null,
      status: Boolean(action.done),
    });

    setActionsByDealId((prev) => {
      const existing = prev[dealId] ?? [];
      return { ...prev, [dealId]: [created, ...existing] };
    });

    return created;
  }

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
              onCreated={(created) => {
                setDeals((prev) => [created, ...prev]);
                setActionsByDealId((prev) => ({ ...prev, [created.id]: [] }));
              }}
              onClose={close}
            />
          ),
        }}
      />

      <DealsView
        initialDeals={deals}
        actionsByDealId={actionsByDealId}
        stageOptions={stageOptions}
        serviceOptions={serviceOptions}
        budgetOptions={budgetOptions}
        onPatchDeal={onPatchDeal}
        onCreateAction={onCreateAction}
      />
    </>
  );
}
