"use client";

import * as React from "react";
import InlineProjectCard from "@/components/projects/InlineProjectCard";
import type { Project } from "@/lib/projects/types";
import { patchProject } from "@/lib/projects/actions";

type Option = { id: string; label: string };

type Props = {
  project: Project;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];
};

export default function InlineProjectCardClient({
  project: initialProject,
  companyOptions,
  serviceCategoryOptions,
}: Props) {
  const [project, setProject] = React.useState(initialProject);
  const [isPending, startTransition] = React.useTransition();

  function onPatchProject(projectId: string, patch: Partial<Project>) {
    // optimistic update
    setProject((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      const updated = await patchProject(projectId, patch);

      // merge so we keep label fields already present from the server query
      setProject((prev) => ({ ...prev, ...updated }));
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <InlineProjectCard
        project={project}
        companyOptions={companyOptions}
        serviceCategoryOptions={serviceCategoryOptions}
        onPatchProject={onPatchProject}
      />
    </div>
  );
}
