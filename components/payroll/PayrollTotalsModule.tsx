"use client";

import * as React from "react";
import PmIcon from "@/components/ui/icons";

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function fmtHM(totalMins: number) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h} hrs ${m} mins`;
}

export default function PayrollTotalsModule({
  rangeLabel,
  contractorCount,
  employeeCount,
  totalMinutes,
  contractorPay,
  employeePay,
}: {
  rangeLabel: string;
  contractorCount: number;
  employeeCount: number;
  totalMinutes: number;
  contractorPay: number;
  employeePay: number;
}) {
  const grandTotal = contractorPay + employeePay;

  return (
    <div className="card payroll-totals">
      <div className="card__row__1">
        <div className="card__title_icon_wrap">
          <PmIcon name="status" />
          <div className="card__title">
            <span className="card__title_kicker">Payroll</span>
            <span className="card__title_value">Totals</span>
          </div>
        </div>
      </div>

      <div className="data-label-row-1">
        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Date range:</div>
            <span className="sum__value">{rangeLabel}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Contractors:</div>
            <span className="sum__value">{contractorCount}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Employees:</div>
            <span className="sum__value">{employeeCount}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Hours (contractors):</div>
            <span className="sum__value sum__value--muted">{fmtHM(totalMinutes)}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Contractor pay:</div>
            <span className="sum__value">{fmtMoney(contractorPay)}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Employee pay:</div>
            <span className="sum__value">{fmtMoney(employeePay)}</span>
          </div>
        </div>

        <div className="sum sum--total">
          <div className="sum__stack">
            <div className="sum__label">Grand total:</div>
            <span className="sum__value">{fmtMoney(grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
