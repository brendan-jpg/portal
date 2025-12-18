"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { DEAL_STAGE_KEYS } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal } from "@/lib/deals/types";
import { createDealAction } from "@/lib/deals/deal-actions/actions";


import DealsBoard from "@/components/deals/DealsBoard";
import DealCard, {
  type DealServiceOption,
  type DealBudgetOption,
} from "@/components/deals/DealsCard";

type DealsByStage = Record<DealStage, Deal[]>;

type Props = {
  initialDeals: Deal[];

  // options for selects in DealCard
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  // server actions
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
};

export default function DealsView({
  initialDeals,
  stageOptions,
  serviceOptions,
  budgetOptions,
  onPatchDeal,
}: Props) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDeals[0]?.id ?? null
  );
  const [pending, startTransition] = useTransition();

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

    // scroll details into view (optional)
    const el = document.getElementById("pm-deal-details");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handlePatchDeal(dealId: string, patch: Partial<Deal>) {
    // optimistic update
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, ...patch } : d))
    );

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
    {/* Kanban board (grid only; no section/container/title/create) */}
    <DealsBoard dealsByStage={dealsByStage} onDealClick={handleDealClick} />

    {/* Details panel BELOW kanban (in normal flow) */}
    <div id="pm-deal-details" style={{ marginTop: 24 }}>
      {selectedDeal ? (
        <DealCard
          deal={selectedDeal}
          stageOptions={stageOptions}
          serviceOptions={serviceOptions}
          budgetOptions={budgetOptions}
          proposalHref={null}
          onPatchDeal={handlePatchDeal}
          onCreateAction={async (dealId, action) => {
            await createDealAction({
              deal_id: dealId,
              action: action.text ?? null,
              notes: action.notes ?? null,
              action_date: action.date || null,
              status: Boolean(action.done),
            });
          }}
        />
      ) : (
        <div className="pm-muted">Click a deal tag to view details.</div>
      )}
    </div>
  </div>
);


}
