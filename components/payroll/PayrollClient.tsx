"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import type { TeamMember } from "@/lib/team/types";
import ContractorPayrollCard from "@/components/payroll/ContractorPayrollCard";
import EmployeePayrollCard from "@/components/payroll/EmployeePayrollCard";
import PayrollTotalsModule from "@/components/payroll/PayrollTotalsModule";
import type { PayrollTaskRow, RangeKey } from "@/lib/payroll/types";
import PayrollFilters from "@/components/payroll/PayrollFilters";
import type { PmFilterOption } from "@/components/filters/PmFilter";

/* -----------------------------
   Date utils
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

function ymdFromTaskDate(task: PayrollTaskRow) {
  if (!task.date_completed) return null;
  return Number(task.date_completed.replaceAll("-", "")); // YYYYMMDD
}

type Bounds = { min: number; max: number; start: Date; end: Date };

function boundsToLabel(b: Bounds | null) {
  if (!b) return "All time";
  return `${formatMMDD(b.start)} – ${formatMMDD(b.end)}`;
}

/* -----------------------------
   Pay period engines
----------------------------- */

/**
 * Contractors: weekly pay periods ending Friday (7-day window).
 * this_period => most recent Friday..(Friday-6)
 * last_period => previous Friday..(previous Friday-6)
 */
function contractorWeekBounds(key: RangeKey): Bounds | null {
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
    // Find most recent Friday (including today if Friday)
    const weekday = now.getDay(); // Sun=0 ... Fri=5
    const daysSinceFriday = (weekday + 2) % 7; // Fri => 0
    const thisFriday = addDays(now, -daysSinceFriday);

    const payEnd = key === "this_period" ? thisFriday : addDays(thisFriday, -7);
    const payStart = addDays(payEnd, -6);

    start = payStart;
    end = payEnd;
  }

  if (!start || !end) return null;
  return { min: ymdFromDate(start), max: ymdFromDate(end), start, end };
}

/**
 * Employees: semi-monthly pay periods ending on the 14th and 28th.
 * Define period end = most recent (14 or 28) that is <= today.
 * Period start = previous period end + 1 day.
 */
function employeeSemiMonthlyBounds(key: RangeKey): Bounds | null {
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
    const y = now.getFullYear();
    const m = now.getMonth();

    const d14 = new Date(y, m, 14);
    const d28 = new Date(y, m, 28);

    // pick most recent payday <= today
    let periodEnd =
      now >= d28 ? d28 : now >= d14 ? d14 : new Date(y, m - 1, 28);

    if (key === "last_period") {
      // step back one pay period
      periodEnd =
        periodEnd.getDate() === 28
          ? new Date(periodEnd.getFullYear(), periodEnd.getMonth(), 14)
          : new Date(periodEnd.getFullYear(), periodEnd.getMonth() - 1, 28);
    }

    const prevEnd =
      periodEnd.getDate() === 28
        ? new Date(periodEnd.getFullYear(), periodEnd.getMonth(), 14)
        : new Date(periodEnd.getFullYear(), periodEnd.getMonth() - 1, 28);

    start = addDays(prevEnd, 1);
    end = periodEnd;
  }

  if (!start || !end) return null;
  return { min: ymdFromDate(start), max: ymdFromDate(end), start, end };
}

function uniqRoleKeys(members: TeamMember[]) {
  const set = new Set<string>();
  for (const m of members) {
    const r = (m.role_name ?? "").trim().toLowerCase();
    if (r && r !== "client") set.add(r);
  }
  return Array.from(set.values()).sort();
}

function toInt(val: string | null) {
  const n = parseInt(String(val ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}

function minutesTotal(t: PayrollTaskRow) {
  return toInt(t.time_hour) * 60 + toInt(t.time_minute);
}

type Props = {
  members: TeamMember[];
  tasks: PayrollTaskRow[];
};

export default function PayrollClient({ members, tasks }: Props) {
  const [rangeKey, setRangeKey] = React.useState<RangeKey>("all");
  const [roleKey, setRoleKey] = React.useState<string>("all");
  const [userKey, setUserKey] = React.useState<string>("all");

  // Always exclude clients (even if query accidentally returns them)
  const nonClientMembers = React.useMemo(() => {
    return members.filter((m) => (m.role_name ?? "").toLowerCase() !== "client");
  }, [members]);

  const roleKeys = React.useMemo(() => uniqRoleKeys(nonClientMembers), [nonClientMembers]);

  const filteredMembers = React.useMemo(() => {
    return nonClientMembers.filter((m) => {
      const role = (m.role_name ?? "").toLowerCase();
      const auth = m.auth_user_id ?? "";

      const roleOk = roleKey === "all" || roleKey === role;
      const userOk = userKey === "all" || userKey === auth;

      return roleOk && userOk;
    });
  }, [nonClientMembers, roleKey, userKey]);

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
        value: r,
        label: titleCase(r),
      })),
    ];
  }, [roleKeys]);

  const userOptions = React.useMemo((): PmFilterOption<string>[] => {
    const opts = nonClientMembers
      .filter((m) => m.auth_user_id)
      .slice()
      .sort((a, b) => (a.display_name ?? "").localeCompare(b.display_name ?? ""))
      .map((m) => ({
        value: String(m.auth_user_id),
        label: m.display_name ?? "Team member",
      }));

    return [{ value: "all", label: "All" }, ...opts];
  }, [nonClientMembers]);

  function clearAll() {
    setRangeKey("all");
    setRoleKey("all");
    setUserKey("all");
  }

  function filterTasksForMember(m: TeamMember) {
    const role = (m.role_name ?? "").toLowerCase();
    const auth = m.auth_user_id ?? "";
    if (!auth) return [];

    const bounds =
      role === "contractor"
        ? contractorWeekBounds(rangeKey)
        : employeeSemiMonthlyBounds(rangeKey);

    return tasks.filter((t) => {
      if (t.completed_by_user_id !== auth) return false;

      if (!bounds) return true;
      const ymd = ymdFromTaskDate(t);
      if (!ymd) return false;

      return ymd >= bounds.min && ymd <= bounds.max;
    });
  }

  function labelForMember(m: TeamMember) {
    const role = (m.role_name ?? "").toLowerCase();
    const b =
      role === "contractor"
        ? contractorWeekBounds(rangeKey)
        : employeeSemiMonthlyBounds(rangeKey);

    return boundsToLabel(b);
  }

  function employeePeriodSalaryPay(annualSalary: number) {
    // Employees: 24 pay periods/year (14th + 28th)
    if (rangeKey === "this_period" || rangeKey === "last_period") return annualSalary / 24;

    // Keep month filters usable too
    if (rangeKey === "this_month" || rangeKey === "last_month") return annualSalary / 12;

    // "All time" isn't meaningful for salary pay; return 0 so the card doesn't lie
    return 0;
  }

  /* -----------------------------
     Totals (right rail)
  ----------------------------- */

  const totals = React.useMemo(() => {
    let contractorCount = 0;
    let employeeCount = 0;

    let totalMinutes = 0; // contractor minutes (based on tasks)
    let contractorPay = 0;
    let employeePay = 0;

    for (const m of filteredMembers) {
      const role = (m.role_name ?? "").toLowerCase();

      if (role === "contractor") {
        contractorCount += 1;

        const memberTasks = filterTasksForMember(m);
        const mins = memberTasks.reduce((sum, t) => sum + minutesTotal(t), 0);
        totalMinutes += mins;

        const wage = Number(m.wage ?? 0);
        contractorPay += (mins / 60) * wage;
      } else {
        employeeCount += 1;

        const annualSalary = Number(m.salary ?? 0);
        const periodSalaryPay = employeePeriodSalaryPay(annualSalary);
        const revSharePay = 0; // matches your current employee card logic
        employeePay += periodSalaryPay + revSharePay;
      }
    }

    // Pick a label that matches what your cards show for “the range”
    // If the view is only contractors OR only employees, use that engine for the label.
    // If it’s mixed, use a generic label from the selected rangeKey via contractor engine first.
    let rangeLabel = "All time";
    const hasContractors = contractorCount > 0;
    const hasEmployees = employeeCount > 0;

    if (rangeKey === "all") {
      rangeLabel = "All time";
    } else if (hasContractors && !hasEmployees) {
      rangeLabel = boundsToLabel(contractorWeekBounds(rangeKey));
    } else if (!hasContractors && hasEmployees) {
      rangeLabel = boundsToLabel(employeeSemiMonthlyBounds(rangeKey));
    } else {
      // mixed
      rangeLabel = boundsToLabel(contractorWeekBounds(rangeKey));
    }

    return {
      rangeLabel,
      contractorCount,
      employeeCount,
      totalMinutes,
      contractorPay,
      employeePay,
    };
  }, [filteredMembers, rangeKey, tasks]); // tasks included because we filter tasks inside

  return (
    <div className="page-grid" data-entity="payroll">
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
            const memberTasks = filterTasksForMember(m);
            const memberRangeLabel = labelForMember(m);

            if (role === "contractor") {
              return (
                <div key={m.id} className="card-wrap">
                  <ContractorPayrollCard
                    member={m}
                    tasks={memberTasks}
                    rangeLabel={memberRangeLabel}
                  />
                </div>
              );
            }

            const annualSalary = Number(m.salary ?? 0);
            const periodSalaryPay = employeePeriodSalaryPay(annualSalary);
            const revSharePay = 0; // ignore for now per your note

            return (
              <div key={m.id} className="card-wrap">
                <EmployeePayrollCard
                  member={m}
                  rangeLabel={memberRangeLabel}
                  annualSalary={annualSalary}
                  periodSalaryPay={periodSalaryPay}
                  revSharePay={revSharePay}
                />
              </div>
            );
          })}
        </div>
      </div>

      <aside className="page-side" id="payroll-rail">
        <PayrollTotalsModule
          rangeLabel={totals.rangeLabel}
          contractorCount={totals.contractorCount}
          employeeCount={totals.employeeCount}
          totalMinutes={totals.totalMinutes}
          contractorPay={totals.contractorPay}
          employeePay={totals.employeePay}
        />
      </aside>
    </div>
  );
}
