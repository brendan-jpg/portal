"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

export type DateSortKey = "soonest" | "latest";
export type StatusKey = "open" | "closed";

const DATE_OPTIONS: PmFilterOption<DateSortKey>[] = [
  { value: "soonest", label: "Soonest" },
  { value: "latest", label: "Latest" },
];

const STATUS_OPTIONS: PmFilterOption<StatusKey>[] = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

type Option = { id: string; label: string };

export default function TaskFilters({
  dateSort,
  onDateSortChange,

  status,
  onStatusChange,

  projectId,
  onProjectChange,

  assigneeId,
  onAssigneeChange,

  projectOptions,
  ownerOptions,

  onClear,
}: {
  dateSort: DateSortKey;
  onDateSortChange: (next: DateSortKey) => void;

  status: StatusKey;
  onStatusChange: (next: StatusKey) => void;

  projectId: string;
  onProjectChange: (next: string) => void;

  assigneeId: string;
  onAssigneeChange: (next: string) => void;

  projectOptions: Option[];
  ownerOptions: Option[];

  onClear: () => void;
}) {
  const projectFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...projectOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [projectOptions]
  );

  const assigneeFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...ownerOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [ownerOptions]
  );

  return (
    <PmFilterBar entity="task">
      <PmFilter
        filterKey="date"
        title="Date"
        iconName="date"
        value={dateSort}
        defaultValue="soonest"
        options={DATE_OPTIONS}
        onChange={onDateSortChange}
      />

      <PmFilter
        filterKey="status"
        title="Status"
        iconName="status"
        value={status}
        defaultValue="open"
        options={STATUS_OPTIONS}
        onChange={onStatusChange}
      />

      <PmFilter
        filterKey="project"
        title="Project"
        iconName="project"
        value={projectId}
        defaultValue="all"
        options={projectFilterOptions}
        onChange={onProjectChange}
      />

      <PmFilter
        filterKey="assignee"
        title="Assignee"
        iconName="team"
        value={assigneeId}
        defaultValue="all"
        options={assigneeFilterOptions}
        onChange={onAssigneeChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
