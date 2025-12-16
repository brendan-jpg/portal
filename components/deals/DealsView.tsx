"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { DEAL_STAGE_KEYS } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal, CreateDealInput } from "@/lib/deals/types";

import DealsBoard from "@/components/deals/DealsBoard";
import DealCard, {
  type DealServiceOption,
  type DealBudgetOption,
} from "@/components/deals/DealsCard";

type DealsByStage = Record<DealStage, Deal[]>;

type Props = {
  initialDeals: Deal[];
  title?: string;

  // options for selects in DealCard
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  // server actions
  onCreateDeal: (input: CreateDealInput) => Promise<void>;
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
};

export default function DealsView({
  initialDeals,
  title = "Deals",
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreateDeal,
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
    // optionally scroll details into view
    const el = document.getElementById("pm-deal-details");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

async function handleCreateDeal(input: CreateDealInput): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    startTransition(async () => {
      try {
        await onCreateDeal(input);

        // If you're doing optimistic insert, keep it here.
        // If you instead rely on revalidatePath + refresh, you can do:
        // router.refresh();

        resolve();
      } catch (err) {
        reject(err);
      }
    });
  });
}

  function handlePatchDeal(dealId: string, patch: Partial<Deal>) {
    // optimistic update
    setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, ...patch } : d)));

    startTransition(async () => {
      try {
        const saved = await onPatchDeal(dealId, patch);
        setDeals((prev) => prev.map((d) => (d.id === dealId ? saved : d)));
      } catch (e) {
        // if something fails, you can choose to refetch instead.
        console.error(e);
      }
    });
  }

  return (
    <>
      <DealsBoard
        dealsByStage={dealsByStage}
        title={pending ? `${title} (saving…)` : title}
        onDealClick={handleDealClick}
        onCreateDeal={handleCreateDeal}
      />

      {/* Details panel BELOW kanban */}
      <div className="pm-container" id="pm-deal-details" style={{ marginTop: 24 }}>
        {selectedDeal ? (
          <DealCard
            deal={selectedDeal}
            stageOptions={stageOptions}
            serviceOptions={serviceOptions}
            budgetOptions={budgetOptions}
            proposalHref={null}
            onPatchDeal={handlePatchDeal}
            onCreateAction={(dealId, action) => {
              // wire later to deal_actions table
              console.log("create action", dealId, action);
            }}
          />
        ) : (
          <div className="pm-muted">Click a deal tag to view details.</div>
        )}
      </div>
    </>
  );
}
