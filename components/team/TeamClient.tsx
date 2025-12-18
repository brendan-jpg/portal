"use client";

import * as React from "react";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import TeamList from "@/components/team/TeamList";
import TeamFilters from "@/components/team/TeamFilters";
import CreateTeamInline from "@/components/team/CreateTeamInline";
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

  React.useEffect(() => {
    setTeam(initialTeam);
  }, [initialTeam]);

  const [departmentId, setDepartmentId] = React.useState("all");
  const [roleId, setRoleId] = React.useState("all");
  const [projectId, setProjectId] = React.useState("all");

  const filtered = React.useMemo(() => {
    let list = [...team];

    if (departmentId !== "all") {
      list = list.filter((t) => String(t.department_id ?? "") === String(departmentId));
    }

    if (roleId !== "all") {
      list = list.filter((t) => String(t.role_id ?? "") === String(roleId));
    }

    if (projectId !== "all") {
      list = list.filter((t) => (t.project_ids ?? []).map(String).includes(String(projectId)));
    }

    return list;
  }, [team, departmentId, roleId, projectId]);

  function onPatchMember(profileId: string, patch: Partial<TeamMember>) {
    setTeam((prev) => prev.map((m) => (m.id === profileId ? { ...m, ...patch } : m)));

    startTransition(async () => {
      const updated = await patchTeamMember(profileId, patch);
      setTeam((prev) => prev.map((m) => (m.id === profileId ? updated : m)));
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <div>
<ArchiveIntro
  entity="base"
  title="Team"
  center={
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
      onClear={() => {
        setDepartmentId("all");
        setRoleId("all");
        setProjectId("all");
      }}
    />
  }
  create={{
    label: "New team member",
    icon: <Icon name="plus" />,
    ariaLabel: "New team member",
    panel: ({ close }) => (
      <CreateTeamInline
        departmentOptions={departmentOptions}
        roleOptions={roleOptions}
        onCreated={(created) => setTeam((prev) => [created, ...prev])}
        onClose={close}
      />
    ),
  }}
/>

      </div>

      <TeamList team={filtered} onPatchMember={onPatchMember} />
    </div>
  );
}
