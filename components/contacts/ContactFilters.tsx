"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

/**
 * Placeholder keys — swap later.
 */
export type ContactSortKey = "name_asc" | "name_desc" | "newest" | "oldest";
export type ContactStatusKey = "all" | "active" | "inactive";

const CONTACT_SORT_OPTIONS: PmFilterOption<ContactSortKey>[] = [
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "name_desc", label: "Name (Z–A)" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

const CONTACT_STATUS_OPTIONS: PmFilterOption<ContactStatusKey>[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

type Option = { id: string; label: string };

export default function ContactFilters({
  sortKey,
  onSortChange,

  status,
  onStatusChange,

  companyId,
  onCompanyChange,
  companyOptions = [],

  ownerId,
  onOwnerChange,
  ownerOptions = [],

  onClear,
}: {
  sortKey: ContactSortKey;
  onSortChange: (next: ContactSortKey) => void;

  status: ContactStatusKey;
  onStatusChange: (next: ContactStatusKey) => void;

  companyId: string;
  onCompanyChange: (next: string) => void;
  companyOptions?: Option[];

  ownerId: string;
  onOwnerChange: (next: string) => void;
  ownerOptions?: Option[];

  onClear: () => void;
}) {
  const companyFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...companyOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [companyOptions]
  );

  const ownerFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...ownerOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [ownerOptions]
  );

  return (
    <PmFilterBar entity="contact">
      <PmFilter
        filterKey="sort"
        title="Sort"
        iconName="status" // placeholder icon
        value={sortKey}
        defaultValue="name_asc"
        options={CONTACT_SORT_OPTIONS}
        onChange={onSortChange}
      />

      <PmFilter
        filterKey="status"
        title="Status"
        iconName="status"
        value={status}
        defaultValue="all"
        options={CONTACT_STATUS_OPTIONS}
        onChange={onStatusChange}
      />

      <PmFilter
        filterKey="company"
        title="Company"
        iconName="company"
        value={companyId}
        defaultValue="all"
        options={companyFilterOptions}
        onChange={onCompanyChange}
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

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
