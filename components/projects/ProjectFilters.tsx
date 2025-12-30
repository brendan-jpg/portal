"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type StartKey =
  | "all"
  | "this_year"
  | "this_month"
  | "last_month"
  | "start_asc"
  | "start_desc";

const START_OPTIONS: PmFilterOption<StartKey>[] = [
  { value: "all", label: "All" },

  // Range filters
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_year", label: "This year" },

  // Sorting options (started date)
  { value: "start_asc", label: "Soonest" },
  { value: "start_desc", label: "Latest" },
];

type Option = { id: string; label: string };

function fmtBudgetLabel(v: string) {
  if (!v || v === "all") return "All";
  const cleaned = String(v).trim();
  const n = Number(cleaned.replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(n)) return cleaned;
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function ProjectFilters({
  budgetVal,
  onBudgetChange,
  budgetOptions,

  serviceId,
  onServiceChange,
  serviceOptions,

  startKey,
  onStartChange,

  teamMemberId,
  onTeamMemberChange,
  teamMemberOptions,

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

  teamMemberId: string;
  onTeamMemberChange: (next: string) => void;
  teamMemberOptions: Option[];

  onClear: () => void;
}) {
  const serviceFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...serviceOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [serviceOptions]
  );

  // Budget options now represent numeric budgets (often serialized as strings).
  // Keep values as strings for URL/query stability, but display as currency.
  const budgetFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...budgetOptions.map((b) => ({
        value: b,
        label: fmtBudgetLabel(b),
      })),
    ],
    [budgetOptions]
  );

  const teamFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...teamMemberOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [teamMemberOptions]
  );

  return (
    <PmFilterBar>
      <PmFilter
        filterKey="budget"
        title="Budget"
        iconName="budget"
        value={budgetVal}
        defaultValue="all"
        options={budgetFilterOptions}
        onChange={onBudgetChange}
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
        filterKey="start"
        title="Started"
        iconName="date"
        value={startKey}
        defaultValue="all"
        options={START_OPTIONS}
        onChange={onStartChange}
      />

      <PmFilter
        filterKey="team"
        title="Team"
        iconName="team"
        value={teamMemberId}
        defaultValue="all"
        options={teamFilterOptions}
        onChange={onTeamMemberChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
