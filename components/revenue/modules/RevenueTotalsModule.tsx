"use client";

import * as React from "react";

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

export default function RevenueTotalsModule({
  rangeLabel,
  projectCount,
  taskCount,
  totalBudget,
  totalCost,
  totalProfit,
}: {
  rangeLabel: string;
  projectCount: number;
  taskCount: number;
  totalBudget: number;
  totalCost: number;
  totalProfit: number;
}) {
  const marginPct = totalBudget > 0 ? (totalProfit / totalBudget) * 100 : 0;

  return (
    <section className="module-card" data-entity="revenue">
      <div className="module-card__top">
        <div className="module-card__title">Revenue</div>
        <div className="module-card__kicker">Totals</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Date range</div>
          <div className="module-metric-value">{rangeLabel}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Projects</div>
          <div className="module-metric-value">{projectCount}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Tasks (in range)</div>
          <div className="module-metric-value">{taskCount}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Budget</div>
          <div className="module-metric-value">{fmtMoney(totalBudget)}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Cost</div>
          <div className="module-metric-value muted">
            {fmtMoney(totalCost)}
          </div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Profit</div>
          <div className="module-metric-value">
            {fmtMoney(totalProfit)}{" "}
            <span className="muted">({marginPct.toFixed(1)}%)</span>
          </div>
        </div>
      </div>
    </section>
  );
}
