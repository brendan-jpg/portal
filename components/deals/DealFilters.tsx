"use client";

import * as React from "react";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type IndustryKey = "all" | "placeholder";

export default function DealFilters({
  budgetVal,
  onBudgetChange,

  serviceId,
  onServiceChange,
  serviceOptions,

  industryKey,
  onIndustryChange,

  onClear,
}: {
  budgetVal: "all" | "highest" | "lowest";
  onBudgetChange: (next: "all" | "highest" | "lowest") => void;

  serviceId: string;
  onServiceChange: (next: string) => void;
  serviceOptions: PmFilterOption<string>[];

  industryKey: IndustryKey;
  onIndustryChange: (next: IndustryKey) => void;

  onClear: () => void;
}) {
  const industryOptions: PmFilterOption<IndustryKey>[] = [
    { value: "all", label: "All" },
    { value: "placeholder", label: "Industry (coming soon)" },
  ];

  const budgetOptions: PmFilterOption<
    "all" | "highest" | "lowest"
  >[] = [
    { value: "all", label: "All" },
    { value: "highest", label: "Highest budget" },
    { value: "lowest", label: "Lowest budget" },
  ];

  return (
    <PmFilterBar>
      <PmFilter
        filterKey="budget"
        title="Budget"
        iconName="budget"
        value={budgetVal}
        defaultValue="all"
        options={budgetOptions}
        onChange={onBudgetChange}
      />

      <PmFilter
        filterKey="service"
        title="Service"
        iconName="department"
        value={serviceId}
        defaultValue="all"
        options={serviceOptions}
        onChange={onServiceChange}
      />

      <PmFilter
        filterKey="industry"
        title="Industry"
        iconName="company"
        value={industryKey}
        defaultValue="all"
        options={industryOptions}
        onChange={onIndustryChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
