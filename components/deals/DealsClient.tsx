"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import DealsBoard from "@/components/deals/DealsBoard";
import DealCard, {
  type DealServiceOption,
  type DealBudgetOption,
} from "@/components/deals/DealsCard";
import CreateDealInline from "@/components/deals/CreateDealInline";
import PageIntro from "@/components/page/PageIntro";
import DealFilters, { type IndustryKey } from "@/components/deals/DealFilters";

import { DEAL_STAGE_KEYS } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal, CreateDealInput } from "@/lib/deals/types";
import type { DealAction } from "@/lib/deals/deal-actions/types";
import { createDealAction } from "@/lib/deals/deal-actions/actions";
import Icon from "@/components/ui/icons";

type DealsByStage = Record<DealStage, Deal[]>;

type PmOpt = { value: string; label: string };

function normalizeLabel(v: unknown) {
  const s = String(v ?? "").trim();
  return s || "—";
}

function getDealBudgetValue(d: Deal): string {
  // Adjust these if your Deal type uses a specific field name.
  const any = d as any;
  return normalizeLabel(any.budget ?? any.budget_label ?? any.budget_range ?? "");
}

function getDealServiceId(d: Deal): string {
  // Match your projects pattern: service_category_id
  const any = d as any;
  return String(any.service_category_id ?? any.service_id ?? "all");
}

export default function DealsClient({
  deals: initialDeals,
  actionsByDealId: initialActionsByDealId,
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreateDeal,
  onPatchDeal,
  initialDeal,
}: {
  deals: Deal[];
  actionsByDealId: Record<string, DealAction[]>;
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];
  onCreateDeal: (input: CreateDealInput) => Promise<Deal>;
  onPatchDeal: (dealId: string, patch: Partial<Deal>) => Promise<Deal>;
  initialDeal?: Partial<Omit<Deal, "id">>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const convertLeadId = searchParams.get("convert_lead");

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

  // Filters (parity with ProjectsClient)
  const [budgetVal, setBudgetVal] = React.useState("all");
  const [serviceId, setServiceId] = React.useState("all");
  const [industryKey, setIndustryKey] = React.useState<IndustryKey>("all"); // placeholder

  function clearFilters() {
    setBudgetVal("all");
    setServiceId("all");
    setIndustryKey("all");
  }

  function clearConvertLeadParamIfPresent() {
    if (convertLeadId) router.replace("/deals");
  }

  // Build filter options (budget derived from data; service from props)
  const budgetFilterOptions: PmOpt[] = React.useMemo(() => {
    const set = new Set<string>();
    for (const d of deals ?? []) {
      const v = getDealBudgetValue(d);
      if (v && v !== "—") set.add(v);
    }

    const sorted = Array.from(set).sort((a, b) => a.localeCompare(b));
    return [{ value: "all", label: "All" }, ...sorted.map((v) => ({ value: v, label: v }))];
  }, [deals]);

  const serviceFilterOptions: PmOpt[] = React.useMemo(() => {
    const base = (serviceOptions ?? []).map((o: any) => ({
      value: String(o.value ?? o.id ?? ""),
      label: String(o.label ?? o.name ?? ""),
    }));

    // ensure "All" is present + first
    const cleaned = base.filter((o) => o.value && o.value !== "all");
    return [{ value: "all", label: "All" }, ...cleaned];
  }, [serviceOptions]);

  const filteredDeals = React.useMemo(() => {
    let list = [...(deals ?? [])];

    if (budgetVal !== "all") {
      list = list.filter((d) => getDealBudgetValue(d) === budgetVal);
    }

    if (serviceId !== "all") {
      list = list.filter((d) => getDealServiceId(d) === String(serviceId));
    }

    // Industry placeholder — no filtering until the field exists.
    // When you add it, do it like:
    // if (industryKey !== "all") list = list.filter(d => String((d as any).industry_id) === industryKey);

    return list;
  }, [deals, budgetVal, serviceId, industryKey]);

  // keep selection valid under filters (same behavior as ProjectsClient)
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

    clearConvertLeadParamIfPresent();
    return created;
  }

  return (
    <div
      className={`page-grid${pending ? " is-saving" : ""}`}
      data-entity="deal"
    >
      {/* MAIN */}
      <div className="page-main">
        <PageIntro
          entity="base"
          left={
            <DealFilters
              budgetVal={budgetVal}
              onBudgetChange={setBudgetVal}
              budgetOptions={budgetFilterOptions}
              serviceId={serviceId}
              onServiceChange={setServiceId}
              serviceOptions={serviceFilterOptions}
              industryKey={industryKey}
              onIndustryChange={setIndustryKey}
              onClear={clearFilters}
            />
          }
          create={{
            icon: <Icon name="plus" />,
            ariaLabel: "New deal",
            panel: ({ close }) => (
              <CreateDealInline
                stageOptions={stageOptions as any}
                serviceOptions={serviceOptions}
                budgetOptions={budgetOptions}
                initialDeal={initialDeal}
                onCreate={async (input) => {
                  const created = await handleCreateDeal(input);
                  close();
                  return created;
                }}
                onCreated={() => {
                  // handleCreateDeal already updates state
                }}
                onClose={() => {
                  close();
                  clearConvertLeadParamIfPresent();
                }}
              />
            ),
          }}
        />

        <DealsBoard dealsByStage={dealsByStage} onDealClick={handleDealClick} />
      </div>

      {/* SIDE */}
      <aside className="page-side" id="deals-rail">
        {selectedDeal ? (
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
          <div className="muted">Select a deal to view details.</div>
        )}
      </aside>
    </div>
  );
}
