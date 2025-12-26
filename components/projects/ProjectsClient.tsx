"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import ProjectFilters, {
  type StartKey,
} from "@/components/projects/ProjectFilters";
import ProjectsList from "@/components/projects/ProjectsList";
import type { Project } from "@/lib/projects/types";
import { patchProject } from "@/lib/projects/actions";
import CreateProjectInline from "@/components/projects/CreateProjectInline";
import InlineProjectCard from "@/components/projects/InlineProjectCard";
import Icon from "@/components/ui/icons";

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
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => setProjects(initialProjects), [initialProjects]);

  // Filters
  const [budgetVal, setBudgetVal] = React.useState("all");
  const [serviceId, setServiceId] = React.useState("all");
  const [startKey, setStartKey] = React.useState<StartKey>("all");
  const [teamMemberId, setTeamMemberId] = React.useState("all");

  // selection
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialProjects?.[0]?.id ?? null
  );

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

    if (budgetVal !== "all") {
      list = list.filter((p) => String(p.budget ?? "") === String(budgetVal));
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
        (p.team_user_ids ?? []).some(
          (uid) => String(uid) === String(teamMemberId)
        )
      );
    }

    return list;
  }, [projects, budgetVal, serviceId, startKey, teamMemberId]);

  // keep selection valid under filters
  React.useEffect(() => {
    setSelectedId((prev) => {
      if (!filtered.length) return null;
      if (!prev) return filtered[0].id;
      const stillThere = filtered.some((p) => p.id === prev);
      return stillThere ? prev : filtered[0].id;
    });
  }, [filtered]);

  const selectedProject = React.useMemo(() => {
    if (!selectedId) return null;
    return filtered.find((p) => p.id === selectedId) ?? null;
  }, [filtered, selectedId]);

  function onProjectSelect(p: Project) {
    setSelectedId(p.id);
  }

  function onPatchProject(projectId: string, patch: Partial<Project>) {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...patch } : p))
    );

    startTransition(async () => {
      const updated = await patchProject(projectId, patch);
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? updated : p))
      );
    });
  }

  return (
    <div
      className={`page-grid${isPending ? " is-saving" : ""}`}
      data-entity="project"
    >
      {/* MAIN */}
      <div className="page-main">
        <PageIntro
          entity="project"
          left={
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
          create={{
            icon: <Icon name="plus" />,
            ariaLabel: "New project",
            panel: ({ close }) => (
              <CreateProjectInline
                companyOptions={companyOptions}
                serviceCategoryOptions={serviceOptions}
                onCreated={(created) => {
                  setProjects((prev) => [created, ...prev]);
                  setSelectedId(created.id);
                  close();
                }}
                onClose={close}
              />
            ),
          }}
        />

        <ProjectsList
          projects={filtered}
          onPatchProject={onPatchProject}
        />
      </div>

      {/* SIDE (data only) */}
      <aside className="page-side" id="projects-rail">
        {selectedProject ? (
          <InlineProjectCard
            project={selectedProject}
            companyOptions={companyOptions}
            serviceCategoryOptions={serviceOptions}
            mode="edit"
            onPatchProject={onPatchProject}
          />
        ) : (
          <div className="muted">Select a project to view details.</div>
        )}
      </aside>
    </div>
  );
}
