"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";

type Option = { id: string; label: string };

export default function TeamFilters({
  departmentId,
  onDepartmentChange,
  departmentOptions,

  roleId,
  onRoleChange,
  roleOptions,

  onClear,
}: {
  departmentId: string;
  onDepartmentChange: (next: string) => void;
  departmentOptions: Option[];

  roleId: string;
  onRoleChange: (next: string) => void;
  roleOptions: Option[];

  onClear: () => void;
}) {
  const deptFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...departmentOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [departmentOptions]
  );

  const roleFilterOptions: PmFilterOption<string>[] = React.useMemo(
    () => [
      { value: "all", label: "All" },
      ...roleOptions.map((o) => ({ value: o.id, label: o.label })),
    ],
    [roleOptions]
  );

  return (
    <PmFilterBar>
      <PmFilter
        filterKey="department"
        title="Dept."
        iconName="department"
        value={departmentId}
        defaultValue="all"
        options={deptFilterOptions}
        onChange={onDepartmentChange}
      />

      <PmFilter
        filterKey="role"
        title="Role"
        iconName="status"
        value={roleId}
        defaultValue="all"
        options={roleFilterOptions}
        onChange={onRoleChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}