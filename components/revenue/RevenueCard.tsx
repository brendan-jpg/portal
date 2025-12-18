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
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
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

  return (
    <div
      className="pm-card pm-inline-editor pm-revenue-card"
      data-entity="project"
      data-post={project.id}
      data-service={project.service_categories?.id ?? ""}
      data-start-date={project.start_date ?? ""}
      data-budget={project.budget ?? ""}
    >
      {/* Card title */}
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            <div className="pm-card__icon">
              <PmIcon name="project" className="pm-icon" />

              <div className="pm-card__title">
                <span className="pm-card__title_kicker">Project</span>
                <span className="pm-card__title_value">
                  {project.display_name ?? "Project"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Billing cycle pill (keep your existing class) */}
        <div className="pm-revenue-billing-cycle">
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontWeight: 700, textDecoration: "underline" }}>Billing cycle</div>
            <div style={{ fontWeight: 600 }}>{billingLabel}</div>
          </div>
        </div>
      </div>

      <div className="pm-label-row-2">
        <div className="pm-label">Qty</div>
        <div className="pm-label">Task</div>
        <div className="pm-label">Completed date</div>
        <div className="pm-label">Hours</div>
        <div className="pm-label">Minutes</div>
        <div className="pm-label">Completed by</div>
      </div>

      <div style={{ width: "var(--pm-width-100)" }}>
        {tasksInRange.length ? (
          tasksInRange.map((t) => (
            <div
              key={t.id}
              className="pm-task-card pm-label-row-2"
              data-qty={t.quantity ?? 1}
              data-type={taskTypeLabel(t)}
              data-hours={toInt(t.time_hour)}
              data-minutes={toInt(t.time_minute)}
              data-wage={toNum(t.completed_by_profile?.wage ?? 0)}
              data-completed={t.date_completed ?? ""}
            >
              <div>{t.quantity ?? ""}</div>
              <div>{taskTypeLabel(t)}</div>
              <div>{fmtMD(t.date_completed)}</div>
              <div>{toInt(t.time_hour)}</div>
              <div>{toInt(t.time_minute)}</div>
              <div>{t.completed_by_profile?.display_name ?? "—"}</div>
            </div>
          ))
        ) : (
          <div className="pm-muted" style={{ paddingTop: "var(--pm-gap-l)" }}>
            No completed tasks in this range.
          </div>
        )}
      </div>

      <div className="pm-margin-root" data-budget={String(budget)}>
        <div className="pm-field pm-total-field pm-vertical">
          <div className="pm-label">Budget</div>
          <span className="pm-margin-budget">{fmtMoney(budget)}</span>
        </div>

        <div className="pm-field pm-total-field pm-vertical">
          <div className="pm-label">Cost</div>
          <span className="pm-margin-total-cost">{fmtMoney(totalCost)}</span>
        </div>

        <div className="pm-field pm-total-field pm-vertical pm-bg-surface-elevated">
          <div className="pm-label">Margin</div>
          <span className="pm-margin-percent">{marginPct.toFixed(1)}%</span>
        </div>

        <div className="pm-field pm-total-field pm-vertical">
          <div className="pm-label">Profit</div>
          <span className="pm-margin-profit">{fmtMoney(profit)}</span>
        </div>
      </div>

      <div style={{ display: "none" }} className="pm-revenue-range-label">
        {rangeLabel}
      </div>
    </div>
  );
}
