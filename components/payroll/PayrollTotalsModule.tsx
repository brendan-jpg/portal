"use client";

import * as React from "react";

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
    <section className="module-card" data-entity="payroll">
      <div className="module-card__top">
        <div className="module-card__title">Payroll</div>
        <div className="module-card__kicker">Totals</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Date range</div>
          <div className="module-metric-value">{rangeLabel}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Contractors</div>
          <div className="module-metric-value">{contractorCount}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Employees</div>
          <div className="module-metric-value">{employeeCount}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Hours (contractors)</div>
          <div className="module-metric-value">{fmtHM(totalMinutes)}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Contractor pay</div>
          <div className="module-metric-value">{fmtMoney(contractorPay)}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Employee pay</div>
          <div className="module-metric-value">{fmtMoney(employeePay)}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Grand total</div>
          <div className="module-metric-value">{fmtMoney(grandTotal)}</div>
        </div>
      </div>
    </section>
  );
}
