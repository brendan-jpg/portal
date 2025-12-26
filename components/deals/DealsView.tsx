"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { DEAL_STAGE_KEYS } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal, CreateDealInput } from "@/lib/deals/types";
import type { DealAction } from "@/lib/deals/deal-actions/types";

import DealsBoard from "@/components/deals/DealsBoard";
import DealCard, {
  type DealServiceOption,
  type DealBudgetOption,
} from "@/components/deals/DealsCard";
import CreateDealInline from "@/components/deals/CreateDealInline";

type DealsByStage = Record<DealStage, Deal[]>;

type RailMode = "view" | "create";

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

  railMode: RailMode;
  onEnterCreate: () => void;
  onExitCreate: () => void;
  onCreateDeal: (input: CreateDealInput) => Promise<Deal>;
  initialDeal?: Partial<Omit<Deal, "id">>;
};

export default function DealsView({
  initialDeals,
  actionsByDealId,
  stageOptions,
  serviceOptions,
  budgetOptions,
  onPatchDeal,
  onCreateAction,

  railMode,
  onEnterCreate,
  onExitCreate,
  onCreateDeal,
  initialDeal,
}: Props) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDeals[0]?.id ?? null
  );
  const [pending, startTransition] = useTransition();

  React.useEffect(() => {
    setDeals(initialDeals);

    // keep selection valid if list changes
    setSelectedId((prev) => {
      if (!prev) return initialDeals[0]?.id ?? null;
      const stillExists = initialDeals.some((d) => d.id === prev);
      return stillExists ? prev : initialDeals[0]?.id ?? null;
    });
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
    // ✅ selecting a deal always exits create mode
    if (railMode === "create") onExitCreate();

    setSelectedId(d.id);
  }

  function handlePatchDeal(dealId: string, patch: Partial<Deal>) {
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
    <div className={pending ? "is-saving" : undefined}>
      <div className="page-grid">
        {/* LEFT / MAIN (2fr) */}
        <div className="page-main">
          <DealsBoard dealsByStage={dealsByStage} onDealClick={handleDealClick} />
        </div>

        {/* RIGHT / SIDE (1fr) */}
        <aside className="page-side" id="deals-rail">
          {railMode === "create" ? (
            <CreateDealInline
              stageOptions={stageOptions as any}
              serviceOptions={serviceOptions}
              budgetOptions={budgetOptions}
              onCreate={onCreateDeal}
              onCreated={() => onExitCreate()}
              onClose={onExitCreate}
              initialDeal={initialDeal}
            />
          ) : selectedDeal ? (
            <DealCard
              deal={selectedDeal}
              stageOptions={stageOptions as any}
              serviceOptions={serviceOptions}
              budgetOptions={budgetOptions}
              onPatchDeal={handlePatchDeal}
              onCreateAction={onCreateAction}
              actions={actionsByDealId[selectedDeal.id] ?? []}
            />
          ) : (
            <div className="muted">
              <div style={{ marginBottom: 10 }}>Select a deal to view details.</div>
              <button
                type="button"
                className="new-toggle-btn"
                onClick={onEnterCreate}
              >
                Create a deal
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
