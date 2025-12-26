"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import type { TeamMember } from "@/lib/team/types";
import ContractorPayrollCard from "@/components/payroll/ContractorPayrollCard";
import EmployeePayrollCard from "@/components/payroll/EmployeePayrollCard";
import type { PayrollTaskRow, RangeKey } from "@/lib/payroll/types";
import PayrollFilters from "@/components/payroll/PayrollFilters";
import type { PmFilterOption } from "@/components/filters/PmFilter";

/* -----------------------------
   Date range engine (WP parity)
----------------------------- */

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}


function today0() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function ymdFromDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return Number(`${y}${m}${d}`);
}

function formatMMDD(date: Date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function getRangeBounds(key: RangeKey) {
  const now = today0();
  if (!key || key === "all") return null;

  let start: Date | null = null;
  let end: Date | null = null;

  if (key === "this_month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (key === "last_month") {
    const y = now.getFullYear();
    const m = now.getMonth();
    const pm = m === 0 ? 11 : m - 1;
    const py = m === 0 ? y - 1 : y;
    start = new Date(py, pm, 1);
    end = new Date(py, pm + 1, 0);
  } else if (key === "this_period" || key === "last_period") {
    // Pay period Friday -> Thursday
    const weekday = now.getDay();
    const daysSinceFriday = (weekday + 2) % 7; // Fri => 0

    const currStart = addDays(now, -daysSinceFriday);
    const currEnd = addDays(currStart, 6);

    if (key === "this_period") {
      start = currStart;
      end = currEnd;
    } else {
      start = addDays(currStart, -7);
      end = addDays(currEnd, -7);
    }
  }

  if (!start || !end) return null;

  return {
    min: ymdFromDate(start),
    max: ymdFromDate(end),
    start,
    end,
  };
}

function rangeLabel(key: RangeKey) {
  const b = getRangeBounds(key);
  if (!b) return "All time";
  return `${formatMMDD(b.start)} – ${formatMMDD(b.end)}`;
}

function ymdFromTaskDate(task: PayrollTaskRow) {
  if (!task.date_completed) return null;
  return Number(task.date_completed.replaceAll("-", "")); // YYYYMMDD
}

function uniqRoleKeys(members: TeamMember[]) {
  const set = new Set<string>();
  for (const m of members) {
    const r = (m.role_name ?? "").trim().toLowerCase();
    if (r) set.add(r);
  }
  return Array.from(set.values()).sort();
}

type Props = {
  members: TeamMember[];
  tasks: PayrollTaskRow[];
};

export default function PayrollClient({ members, tasks }: Props) {
  const [rangeKey, setRangeKey] = React.useState<RangeKey>("all");
  const [roleKey, setRoleKey] = React.useState<string>("all"); // "all" or role_name lower
  const [userKey, setUserKey] = React.useState<string>("all"); // "all" or auth_user_id

  const bounds = React.useMemo(() => getRangeBounds(rangeKey), [rangeKey]);

  // tasks grouped by auth id, filtered by date range
  const tasksByAuth = React.useMemo(() => {
    const map = new Map<string, PayrollTaskRow[]>();

    for (const t of tasks) {
      const auth = t.completed_by_user_id;
      if (!auth) continue;

      if (bounds) {
        const ymd = ymdFromTaskDate(t);
        if (!ymd || ymd < bounds.min || ymd > bounds.max) continue;
      }

      const arr = map.get(auth) ?? [];
      arr.push(t);
      map.set(auth, arr);
    }

    return map;
  }, [tasks, bounds]);

  const roleKeys = React.useMemo(() => uniqRoleKeys(members), [members]);

  const filteredMembers = React.useMemo(() => {
    return members.filter((m) => {
      const role = (m.role_name ?? "").toLowerCase();
      const auth = m.auth_user_id ?? "";

      const roleOk = roleKey === "all" || roleKey === role;
      const userOk = userKey === "all" || userKey === auth;

      return roleOk && userOk;
    });
  }, [members, roleKey, userKey]);

  function clearAll() {
    setRangeKey("all");
    setRoleKey("all");
    setUserKey("all");
  }

const rangeOptions = React.useMemo((): PmFilterOption<RangeKey>[] => {
  return [
    { value: "all", label: "All time" },
    { value: "this_period", label: "This period" },
    { value: "last_period", label: "Last period" },
    { value: "this_month", label: "This month" },
    { value: "last_month", label: "Last month" },
  ];
}, []);


const roleOptions = React.useMemo((): PmFilterOption<string>[] => {
  return [
    { value: "all", label: "All" },
    ...roleKeys.map((r) => ({
      value: r,                 // still lowercase internally
      label: titleCase(r),       // Capitalized for display
    })),
  ];
}, [roleKeys]);


  const userOptions = React.useMemo((): PmFilterOption<string>[] => {
    const opts = members
      .filter((m) => m.auth_user_id)
      .slice()
      .sort((a, b) => (a.display_name ?? "").localeCompare(b.display_name ?? ""))
      .map((m) => ({
        value: String(m.auth_user_id),
        label: m.display_name ?? "Team member",
      }));

    return [{ value: "all", label: "All" }, ...opts];
  }, [members]);

  const currentRangeLabel = React.useMemo(() => rangeLabel(rangeKey), [rangeKey]);

return (
  <div className="page-grid" data-entity="payroll">
    {/* MAIN */}
    <div className="page-main">
      <PageIntro
        entity="base"
        left={
          <PayrollFilters
            rangeKey={rangeKey}
            onRangeChange={setRangeKey}
            rangeOptions={rangeOptions}
            roleKey={roleKey}
            onRoleChange={setRoleKey}
            roleOptions={roleOptions}
            userKey={userKey}
            onUserChange={setUserKey}
            userOptions={userOptions}
            onClear={clearAll}
          />
        }
        showNewButton={false}
      />

      <div className="card-grid">
        {filteredMembers.map((m) => {
          const role = (m.role_name ?? "").toLowerCase();
          const memberTasks = m.auth_user_id
            ? tasksByAuth.get(m.auth_user_id) ?? []
            : [];

          if (role === "contractor") {
            return (
              <div key={m.id} className="card-wrap">
                <ContractorPayrollCard
                  member={m}
                  tasks={memberTasks}
                  rangeLabel={currentRangeLabel}
                />
              </div>
            );
          }

          const annual = Number(m.salary ?? 0);
          let salaryPay = annual;

          if (rangeKey === "this_period" || rangeKey === "last_period") {
            salaryPay = annual / 24;
          } else if (rangeKey === "this_month" || rangeKey === "last_month") {
            salaryPay = annual / 12;
          }

          const revSharePay = 0;

          return (
            <div key={m.id} className="card-wrap">
              <EmployeePayrollCard
                member={m}
                rangeLabel={currentRangeLabel}
                salaryPay={salaryPay}
                revSharePay={revSharePay}
              />
            </div>
          );
        })}
      </div>
    </div>

    {/* SIDE (future payroll rail) */}
    <aside className="page-side" id="payroll-rail">
      <div className="muted">
        Select a team member to view payroll details.
      </div>
    </aside>
  </div>
);
}
