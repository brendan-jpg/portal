"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type LeadCreatedKey =
  | "all"
  | "this_month"
  | "last_month"
  | "this_year"
  | "created_asc"
  | "created_desc";

type Option = { id: string; label: string };

const CREATED_OPTIONS: PmFilterOption<LeadCreatedKey>[] = [
  { value: "all", label: "All time" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_year", label: "This year" },
  { value: "created_asc", label: "Oldest first" },
  { value: "created_desc", label: "Newest first" },
];

export default function LeadsFilters({
  statusVal,
  onStatusChange,
  statusOptions,

  ownerId,
  onOwnerChange,
  ownerOptions,

  createdKey,
  onCreatedChange,

  onClear,
}: {
  statusVal: string;
  onStatusChange: (next: string) => void;
  statusOptions: string[];

  ownerId: string;
  onOwnerChange: (next: string) => void;
  ownerOptions: Option[];

  createdKey: LeadCreatedKey;
  onCreatedChange: (next: LeadCreatedKey) => void;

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
        filterKey="created"
        title="Created"
        iconName="date"
        value={createdKey}
        defaultValue="all"
        options={CREATED_OPTIONS}
        onChange={onCreatedChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}