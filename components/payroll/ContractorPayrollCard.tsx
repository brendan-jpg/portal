import Link from "next/link";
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
  // $17/hr (no cents)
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

function taskTypeLabel(t: PayrollTaskRow) {
  return t.task_types?.[0]?.name ?? t.task_type_custom ?? "";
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

  return (
    <div
      className="pm-card pm-inline-editor pm-contractor-card"
      data-user={member.auth_user_id ?? ""}
      data-wage={member.wage ?? ""}
      data-role={(member.role_name ?? "").toLowerCase()}
    >
      {/* Card title */}
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            <div className="pm-card__icon">
              <PmIcon name="team" className="pm-icon" />

              <div className="pm-card__title">
                <span className="pm-card__title_kicker">Team</span>
                <span className="pm-card__title_value">
                  {member.display_name ?? "Team member"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Labels row */}
      <div className="pm-data-label-row-1">
        <div className="pm-label bottom-white">Qty</div>
        <div className="pm-label bottom-white">Task</div>
        <div className="pm-label bottom-white">Project</div>
        <div className="pm-label bottom-white">Completed</div>
        <div className="pm-label bottom-white">Time</div>
        <div />
        <div />
      </div>

      {/* Task rows */}
      <div>
        {tasks.length ? (
          tasks.map((t) => {
            const mins = minutesTotal(t);

            return (
              <div
                key={t.id}
                className="pm-data-row-1"
                data-owner={member.auth_user_id ?? ""}
                data-post={t.id}
                data-task-hours={toInt(t.time_hour)}
                data-task-minutes={toInt(t.time_minute)}
                data-date={(t.date_completed ?? "").replaceAll("-", "")}
              >
                <div className="bottom-white">{t.quantity ?? ""}</div>
                <div className="bottom-white">{taskTypeLabel(t)}</div>

                {/* TODO: project join later */}
                <div className="bottom-white">--</div>

                <div className="bottom-white">{fmtDateMDY(t.date_completed)}</div>

                <div className="pm-time-total bottom-white">
                  <span data-task-minutes-total={mins}>{fmtHM(mins)}</span>
                </div>

                <div />
                <div />
              </div>
            );
          })
        ) : (
          <div className="pm-muted" style={{ paddingTop: "var(--pm-gap-l)" }}>
            No completed tasks in this range.
          </div>
        )}
      </div>

      {/* Summary band */}
      <div className="pm-data-label-row-1">
        <div />
        <div />
        <div />

        <div className="pm-date-range-display">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div className="pm-label">Date range:</div>
            <span className="pm-contractor-range">{rangeLabel}</span>
          </div>
          <div className="pm-sign" />
        </div>

        <div className="pm-contractor-time-summary">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div className="pm-label">Total time:</div>
            <span className="pm-contractor-time-value">{fmtHM(totalMins)}</span>
          </div>
          <div className="pm-sign" style={{ display: "flex" }}>
            <div style={{ fontWeight: 600, textAlign: "center" }}>X</div>
          </div>
        </div>

        <div className="pm-contractor-time-summary">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div className="pm-label">Rate:</div>
            <span>{fmtRate(wage)}/hr</span>
          </div>
          <div className="pm-sign" style={{ display: "flex" }}>
            <div style={{ fontWeight: 600, textAlign: "right" }}>=</div>
          </div>
        </div>

        <div className="pm-contractor-pay-summary">
          <div className="pm-label">Total pay:</div>
          <span className="pm-contractor-pay-value">{fmtMoney(totalPay)}</span>
        </div>
      </div>
    </div>
  );
}
