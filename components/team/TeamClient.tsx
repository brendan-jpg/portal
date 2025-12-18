"use client";

import * as React from "react";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import TeamList from "@/components/team/TeamList";
import TeamFilters from "@/components/team/TeamFilters";
import type { TeamMember } from "@/lib/team/types";

type Option = { id: string; label: string };

export default function TeamClient({
  team,
  departmentOptions,
  roleOptions,
  projectOptions,
}: {
  team: TeamMember[];
  departmentOptions: Option[];
  roleOptions: Option[];
  projectOptions: Option[];
}) {
  const [departmentId, setDepartmentId] = React.useState("all");
  const [roleId, setRoleId] = React.useState("all");
  const [projectId, setProjectId] = React.useState("all");

  const filtered = React.useMemo(() => {
    let list = [...team];

    if (departmentId !== "all") {
      list = list.filter(t => String(t.department_id) === departmentId);
    }

    if (roleId !== "all") {
      list = list.filter(t => String(t.role_id) === roleId);
    }

    if (projectId !== "all") {
      list = list.filter(t =>
        (t.project_ids ?? []).includes(projectId)
      );
    }

    return list;
  }, [team, departmentId, roleId, projectId]);

  return (
    <>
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
      />

      <TeamList team={filtered} />
    </>
  );
}
