"use client";

import * as React from "react";
import PmFilterBar from "@/components/filters/PmFilterBar";
import PmFilter, { type PmFilterOption } from "@/components/filters/PmFilter";
import PmFiltersReset from "@/components/filters/PmFiltersReset";
import type { RangeKey } from "@/lib/payroll/types";

export default function PayrollFilters({
  rangeKey,
  onRangeChange,
  rangeOptions,

  roleKey,
  onRoleChange,
  roleOptions,

  userKey,
  onUserChange,
  userOptions,

  onClear,
}: {
  rangeKey: RangeKey;
  onRangeChange: (next: RangeKey) => void;
  rangeOptions: PmFilterOption<RangeKey>[];

  roleKey: string;
  onRoleChange: (next: string) => void;
  roleOptions: PmFilterOption<string>[];

  userKey: string;
  onUserChange: (next: string) => void;
  userOptions: PmFilterOption<string>[];

  onClear: () => void;
}) {
  return (
    <PmFilterBar>
      <PmFilter
        filterKey="date"
        title="Date range"
        iconName="date"
        value={rangeKey}
        defaultValue="all"
        options={rangeOptions}
        onChange={onRangeChange}
      />

      <PmFilter
        filterKey="role"
        title="Role"
        iconName="status"
        value={roleKey}
        defaultValue="all"
        options={roleOptions}
        onChange={onRoleChange}
      />

      <PmFilter
        filterKey="user"
        title="Team"
        iconName="team"
        value={userKey}
        defaultValue="all"
        options={userOptions}
        onChange={onUserChange}
      />

      <PmFiltersReset onReset={onClear} />
    </PmFilterBar>
  );
}
