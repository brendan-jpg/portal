// components/revenue/RevenueClient.tsx
"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import RevenueFilters from "@/components/revenue/RevenueFilters";
import RevenueCard from "@/components/revenue/RevenueCard";
import type { RevenueProjectRow } from "@/lib/revenue/types";

type RangeKey = "all" | "this_year" | "last_year" | "this_month" | "last_month";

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

function parseYmdToInt(dateStr: string | null) {
  if (!dateStr) return null;
  if (/^\d{8}$/.test(dateStr)) return Number(dateStr);
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return Number(dateStr.replace(/-/g, ""));
  return null;
}

function formatMD(date: Date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function rangeBounds(key: RangeKey) {
  const now = today0();
  let start: Date | null = null;
  let end: Date | null = null;

  switch (key) {
    case "this_year":
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31);
      break;

    case "last_year": {
      const y = now.getFullYear() - 1;
      start = new Date(y, 0, 1);
      end = new Date(y, 11, 31);
      break;
    }

    case "this_month":
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;

    case "last_month":
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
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

function getMonthBillingCycleLabel() {
  const now = today0();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return `${formatMD(start)} - ${formatMD(end)}`;
}

export default function RevenueClient({ projects }: { projects: RevenueProjectRow[] }) {
  const [rangeKey, setRangeKey] = React.useState<RangeKey>("all");
  const [serviceId, setServiceId] = React.useState<string>("all");
  const [budgetVal, setBudgetVal] = React.useState<string>("all");

  const bounds = React.useMemo(() => rangeBounds(rangeKey), [rangeKey]);
  const currentRangeLabel = React.useMemo(() => rangeLabel(rangeKey), [rangeKey]);
  const billingLabel = React.useMemo(() => getMonthBillingCycleLabel(), []);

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

  const filteredProjects = React.useMemo(() => {
    return projects.filter((p) => {
      // DATE filter (project start_date)
      if (bounds) {
        const ymd = parseYmdToInt(p.start_date);
        if (!ymd) return false;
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

  function tasksInRangeForProject(p: RevenueProjectRow) {
    const tasks = Array.isArray(p.tasks) ? p.tasks : [];
    if (!bounds) return tasks;

    return tasks.filter((t) => {
      const ymd = parseYmdToInt(t.date_completed);
      if (!ymd) return false;
      return ymd >= bounds.min && ymd <= bounds.max;
    });
  }

  function clearAll() {
    setRangeKey("all");
    setServiceId("all");
    setBudgetVal("all");
  }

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
                billingLabel={billingLabel}
                tasksInRange={tasksInRangeForProject(p)}
              />
            </div>
          ))
        ) : (
          <div className="muted">
            No projects match the current filters.
          </div>
        )}
      </div>
    </div>

    {/* SIDE (future revenue rail) */}
    <aside className="page-side" id="revenue-rail">
      <div className="muted">
        Select a project to view revenue details.
      </div>
    </aside>
  </div>
);
}
