"use client";

import * as React from "react";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ProjectFilters, { type StartKey } from "@/components/projects/ProjectFilters";
import ProjectsList from "@/components/projects/ProjectsList";
import type { Project } from "@/lib/projects/types";


type Option = { id: string; label: string };

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function inStartRange(startDate: string | null | undefined, key: StartKey) {
  if (key === "all") return true;
  if (!startDate) return false;

  const s = String(startDate).slice(0, 10); // YYYY-MM-DD
  const now = new Date();

  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const thisYearStart = new Date(now.getFullYear(), 0, 1);
  const nextYearStart = new Date(now.getFullYear() + 1, 0, 1);

  const sISO = s; // compare as date strings safely in YYYY-MM-DD

  if (key === "upcoming") return sISO >= ymd(now);
  if (key === "this_month") return sISO >= ymd(thisMonthStart) && sISO < ymd(nextMonthStart);
  if (key === "last_month") return sISO >= ymd(lastMonthStart) && sISO < ymd(thisMonthStart);
  if (key === "this_year") return sISO >= ymd(thisYearStart) && sISO < ymd(nextYearStart);

  return true;
}

type Props = {
  projects: Project[];
  serviceOptions: Option[];
  teamMemberOptions: Option[];
};

export default function ProjectsClient({ projects, serviceOptions, teamMemberOptions }: Props) {
  const [budgetVal, setBudgetVal] = React.useState("all");
  const [serviceId, setServiceId] = React.useState("all");
  const [startKey, setStartKey] = React.useState<StartKey>("all");
  const [teamMemberId, setTeamMemberId] = React.useState("all");

  const budgetOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of projects ?? []) {
      const b = (p.budget ?? "").trim();
      if (b) set.add(b);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  function clearFilters() {
    setBudgetVal("all");
    setServiceId("all");
    setStartKey("all");
    setTeamMemberId("all");
  }

  const filtered = React.useMemo(() => {
    let list = [...(projects ?? [])];

    // Budget
    if (budgetVal !== "all") {
      list = list.filter((p) => String(p.budget ?? "") === String(budgetVal));
    }

    // Service/department
    if (serviceId !== "all") {
      list = list.filter((p) => String(p.service_category_id ?? "") === String(serviceId));
    }

    // Start date
    if (startKey !== "all") {
      list = list.filter((p) => inStartRange(p.start_date ?? null, startKey));
    }

    // Team member associated
    if (teamMemberId !== "all") {
      list = list.filter((p) => (p.team_user_ids ?? []).some((uid) => String(uid) === String(teamMemberId)));
    }

    return list;
  }, [projects, budgetVal, serviceId, startKey, teamMemberId]);

  return (
    <>
      <ArchiveIntro
        entity="project"
        title="Projects"
        center={
          <ProjectFilters
            budgetVal={budgetVal}
            onBudgetChange={setBudgetVal}
            budgetOptions={budgetOptions}
            serviceId={serviceId}
            onServiceChange={setServiceId}
            serviceOptions={serviceOptions}
            startKey={startKey}
            onStartChange={setStartKey}
            teamMemberId={teamMemberId}
            onTeamMemberChange={setTeamMemberId}
            teamMemberOptions={teamMemberOptions}
            onClear={clearFilters}
          />
        }
      />

      <ProjectsList projects={filtered} />
    </>
  );
}
