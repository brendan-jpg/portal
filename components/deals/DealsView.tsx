"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { DEAL_STAGE_KEYS } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal } from "@/lib/deals/types";
import type { DealAction } from "@/lib/deals/deal-actions/types";

import DealsBoard from "@/components/deals/DealsBoard";
import DealCard, {
  type DealServiceOption,
  type DealBudgetOption,
} from "@/components/deals/DealsCard";

type DealsByStage = Record<DealStage, Deal[]>;

type Props = {
  initialDeals: Deal[];
  actionsByDealId: Record<string, DealAction[]>;

  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;

  onCreateAction: (
    dealId: string,
    action: { text: string; date: string; notes: string; done: boolean }
  ) => Promise<DealAction> | DealAction;
};

export default function DealsView({
  initialDeals,
  actionsByDealId,
  stageOptions,
  serviceOptions,
  budgetOptions,
  onPatchDeal,
  onCreateAction,
}: Props) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDeals[0]?.id ?? null
  );
  const [pending, startTransition] = useTransition();

  React.useEffect(() => {
    setDeals(initialDeals);
  }, [initialDeals]);

  const dealsByStage: DealsByStage = useMemo(() => {
    const seeded = Object.fromEntries(
      DEAL_STAGE_KEYS.map((k) => [k, [] as Deal[]])
    ) as DealsByStage;

    const fallbackStage = DEAL_STAGE_KEYS[0];

    for (const d of deals) {
      const maybeStage = d.stage ?? null;
      const stage: DealStage =
        maybeStage && (DEAL_STAGE_KEYS as readonly string[]).includes(maybeStage)
          ? (maybeStage as DealStage)
          : fallbackStage;

      seeded[stage].push(d);
    }

    return seeded;
  }, [deals]);

  const selectedDeal = useMemo(
    () => deals.find((d) => d.id === selectedId) ?? null,
    [deals, selectedId]
  );

  function handleDealClick(d: Deal) {
    setSelectedId(d.id);
    const el = document.getElementById("pm-deal-details");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handlePatchDeal(dealId: string, patch: Partial<Deal>) {
    setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, ...patch } : d)));

    startTransition(async () => {
      try {
        const saved = await onPatchDeal(dealId, patch);
        setDeals((prev) => prev.map((d) => (d.id === dealId ? saved : d)));
      } catch (e) {
        console.error(e);
      }
    });
  }

  return (
    <div className={pending ? "pm-is-saving" : undefined}>
      <DealsBoard dealsByStage={dealsByStage} onDealClick={handleDealClick} />

      <div id="pm-deal-details" style={{ marginTop: 24 }}>
        {selectedDeal ? (
          <DealCard
            deal={selectedDeal}
            stageOptions={stageOptions}
            serviceOptions={serviceOptions}
            budgetOptions={budgetOptions}
            proposalHref={null}
            onPatchDeal={handlePatchDeal}
            onCreateAction={onCreateAction}
            actions={actionsByDealId[selectedDeal.id] ?? []}
          />
        ) : (
          <div className="pm-muted">Click a deal tag to view details.</div>
        )}
      </div>
    </div>
  );
}
