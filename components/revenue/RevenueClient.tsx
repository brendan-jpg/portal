// components/revenue/RevenueClient.tsx
"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import RevenueFilters, { type RangeKey } from "@/components/revenue/RevenueFilters";
import RevenueCard from "@/components/revenue/RevenueCard";
import RevenueTotalsModule from "@/components/revenue/modules/RevenueTotalsModule";
import type { RevenueProjectRow, RevenueTaskRow } from "@/lib/revenue/types";

function today0() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function ymdInt(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return Number(`${y}${m}${d}`);
}

// Accept YYYY-MM-DD (date) and ISO timestamps that begin with YYYY-MM-DD, plus YYYYMMDD
function parseToYmdInt(dateStr: string | null) {
  if (!dateStr) return null;

  if (dateStr.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    return Number(dateStr.slice(0, 10).replace(/-/g, ""));
  }

  if (/^\d{8}$/.test(dateStr)) return Number(dateStr);

  return null;
}

function formatMD(date: Date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

// Rolling windows: last N days including today
function rangeBounds(key: RangeKey) {
  const end = today0(); // today @ midnight
  let start: Date | null = null;

  switch (key) {
    case "last_30":
      start = new Date(end);
      start.setDate(start.getDate() - 29);
      break;

    case "last_90":
      start = new Date(end);
      start.setDate(start.getDate() - 89);
      break;

    case "all":
    default:
      return null;
  }

  return {
    start,
    end,
    min: ymdInt(start),
    max: ymdInt(end),
  };
}

function rangeLabel(key: RangeKey) {
  const b = rangeBounds(key);
  if (!b) return "All time";
  return `${formatMD(b.start)} – ${formatMD(b.end)}`;
}

function parseBudgetText(budget: string | null) {
  if (!budget) return 0;
  const n = parseFloat(String(budget).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/* --- Match RevenueCard’s cost math exactly --- */
function toInt(val: string | null) {
  const n = parseInt(String(val ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}
function toNum(val: unknown) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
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

export default function RevenueClient({ projects }: { projects: RevenueProjectRow[] }) {
  const [rangeKey, setRangeKey] = React.useState<RangeKey>("all");
  const [serviceId, setServiceId] = React.useState<string>("all");
  const [budgetVal, setBudgetVal] = React.useState<string>("all");

  const bounds = React.useMemo(() => rangeBounds(rangeKey), [rangeKey]);
  const currentRangeLabel = React.useMemo(() => rangeLabel(rangeKey), [rangeKey]);

  const serviceOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      const id = p.service_categories?.id;
      const name = p.service_categories?.name ?? "";
      if (id) map.set(id, name || "Service");
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [projects]);

  const budgetOptions = React.useMemo(() => {
    const set = new Set<number>();
    for (const p of projects) {
      const n = parseBudgetText(p.budget);
      if (n > 0) set.add(n);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [projects]);

  // PRIMARY: filter projects by project.start_date (revenue window)
  const filteredProjects = React.useMemo(() => {
    return projects.filter((p) => {
      // DATE filter — project.start_date
      if (bounds) {
        const ymd = parseToYmdInt(p.start_date);
        if (!ymd) return false; // require start_date if filtering by date
        if (ymd < bounds.min || ymd > bounds.max) return false;
      }

      // SERVICE filter
      if (serviceId !== "all") {
        if ((p.service_categories?.id ?? "") !== serviceId) return false;
      }

      // BUDGET filter (exact match like WP)
      if (budgetVal !== "all") {
        const pBudget = parseBudgetText(p.budget);
        const want = parseFloat(String(budgetVal).replace(/[^\d.-]/g, "")) || 0;
        if (pBudget !== want) return false;
      }

      return true;
    });
  }, [projects, bounds, serviceId, budgetVal]);

  // SECONDARY: tasks completed in the same window (cost window),
  // scoped to the filtered (revenue) projects.
  function tasksCompletedInRangeForProject(p: RevenueProjectRow) {
    const tasks = Array.isArray(p.tasks) ? p.tasks : [];
    if (!bounds) return tasks;

    return tasks.filter((t) => {
      const ymd = parseToYmdInt(t.date_completed);
      if (!ymd) return false;
      return ymd >= bounds.min && ymd <= bounds.max;
    });
  }

  function clearAll() {
    setRangeKey("all");
    setServiceId("all");
    setBudgetVal("all");
  }

  const totals = React.useMemo(() => {
    const projectCount = filteredProjects.length;
    let taskCount = 0;

    let totalBudget = 0;
    let totalCost = 0;

    for (const p of filteredProjects) {
      totalBudget += parseBudgetText(p.budget);

      const tasks = tasksCompletedInRangeForProject(p);
      taskCount += tasks.length;

      totalCost += tasks.reduce((sum, t) => sum + taskCost(t), 0);
    }

    const totalProfit = totalBudget - totalCost;

    return {
      projectCount,
      taskCount,
      totalBudget,
      totalCost,
      totalProfit,
    };
  }, [filteredProjects, bounds]);

  return (
    <div className="page-grid" data-entity="revenue">
      {/* MAIN */}
      <div className="page-main">
        <PageIntro
          entity="project"
          showNewButton={false}
          left={
            <RevenueFilters
              rangeKey={rangeKey}
              onRangeChange={setRangeKey}
              serviceId={serviceId}
              onServiceChange={setServiceId}
              budgetVal={budgetVal}
              onBudgetChange={setBudgetVal}
              serviceOptions={serviceOptions}
              budgetOptions={budgetOptions}
              onClear={clearAll}
            />
          }
        />

        <div className="card-grid">
          {filteredProjects.length ? (
            filteredProjects.map((p) => (
              <div key={p.id} className="card-wrap">
                <RevenueCard
                  project={p}
                  rangeLabel={currentRangeLabel}
                  tasksInRange={tasksCompletedInRangeForProject(p)}
                />
              </div>
            ))
          ) : (
            <div className="muted">No projects match the current filters.</div>
          )}
        </div>
      </div>

      {/* SIDE (revenue rail totals) */}
      <aside className="page-side" id="revenue-rail">
        <RevenueTotalsModule
          rangeLabel={currentRangeLabel}
          projectCount={totals.projectCount}
          taskCount={totals.taskCount}
          totalBudget={totals.totalBudget}
          totalCost={totals.totalCost}
          totalProfit={totals.totalProfit}
        />
      </aside>
    </div>
  );
}
