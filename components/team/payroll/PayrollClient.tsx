"use client";

import * as React from "react";
import type { TeamMember } from "@/lib/team/types";
import type { PayrollTaskRow, RangeKey } from "@/lib/team/payroll/queries";
import ContractorPayrollCard from "@/components/team/ContractorPayrollCard";
import EmployeePayrollCard from "@/components/team/EmployeePayrollCard";

<div className="pm-card-grid">
  {filteredMembers.map((m) => {
    const role = (m.role_name ?? "").toLowerCase();
    const memberTasks = m.auth_user_id ? tasksByAuth.get(m.auth_user_id) ?? [] : [];

    // Contractor card shows task rows
    if (role === "contractor") {
      return (
        <div key={m.id} className="pm-card-wrap">
          <ContractorPayrollCard member={m} tasks={memberTasks as any} rangeLabel={currentRangeLabel} />
        </div>
      );
    }

    // Employee card: salary + rev share (for now rev share is 0 until you wire MRR)
    // salaryPay should be range-aware (like your WP JS did)
    const annual = Number(m.salary ?? 0);
    const key = rangeKey;

    let salaryPay = annual;
    if (key === "this_period" || key === "last_period") salaryPay = annual / 24;
    else if (key === "this_month" || key === "last_month") salaryPay = annual / 12;

    const revSharePay = 0; // TODO: when you tell me where MRR lives

    return (
      <div key={m.id} className="pm-card-wrap">
        <EmployeePayrollCard member={m} rangeLabel={currentRangeLabel} salaryPay={salaryPay} revSharePay={revSharePay} />
      </div>
    );
  })}
</div>
