"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";

import DealsBoard from "@/components/deals/DealsBoard";
import DealCard, { type DealServiceOption } from "@/components/deals/DealsCard";
import CreateDealInline from "@/components/deals/CreateDealInline";
import DealFilters, { type IndustryKey } from "@/components/deals/DealFilters";
import { ToolbarLeftInline } from "@/components/toolbar/left/ToolbarLeftInline";
import Icon from "@/components/ui/icons";

import { DEAL_STAGE_KEYS } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal, CreateDealInput } from "@/lib/deals/types";
import type { DealAction } from "@/lib/deals/deal-actions/types";
import { createDealAction } from "@/lib/deals/deal-actions/actions";

type DealsByStage = Record<DealStage, Deal[]>;

type PmOpt = { value: string; label: string };

function getDealServiceId(d: Deal): string {
  const any = d as any;
  return String(any.service_category_id ?? any.service_id ?? "all");
}

function getDealBudgetNumber(d: Deal): number {
  const any = d as any;
  const v = any.budget;
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export default function DealsClient({
  deals: initialDeals,
  actionsByDealId: initialActionsByDealId,
  stageOptions,
  serviceOptions,
  onCreateDeal,
  onPatchDeal,
  initialDeal,
}: {
  deals: Deal[];
  actionsByDealId: Record<string, DealAction[]>;
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  onCreateDeal: (input: CreateDealInput) => Promise<Deal>;
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
  initialDeal?: Partial<Omit<Deal, "id">>;
}) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [actionsByDealId, setActionsByDealId] = useState<
    Record<string, DealAction[]>
  >(initialActionsByDealId ?? {});

  const [selectedId, setSelectedId] = useState<string | null>(
    initialDeals?.[0]?.id ?? null
  );

  const [pending, startTransition] = useTransition();

  React.useEffect(() => setDeals(initialDeals), [initialDeals]);
  React.useEffect(
    () => setActionsByDealId(initialActionsByDealId ?? {}),
    [initialActionsByDealId]
  );

  /* =========================
     FILTERS
  ========================= */

  const [budgetVal, setBudgetVal] = React.useState<"all" | "highest" | "lowest">(
    "all"
  );
  const [serviceId, setServiceId] = React.useState("all");
  const [industryKey, setIndustryKey] = React.useState<IndustryKey>("all");

  function clearFilters() {
    setBudgetVal("all");
    setServiceId("all");
    setIndustryKey("all");
  }

  // Create panel state
  const [createOpen, setCreateOpen] = React.useState(false);

  /* =========================
     FILTER OPTIONS
  ========================= */

  const serviceFilterOptions: PmOpt[] = React.useMemo(() => {
    const base = (serviceOptions ?? []).map((o: any) => ({
      value: String(o.value ?? o.id ?? ""),
      label: String(o.label ?? o.name ?? ""),
    }));

    const cleaned = base.filter((o) => o.value && o.value !== "all");
    return [{ value: "all", label: "All" }, ...cleaned];
  }, [serviceOptions]);

  const filteredDeals = React.useMemo(() => {
    let list = [...(deals ?? [])];

    if (serviceId !== "all") {
      list = list.filter((d) => getDealServiceId(d) === String(serviceId));
    }

    // Budget filter is now a simple sort
    if (budgetVal === "highest") {
      list.sort((a, b) => getDealBudgetNumber(b) - getDealBudgetNumber(a));
    } else if (budgetVal === "lowest") {
      list.sort((a, b) => getDealBudgetNumber(a) - getDealBudgetNumber(b));
    }

    return list;
  }, [deals, serviceId, industryKey, budgetVal]);

  // keep selection valid under filters
  React.useEffect(() => {
    setSelectedId((prev) => {
      if (!filteredDeals.length) return null;
      if (!prev) return filteredDeals[0].id;
      const stillThere = filteredDeals.some((d) => d.id === prev);
      return stillThere ? prev : filteredDeals[0].id;
    });
  }, [filteredDeals]);

  const selectedDeal = useMemo(() => {
    if (!selectedId) return null;
    return filteredDeals.find((d) => d.id === selectedId) ?? null;
  }, [filteredDeals, selectedId]);

  const dealsByStage: DealsByStage = useMemo(() => {
    const seeded = Object.fromEntries(
      DEAL_STAGE_KEYS.map((k) => [k, [] as Deal[]])
    ) as DealsByStage;

    const fallbackStage = DEAL_STAGE_KEYS[0];

    for (const d of filteredDeals) {
      const maybeStage = (d as any).stage ?? null;
      const stage: DealStage =
        maybeStage && (DEAL_STAGE_KEYS as readonly string[]).includes(maybeStage)
          ? (maybeStage as DealStage)
          : fallbackStage;

      seeded[stage].push(d);
    }

    return seeded;
  }, [filteredDeals]);

  function handleDealClick(d: Deal) {
    setSelectedId(d.id);
    // Close create panel when selecting a deal
    setCreateOpen(false);
  }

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

  async function handleCreateDeal(input: CreateDealInput) {
    const created = await onCreateDeal(input);

    setDeals((prev) => [created, ...prev]);
    setActionsByDealId((prev) => ({ ...prev, [created.id]: [] }));
    setSelectedId(created.id);
    setCreateOpen(false); // Close panel after creation

    return created;
  }

  // Memoize the toolbar content (filters + new button)
  const toolbarContent = React.useMemo(
    () => (
      <>
        <DealFilters
          budgetVal={budgetVal}
          onBudgetChange={setBudgetVal}
          serviceId={serviceId}
          onServiceChange={setServiceId}
          serviceOptions={serviceFilterOptions}
          industryKey={industryKey}
          onIndustryChange={setIndustryKey}
          onClear={clearFilters}
        />
        <button
          type="button"
          data-entity="deal"
          className="new-toggle-btn"
          onClick={() => setCreateOpen((prev) => !prev)}
          aria-label="New deal"
          aria-expanded={createOpen}
        >
          <Icon name="plus" />
        </button>
      </>
    ),
    [
      budgetVal,
      serviceId,
      serviceFilterOptions,
      industryKey,
      createOpen,
    ]
  );

  return (
    <>
      {/* Inject filters + new button into the toolbar */}
      <ToolbarLeftInline>{toolbarContent}</ToolbarLeftInline>

      <div className={`page-grid${pending ? " is-saving" : ""}`} data-entity="deal">
        {/* MAIN */}
        <div className="page-main">
          <DealsBoard dealsByStage={dealsByStage} onDealClick={handleDealClick} />
        </div>

        {/* SIDE */}
        <aside className="page-side" id="deals-rail">
          {createOpen ? (
            <CreateDealInline
              stageOptions={stageOptions as any}
              serviceOptions={serviceOptions}
              initialDeal={initialDeal}
              onCreate={handleCreateDeal}
              onCreated={() => {
                // handleCreateDeal already updates state and closes panel
              }}
              onClose={() => setCreateOpen(false)}
            />
          ) : selectedDeal ? (
            <DealCard
              deal={selectedDeal}
              stageOptions={stageOptions as any}
              serviceOptions={serviceOptions}
              onPatchDeal={handlePatchDeal}
              onCreateAction={onCreateAction}
              actions={actionsByDealId[selectedDeal.id] ?? []}
            />
          ) : (
            <div className="muted">Select a deal to view details.</div>
          )}
        </aside>
      </div>
    </>
  );
}