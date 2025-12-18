// components/revenue/RevenueFilters.tsx
"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type RangeKey = "all" | "this_year" | "last_year" | "this_month" | "last_month";

const RANGE_OPTIONS: PmFilterOption<RangeKey>[] = [
  { value: "all", label: "All time" },
  { value: "this_year", label: "This year" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_year", label: "Last year" },
];

function fmtBudgetLabel(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export default function RevenueFilters({
  rangeKey,
  onRangeChange,

  serviceId,
  onServiceChange,

  budgetVal,
  onBudgetChange,

  serviceOptions,
  budgetOptions,

  onClear,
}: {
  rangeKey: RangeKey;
  onRangeChange: (next: RangeKey) => void;

  serviceId: string;
  onServiceChange: (next: string) => void;

  budgetVal: string;
  onBudgetChange: (next: string) => void;

  serviceOptions: { id: string; name: string }[];
  budgetOptions: number[];

  onClear: () => void;
}) {
  const serviceFilterOptions: PmFilterOption<string>[] = React.useMemo(() => {
    return [
      { value: "all", label: "All" },
      ...serviceOptions.map((s) => ({
        value: s.id,
        label: s.name || "Service",
      })),
    ];
  }, [serviceOptions]);

  const budgetFilterOptions: PmFilterOption<string>[] = React.useMemo(() => {
    return [
      { value: "all", label: "All" },
      ...budgetOptions.map((n) => ({
        value: String(n),
        label: fmtBudgetLabel(n),
      })),
    ];
  }, [budgetOptions]);

  return (
    <PmFilterBar>
      <PmFilter
        filterKey="date"
        title="Date range"
        iconName="date"
        value={rangeKey}
        defaultValue="all"
        options={RANGE_OPTIONS}
        onChange={onRangeChange}
      />

      <PmFilter
        filterKey="service"
        title="Service"
        iconName="department"
        value={serviceId}
        defaultValue="all"
        options={serviceFilterOptions}
        onChange={onServiceChange}
      />

      <PmFilter
        filterKey="budget"
        title="Budget"
        iconName="budget"
        value={budgetVal}
        defaultValue="all"
        options={budgetFilterOptions}
        onChange={onBudgetChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
