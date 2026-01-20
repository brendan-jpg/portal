"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type StartKey = "all" | "this_month" | "last_month" | "this_year";

type Option = { id: string; label: string };

const START_OPTIONS: PmFilterOption<StartKey>[] = [
  { value: "all", label: "All time" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_year", label: "This year" },
];

export default function ProjectFilters({
  budgetVal,
  onBudgetChange,
  budgetOptions,

  serviceId,
  onServiceChange,
  serviceOptions,

  startKey,
  onStartChange,

  onClear,
}: {
  budgetVal: string;
  onBudgetChange: (next: string) => void;
  budgetOptions: string[];

  serviceId: string;
  onServiceChange: (next: string) => void;
  serviceOptions: Option[];

  startKey: StartKey;
  onStartChange: (next: StartKey) => void;

  onClear: () => void;
}) {
  const budgetFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...budgetOptions.map((val) => {
        const n = Number(val);
        const label = Number.isFinite(n)
          ? n.toLocaleString("en-US", { style: "currency", currency: "USD" })
          : val;
        return { value: val, label };
      }),
    ],
    [budgetOptions]
  );

  const serviceFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...serviceOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [serviceOptions]
  );

  return (
    <PmFilterBar entity="project">
      <PmFilter
        filterKey="budget"
        title="Budget"
        iconName="status"
        value={budgetVal}
        defaultValue="all"
        options={budgetFilterOptions}
        onChange={onBudgetChange}
      />

      <PmFilter
        filterKey="service"
        title="Service"
        iconName="status"
        value={serviceId}
        defaultValue="all"
        options={serviceFilterOptions}
        onChange={onServiceChange}
      />

      <PmFilter
        filterKey="start"
        title="Start"
        iconName="date"
        value={startKey}
        defaultValue="all"
        options={START_OPTIONS}
        onChange={onStartChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}