"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import TeamList from "@/components/team/TeamList";
import TeamFilters from "@/components/team/TeamFilters";
import CreateTeamInline from "@/components/team/CreateTeamInline";
import InlineTeamCard from "@/components/team/InlineTeamCard";
import Icon from "@/components/ui/icons";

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

  return (
    <div
      className={`page-grid${isPending ? " is-saving" : ""}`}
      data-entity="team"
    >
      {/* MAIN */}
      <div className="page-main">
        <PageIntro
          entity="team"
          left={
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
          }
          create={{
            icon: <Icon name="plus" />,
            ariaLabel: "New team member",
            panel: ({ close }) => (
              <CreateTeamInline
                departmentOptions={departmentOptions as any}
                roleOptions={roleOptions as any}
                onCreated={(created) => {
                  setTeam((prev) => [created, ...prev]);
                  setSelectedId(created.id);
                  close();
                }}
                onClose={close}
              />
            ),
          }}
        />

        <TeamList
          team={filtered}
          onMemberSelect={onMemberSelect}
          onPatchMember={onPatchMember}
          selectedMemberId={selectedId}
        />
      </div>

      {/* SIDE (data only) */}
      <aside className="page-side" id="team-rail">
        {selectedMember ? (
          <InlineTeamCard
            member={selectedMember}
            departmentOptions={departmentOptions as any}
            roleOptions={roleOptions as any}
            mode="edit"
            onPatchMember={onPatchMember}
          />
        ) : (
          <div className="muted">Select a team member to view details.</div>
        )}
      </aside>
    </div>
  );
}
