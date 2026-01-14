"use client";

import * as React from "react";
import TeamList from "@/components/team/TeamList";
import TeamFilters from "@/components/team/TeamFilters";
import CreateTeamInline from "@/components/team/CreateTeamInline";
import Icon from "@/components/ui/icons";
import { ToolbarLeftInline } from "@/components/toolbar/left/ToolbarLeftInline";

import type { TeamMember } from "@/lib/team/types";
import { patchTeamMember } from "@/lib/team/actions";

type Option = { id: string; label: string };

export default function TeamClient({
  team: initialTeam,
  departmentOptions,
  roleOptions,
  projectOptions,
}: {
  team: TeamMember[];
  departmentOptions: Option[];
  roleOptions: Option[];
  projectOptions: Option[];
}) {
  const [team, setTeam] = React.useState<TeamMember[]>(initialTeam);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => setTeam(initialTeam), [initialTeam]);

  // filters
  const [departmentId, setDepartmentId] = React.useState("all");
  const [roleId, setRoleId] = React.useState("all");
  const [projectId, setProjectId] = React.useState("all");

  // selection
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialTeam?.[0]?.id ?? null
  );

  // create panel
  const [createPanelOpen, setCreatePanelOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    let list = [...team];

    if (departmentId !== "all") {
      list = list.filter(
        (t) => String(t.department_id ?? "") === String(departmentId)
      );
    }

    if (roleId !== "all") {
      list = list.filter((t) => String(t.role_id ?? "") === String(roleId));
    }

    if (projectId !== "all") {
      list = list.filter((t) =>
        (t.project_ids ?? []).map(String).includes(String(projectId))
      );
    }

    return list;
  }, [team, departmentId, roleId, projectId]);

  // keep selection valid under filters/list changes
  React.useEffect(() => {
    setSelectedId((prev) => {
      if (!filtered.length) return null;
      if (!prev) return filtered[0].id;
      const stillThere = filtered.some((m) => m.id === prev);
      return stillThere ? prev : filtered[0].id;
    });
  }, [filtered]);

  const selectedMember = React.useMemo(() => {
    if (!selectedId) return null;
    return filtered.find((m) => m.id === selectedId) ?? null;
  }, [filtered, selectedId]);

  function clearFilters() {
    setDepartmentId("all");
    setRoleId("all");
    setProjectId("all");
  }

  function onMemberSelect(member: TeamMember) {
    setSelectedId(member.id);
  }

  function onPatchMember(profileId: string, patch: Partial<TeamMember>) {
    setTeam((prev) =>
      prev.map((m) => (m.id === profileId ? { ...m, ...patch } : m))
    );

    startTransition(async () => {
      try {
        const updated = await patchTeamMember(profileId, patch);
        setTeam((prev) => prev.map((m) => (m.id === profileId ? updated : m)));
      } catch (e) {
        console.error(e);
      }
    });
  }

  // Memoize the toolbar content (filters + new button)
  const toolbarContent = React.useMemo(
    () => (
      <>
        <TeamFilters
          departmentId={departmentId}
          onDepartmentChange={setDepartmentId}
          departmentOptions={departmentOptions}
          roleId={roleId}
          onRoleChange={setRoleId}
          roleOptions={roleOptions}
          projectId={projectId}
          onProjectChange={setProjectId}
          projectOptions={projectOptions}
          onClear={clearFilters}
        />
        <button
          type="button"
          className="new-toggle-btn"
          onClick={() => setCreatePanelOpen(true)}
          aria-label="New team member"
        >
          <Icon name="plus" />
        </button>
      </>
    ),
    [
      departmentId,
      departmentOptions,
      roleId,
      roleOptions,
      projectId,
      projectOptions,
    ]
  );

  return (
    <>
      {/* Inject filters + new button into the toolbar */}
      <ToolbarLeftInline>{toolbarContent}</ToolbarLeftInline>

      {/* Create panel modal/overlay */}
      {createPanelOpen && (
        <CreateTeamInline
          departmentOptions={departmentOptions as any}
          roleOptions={roleOptions as any}
          onCreated={(created) => {
            setTeam((prev) => [created, ...prev]);
            setSelectedId(created.id);
            setCreatePanelOpen(false);
          }}
          onClose={() => setCreatePanelOpen(false)}
        />
      )}

      <div
        className={`page-grid${isPending ? " is-saving" : ""}`}
        data-entity="base"
      >
        {/* MAIN */}
        <div className="page-main">
          <TeamList team={filtered} />
        </div>

        {/* SIDE (data only) */}
        <aside className="page-side" id="team-rail">
        </aside>
      </div>
    </>
  );
}