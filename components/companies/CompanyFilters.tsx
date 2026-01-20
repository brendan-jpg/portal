"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

/**
 * Placeholder keys — swap these later as you decide what you actually want.
 */
export type CompanySortKey = "name_asc" | "name_desc" | "newest" | "oldest";
export type CompanyStatusKey = "all" | "active" | "inactive";

const COMPANY_SORT_OPTIONS: PmFilterOption<CompanySortKey>[] = [
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "name_desc", label: "Name (Z–A)" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

const COMPANY_STATUS_OPTIONS: PmFilterOption<CompanyStatusKey>[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

type Option = { id: string; label: string };

export default function CompanyFilters({
  // placeholders
  sortKey,
  onSortChange,

  status,
  onStatusChange,

  ownerId,
  onOwnerChange,
  ownerOptions,

  tagId,
  onTagChange,
  tagOptions,

  onClear,
}: {
  sortKey: CompanySortKey;
  onSortChange: (next: CompanySortKey) => void;

  status: CompanyStatusKey;
  onStatusChange: (next: CompanyStatusKey) => void;

  ownerId: string;
  onOwnerChange: (next: string) => void;
  ownerOptions: Option[];

  tagId: string;
  onTagChange: (next: string) => void;
  tagOptions: Option[];

  onClear: () => void;
}) {
  const ownerFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...ownerOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [ownerOptions]
  );

  const tagFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...tagOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [tagOptions]
  );

  return (
    <PmFilterBar entity="company">
      <PmFilter
        filterKey="sort"
        title="Sort"
        iconName="status" // placeholder icon
        value={sortKey}
        defaultValue="name_asc"
        options={COMPANY_SORT_OPTIONS}
        onChange={onSortChange}
      />

      <PmFilter
        filterKey="status"
        title="Status"
        iconName="status"
        value={status}
        defaultValue="all"
        options={COMPANY_STATUS_OPTIONS}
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
        filterKey="tag"
        title="Tag"
        iconName="department" // placeholder icon
        value={tagId}
        defaultValue="all"
        options={tagFilterOptions}
        onChange={onTagChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
