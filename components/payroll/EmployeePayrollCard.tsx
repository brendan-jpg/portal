"use client";

import * as React from "react";
import type { TeamMember } from "@/lib/team/types";
import PmIcon from "@/components/ui/icons";

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function EmployeePayrollCard({
  member,
  rangeLabel,
  annualSalary,
  periodSalaryPay,
  revSharePay,
}: {
  member: TeamMember;
  rangeLabel: string;

  // salary is static (annual)
  annualSalary: number;

  // computed pay for the selected range
  periodSalaryPay: number;
  revSharePay: number;
}) {
  const totalPay = periodSalaryPay + revSharePay;

  // Employees have no expandable task table right now.
  const hasTasks = false;
  const isOpen = false;

  return (
    <div
      className="card inline-editor payroll-card employee"
      data-user={member.auth_user_id ?? ""}
      data-salary={member.salary ?? ""}
      data-role={(member.role_name ?? "").toLowerCase()}
      data-rev-share={member.rev_share ?? ""}
      data-has-tasks={hasTasks ? "1" : "0"}
      data-open={isOpen ? "1" : "0"}
    >
      {/* Top row */}
      <div className="card__row__1 card__row__1--toggle">
        <div className="card__title_icon_wrap">
          <PmIcon name="team" />
          <div className="card__title">
            <span className="card__title_kicker">Team</span>
            <span className="card__title_value">{member.display_name ?? "Team member"}</span>
          </div>
        </div>

        <button
          type="button"
          className="caret-btn is-disabled"
          aria-expanded={false}
          aria-disabled={true}
          title="No tasks"
        >
          <PmIcon name="caret" />
        </button>
      </div>

      {/* Bottom row: summary */}
      <div className="data-label-row-1">
        <div />
        <div />
        <div />

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Date range:</div>
            <span className="sum__value">{rangeLabel}</span>
          </div>
          <div className="sum__op"> </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Salary (annual):</div>
            <span className="sum__value">{fmtMoney(annualSalary)}</span>
          </div>
          <div className="sum__op"> </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Pay (this range):</div>
            <span className="sum__value">{fmtMoney(periodSalaryPay)}</span>
          </div>
          <div className="sum__op">+</div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Rev. share:</div>
            <span className="sum__value">{fmtMoney(revSharePay)}</span>
          </div>
          <div className="sum__op">=</div>
        </div>

        <div className="sum sum--total">
          <div className="sum__stack">
            <div className="sum__label">Total pay:</div>
            <span className="sum__value">{fmtMoney(totalPay)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
