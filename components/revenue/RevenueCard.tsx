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

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function fmtDateMDY(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("en-US");
}

/**
 * Project budget is now numeric in DB.
 * Keep this tolerant because Supabase "numeric" often arrives as string in JS.
 */
function toBudgetNumber(v: unknown): number {
  if (v == null) return 0;
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return 0;
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }
  const n = Number(v as any);
  return Number.isFinite(n) ? n : 0;
}

/** Project cycle label (simple + stable) */
function projectCycleLabel(startDate: string | null) {
  if (!startDate) return "—";
  const d = new Date(`${startDate}T00:00:00`);
  const day = d.getDate();
  return `Monthly on day ${day}`;
}

/** Task TYPE (category) */
function taskTypeLabel(t: RevenueTaskRow) {
  return t.task_types?.name ?? "";
}

/** Task DISPLAY (best available “name”) */
function taskDisplayLabel(t: RevenueTaskRow) {
  return t.task_type_custom?.trim() || t.task_types?.name || "(Untitled task)";
}

function laborHours(t: RevenueTaskRow) {
  return toInt(t.time_hour) + toInt(t.time_minute) / 60;
}

function taskLaborCost(t: RevenueTaskRow) {
  const wage = toNum(t.completed_by_profile?.wage ?? 0);
  return laborHours(t) * wage;
}

function taskPartsCost(t: RevenueTaskRow) {
  return toNum(t.task_types?.parts_cost ?? 0);
}

function taskCost(t: RevenueTaskRow) {
  const qty = toNum(t.quantity ?? 1) || 1;
  const labor = taskLaborCost(t);
  const parts = taskPartsCost(t);
  return (labor + parts) * qty;
}

export default function RevenueCard({
  project,
  rangeLabel,
  tasksInRange,
}: {
  project: RevenueProjectRow;
  rangeLabel: string;
  tasksInRange: RevenueTaskRow[];
}) {
  const budget = toBudgetNumber((project as any).budget);

  const cost = tasksInRange.reduce((sum, t) => sum + taskCost(t), 0);
  const profit = budget - cost;
  const marginPct = budget > 0 ? (profit / budget) * 100 : 0;

  const projName = project.display_name ?? "Project";
  const cycleLabel = projectCycleLabel(project.start_date ?? null);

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
      data-has-tasks={hasTasks ? "1" : "0"}
      data-open={isOpen ? "1" : "0"}
    >
      {/* Top row: title + caret */}
      <div className="card__row__1 card__row__1--toggle">
        <div className="card__title_icon_wrap">
          <PmIcon name="project" />
          <div className="card__title">
            <span className="card__title_kicker">Project</span>
            <span className="card__title_value">{projName}</span>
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
          <div className="revenue-task-grid revenue-task-grid--head">
            <div className="label bottom-white">Qty</div>
            <div className="label bottom-white">Task</div>
            <div className="label bottom-white">Type</div>
            <div className="label bottom-white">Completed</div>
            <div className="label bottom-white">Owner</div>
            <div className="label bottom-white">Cost</div>
            <div />
          </div>

          <div>
            {tasksInRange.map((t) => {
              const qty = t.quantity ?? 1;
              const ymd = (t.date_completed ?? "").replaceAll("-", "");

              return (
                <div
                  key={t.id}
                  className="revenue-task-grid revenue-task-grid--row"
                  data-post={t.id}
                  data-date={ymd}
                >
                  <div className="bottom-white">{qty}</div>
                  <div className="bottom-white">{taskDisplayLabel(t)}</div>
                  <div className="bottom-white">{taskTypeLabel(t) || "--"}</div>
                  <div className="bottom-white">
                    {fmtDateMDY(t.date_completed)}
                  </div>
                  <div className="bottom-white">
                    {t.completed_by_profile?.display_name ?? "--"}
                  </div>
                  <div className="bottom-white">{fmtMoney(taskCost(t))}</div>
                  <div />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Bottom row: summary (always visible) */}
      <div className="data-label-row-1">
        <div />
        <div />

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Project cycle:</div>
            <span className="sum__value">{cycleLabel}</span>
          </div>
          <div className="sum__op"> </div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Date range:</div>
            <span className="sum__value">{rangeLabel}</span>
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
              {fmtMoney(cost)}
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
