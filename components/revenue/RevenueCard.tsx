"use client";

import * as React from "react";
import PmIcon from "@/components/ui/icons";
import type { RevenueProjectRow, RevenueTaskRow } from "@/lib/revenue/types";

function toInt(val: string | null) {
  const n = parseInt(String(val ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}

function toNum(val: unknown) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function parseBudgetText(budget: string | null) {
  if (!budget) return 0;
  const n = parseFloat(String(budget).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function fmtMD(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function taskTypeLabel(t: RevenueTaskRow) {
  return t.task_types?.name ?? t.task_type_custom ?? "";
}

function laborHours(t: RevenueTaskRow) {
  return toInt(t.time_hour) + toInt(t.time_minute) / 60;
}

function taskCost(t: RevenueTaskRow) {
  const qty = toNum(t.quantity ?? 1) || 1;
  const wage = toNum(t.completed_by_profile?.wage ?? 0);
  const parts = toNum(t.task_types?.parts_cost ?? 0);

  const labor = laborHours(t) * wage;
  return (labor + parts) * qty;
}

export default function RevenueCard({
  project,
  rangeLabel,
  billingLabel,
  tasksInRange,
}: {
  project: RevenueProjectRow;
  rangeLabel: string;
  billingLabel: string;
  tasksInRange: RevenueTaskRow[];
}) {
  const budget = parseBudgetText(project.budget);

  const totalCost = tasksInRange.reduce((sum, t) => sum + taskCost(t), 0);
  const profit = budget - totalCost;
  const marginPct = budget > 0 ? (profit / budget) * 100 : 0;

  const hasTasks = tasksInRange.length > 0;
  const [isOpen, setIsOpen] = React.useState(false);

  function toggle() {
    if (!hasTasks) return;
    setIsOpen((v) => !v);
  }

  return (
    <div
      className="card inline-editor revenue-card"
      data-entity="project"
      data-post={project.id}
      data-service={project.service_categories?.id ?? ""}
      data-start-date={project.start_date ?? ""}
      data-budget={project.budget ?? ""}
      data-has-tasks={hasTasks ? "1" : "0"}
      data-open={isOpen ? "1" : "0"}
    >
      {/* Top row: title + caret (only row visible besides summary by default) */}
      <div className="card__row__1 card__row__1--toggle">
        <div className="card__title_icon_wrap">
          <PmIcon name="project" />
          <div className="card__title">
            <span className="card__title_kicker">Project</span>
            <span className="card__title_value">
              {project.display_name ?? "Project"}
            </span>
          </div>
        </div>

        <button
          type="button"
          className={`caret-btn ${hasTasks ? "" : "is-disabled"} ${
            isOpen ? "is-open" : ""
          }`}
          onClick={toggle}
          aria-expanded={hasTasks ? isOpen : false}
          aria-disabled={!hasTasks}
          title={hasTasks ? (isOpen ? "Hide tasks" : "Show tasks") : "No tasks"}
        >
          <PmIcon name="caret" />
        </button>
      </div>

      {/* Tasks (collapsed by default) */}
      {hasTasks && isOpen ? (
        <div className="collapse">
          <div className="data-label-row-1">
            <div className="label bottom-white">Qty</div>
            <div className="label bottom-white">Task</div>
            <div className="label bottom-white">Completed</div>
            <div className="label bottom-white">Hours</div>
            <div className="label bottom-white">Minutes</div>
            <div className="label bottom-white">Completed by</div>
          </div>

          <div>
            {tasksInRange.map((t) => (
              <div
                key={t.id}
                className="data-row-1"
                data-qty={t.quantity ?? 1}
                data-type={taskTypeLabel(t)}
                data-hours={toInt(t.time_hour)}
                data-minutes={toInt(t.time_minute)}
                data-wage={toNum(t.completed_by_profile?.wage ?? 0)}
                data-completed={t.date_completed ?? ""}
                data-date={(t.date_completed ?? "").replaceAll("-", "")}
              >
                <div className="bottom-white">{t.quantity ?? ""}</div>
                <div className="bottom-white">{taskTypeLabel(t)}</div>
                <div className="bottom-white">{fmtMD(t.date_completed)}</div>
                <div className="bottom-white">{toInt(t.time_hour)}</div>
                <div className="bottom-white">{toInt(t.time_minute)}</div>
                <div className="bottom-white">
                  {t.completed_by_profile?.display_name ?? "—"}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Bottom row: summary (always visible) */}
      <div className="data-label-row-1" data-budget={String(budget)}>
        <div />
        <div />

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Billing cycle:</div>
            <span className="sum__value">{billingLabel}</span>
            <span className="muted" style={{ marginTop: 2 }}>
              {rangeLabel}
            </span>
          </div>
          <div className="sum__op"> </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Budget:</div>
            <span className="sum__value">{fmtMoney(budget)}</span>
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
              {fmtMoney(profit)}{" "}
              <span className="muted">({marginPct.toFixed(1)}%)</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
