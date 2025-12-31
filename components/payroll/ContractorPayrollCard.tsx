"use client";

import * as React from "react";
import type { TeamMember } from "@/lib/team/types";
import type { PayrollTaskRow } from "@/lib/payroll/types";
import PmIcon from "@/components/ui/icons";

function toInt(val: string | null) {
  const n = parseInt(String(val ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}

function minutesTotal(t: PayrollTaskRow) {
  return toInt(t.time_hour) * 60 + toInt(t.time_minute);
}

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function fmtRate(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function fmtHM(totalMins: number) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h} hrs ${m} mins`;
}

function fmtDateMDY(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("en-US");
}

/** Type label (if you ever want a separate column) */
function taskTypeLabel(t: PayrollTaskRow) {
  return t.task_types?.name?.trim() || t.task_type_custom?.trim() || "";
}

/** Best “task title” */
function taskDisplayLabel(t: PayrollTaskRow) {
  return (
    t.task_type_custom?.trim() ||
    t.task_types?.name?.trim() ||
    t.name?.trim() ||
    "(Untitled task)"
  );
}

export default function ContractorPayrollCard({
  member,
  tasks,
  rangeLabel,
}: {
  member: TeamMember;
  tasks: PayrollTaskRow[];
  rangeLabel: string;
}) {
  const wage = Number(member.wage ?? 0);
  const totalMins = tasks.reduce((sum, t) => sum + minutesTotal(t), 0);
  const totalPay = (totalMins / 60) * wage;

  const hasTasks = tasks.length > 0;
  const [isOpen, setIsOpen] = React.useState(false);

  function toggle() {
    if (!hasTasks) return;
    setIsOpen((v) => !v);
  }

  return (
    <div
      className="card inline-editor payroll-card contractor"
      data-user={member.auth_user_id ?? ""}
      data-wage={member.wage ?? ""}
      data-role={(member.role_name ?? "").toLowerCase()}
      data-has-tasks={hasTasks ? "1" : "0"}
      data-open={isOpen ? "1" : "0"}
    >
      {/* Top row: title + caret */}
      <div className="card__row__1 card__row__1--toggle">
        <div className="card__title_icon_wrap">
          <PmIcon name="team" />
          <div className="card__title">
            <span className="card__title_kicker">Team</span>
            <span className="card__title_value">
              {member.display_name ?? "Team member"}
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
            <div className="label bottom-white">Project</div>
            <div className="label bottom-white">Completed</div>
            <div className="label bottom-white">Time</div>
            <div />
            <div />
          </div>

          <div>
            {tasks.map((t) => {
              const mins = minutesTotal(t);
              const qty = t.quantity ?? 1;

              return (
                <div
                  key={t.id}
                  className="data-row-1"
                  data-owner={member.auth_user_id ?? ""}
                  data-post={t.id}
                  data-task-hours={toInt(t.time_hour)}
                  data-task-minutes={toInt(t.time_minute)}
                  data-date={(t.date_completed ?? "").replaceAll("-", "")}
                >
                  <div className="bottom-white">{qty}</div>

                  <div className="bottom-white">
                    {taskDisplayLabel(t)}
                    {/* If you want a subtle type hint under it, uncomment:
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {taskTypeLabel(t) || ""}
                    </div>
                    */}
                  </div>

                  <div className="bottom-white">
                    {t.projects?.display_name ?? "--"}
                  </div>

                  <div className="bottom-white">{fmtDateMDY(t.date_completed)}</div>

                  <div className="time-total bottom-white">
                    <span data-task-minutes-total={mins}>{fmtHM(mins)}</span>
                  </div>

                  <div />
                  <div />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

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
            <div className="sum__label">Time:</div>
            <span className="sum__value sum__value--muted">{fmtHM(totalMins)}</span>
          </div>
          <div className="sum__op">X</div>
        </div>

        <div className="sum">
          <div className="sum__stack">
            <div className="sum__label">Rate:</div>
            <span className="sum__value">{fmtRate(wage)}/hr</span>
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
