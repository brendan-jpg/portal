"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type LeadUpdatedKey =
  | "all"
  | "this_year"
  | "this_month"
  | "last_month"
  | "updated_asc"
  | "updated_desc";

const UPDATED_OPTIONS: PmFilterOption<LeadUpdatedKey>[] = [
  { value: "all", label: "All" },

  // Range
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_year", label: "This year" },

  // Sort
  { value: "updated_desc", label: "Latest" },
  { value: "updated_asc", label: "Oldest" },
];

type Option = { id: string; label: string };

export default function LeadsFilters({
  statusVal,
  onStatusChange,
  statusOptions,

  ownerId,
  onOwnerChange,
  ownerOptions,

  updatedKey,
  onUpdatedChange,

  onClear,
}: {
  statusVal: string;
  onStatusChange: (next: string) => void;
  statusOptions: string[];

  ownerId: string;
  onOwnerChange: (next: string) => void;
  ownerOptions: Option[];

  updatedKey: LeadUpdatedKey;
  onUpdatedChange: (next: LeadUpdatedKey) => void;

  onClear: () => void;
}) {
  const statusFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...statusOptions
        .filter(Boolean)
        .map((s) => ({ value: String(s), label: String(s) })),
    ],
    [statusOptions]
  );

  const ownerFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...ownerOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [ownerOptions]
  );

  return (
    <PmFilterBar>
      <PmFilter
        filterKey="status"
        title="Status"
        iconName="status"
        value={statusVal}
        defaultValue="all"
        options={statusFilterOptions}
        onChange={onStatusChange}
      />

      <PmFilter
        filterKey="owner"
        title="Owner"
        iconName="team"
        value={ownerId}
        defaultValue="all"
        options={ownerFilterOptions}
        onChange={onOwnerChange}
      />

      <PmFilter
        filterKey="updated"
        title="Updated"
        iconName="date"
        value={updatedKey}
        defaultValue="all"
        options={UPDATED_OPTIONS}
        onChange={onUpdatedChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
