"use client";

import * as React from "react";
import PmIcon from "@/components/ui/icons";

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
    <div className="card revenue-totals">
      <div className="card__row__1">
        <div className="card__title_icon_wrap">
          <PmIcon name="budget" />
          <div className="card__title">
            <span className="card__title_kicker">Revenue</span>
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
            <div className="sum__label">Projects:</div>
            <span className="sum__value">{projectCount}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Tasks (in range):</div>
            <span className="sum__value">{taskCount}</span>
          </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Budget:</div>
            <span className="sum__value">{fmtMoney(totalBudget)}</span>
          </div>
          <div className="sum__op">−</div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Cost:</div>
            <span className="sum__value sum__value--muted">
              {fmtMoney(totalCost)}
            </span>
          </div>
          <div className="sum__op">=</div>
        </div>

        <div className="sum sum--total">
          <div className="sum__stack">
            <div className="sum__label">Profit:</div>
            <span className="sum__value">
              {fmtMoney(totalProfit)}{" "}
              <span className="muted">({marginPct.toFixed(1)}%)</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
