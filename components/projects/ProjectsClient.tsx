"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import ProjectFilters, { type StartKey } from "@/components/projects/ProjectFilters";
import ProjectsList from "@/components/projects/ProjectsList";
import type { Project } from "@/lib/projects/types";
import CreateProjectInline from "@/components/projects/CreateProjectInline";
import Icon from "@/components/ui/icons";
import { ToolbarLeftInline } from "../toolbar/left/ToolbarLeftInline";

type Option = { id: string; label: string };

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function inStartRange(startDate: string | null | undefined, key: StartKey) {
  if (key === "all") return true;
  if (!startDate) return false;

  const s = String(startDate).slice(0, 10);
  const now = new Date();

  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const thisYearStart = new Date(now.getFullYear(), 0, 1);
  const nextYearStart = new Date(now.getFullYear() + 1, 0, 1);

  if (key === "this_month") return s >= ymd(thisMonthStart) && s < ymd(nextMonthStart);
  if (key === "last_month") return s >= ymd(lastMonthStart) && s < ymd(thisMonthStart);
  if (key === "this_year") return s >= ymd(thisYearStart) && s < ymd(nextYearStart);

  return true;
}

function toBudgetKey(v: unknown): string {
  // budgets are now numeric (often serialized as string by Supabase)
  if (v == null) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  const s = String(v).trim();
  if (!s) return "";
  // keep stable numeric string
  const n = Number(s);
  return Number.isFinite(n) ? String(n) : "";
}

type Props = {
  projects: Project[];
  companyOptions: Option[];
  serviceOptions: Option[];
  teamMemberOptions: Option[];
};

export default function ProjectsClient({
  projects: initialProjects,
  companyOptions,
  serviceOptions,
  teamMemberOptions,
}: Props) {
  const [projects, setProjects] = React.useState<Project[]>(initialProjects);

  React.useEffect(() => setProjects(initialProjects), [initialProjects]);

  // Filters
  const [budgetVal, setBudgetVal] = React.useState("all");
  const [serviceId, setServiceId] = React.useState("all");
  const [startKey, setStartKey] = React.useState<StartKey>("all");
  const [teamMemberId, setTeamMemberId] = React.useState("all");

  const budgetOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of projects ?? []) {
      const key = toBudgetKey((p as any).budget);
      if (key) set.add(key);
    }
    // numeric sort (stable)
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [projects]);

  function clearFilters() {
    setBudgetVal("all");
    setServiceId("all");
    setStartKey("all");
    setTeamMemberId("all");
  }

  const filtered = React.useMemo(() => {
    let list = [...(projects ?? [])];

    if (budgetVal !== "all") {
      list = list.filter((p) => toBudgetKey((p as any).budget) === String(budgetVal));
    }

    if (serviceId !== "all") {
      list = list.filter(
        (p) => String(p.service_category_id ?? "") === String(serviceId)
      );
    }

    if (startKey !== "all") {
      list = list.filter((p) => inStartRange(p.start_date ?? null, startKey));
    }

    if (teamMemberId !== "all") {
      list = list.filter((p) =>
        (p.team_user_ids ?? []).some((uid) => String(uid) === String(teamMemberId))
      );
    }

    return list;
  }, [projects, budgetVal, serviceId, startKey, teamMemberId]);

  // State for the create panel
  const [createPanelOpen, setCreatePanelOpen] = React.useState(false);

  // Memoize the toolbar content (filters + new button) to avoid unnecessary re-injections
  const toolbarContent = React.useMemo(
    () => (
      <>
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
        <button
          type="button"
          className="new-toggle-btn"
          onClick={() => setCreatePanelOpen(true)}
          aria-label="New project"
        >
          <Icon name="plus" />
        </button>
      </>
    ),
    [
      budgetVal,
      budgetOptions,
      serviceId,
      serviceOptions,
      startKey,
      teamMemberId,
      teamMemberOptions,
    ]
  );

  return (
    <>
      {/* Inject filters + new button into the toolbar */}
      <ToolbarLeftInline>{toolbarContent}</ToolbarLeftInline>

      {/* Create panel modal/overlay */}
      {createPanelOpen && (
        <CreateProjectInline
          companyOptions={companyOptions}
          serviceCategoryOptions={serviceOptions}
          onCreated={(created) => {
            setProjects((prev) => [created, ...prev]);
            setCreatePanelOpen(false);
          }}
          onClose={() => setCreatePanelOpen(false)}
        />
      )}

      <div className="page-grid" data-entity="project">
        {/* MAIN */}
        <div className="page-main">

          {/* READ-ONLY archive: no onPatchProject */}
          <ProjectsList projects={filtered} />
        </div>

        {/* SIDE (read-only details) */}
        <aside className="page-side" id="projects-rail">
          <div className="muted">Select a project to view details.</div>
        </aside>
      </div>
    </>
  );
}