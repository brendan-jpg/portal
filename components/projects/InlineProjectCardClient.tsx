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

  // ✅ NEW
  onOpenDeliverables?: () => void;
};

export default function InlineProjectCardClient({
  project,
  companyOptions,
  serviceCategoryOptions,
  onOpenDeliverables,
}: Props) {
  const [isPending, startTransition] = React.useTransition();

  function onPatchProject(projectId: string, patch: Partial<Project>) {
    startTransition(async () => {
      try {
        await patchProject(projectId, patch);
      } catch (e) {
        console.error(e);
      }
    });
  }

  return (
    <div className={isPending ? "is-saving" : undefined}>
      <InlineProjectCard
        project={project}
        companyOptions={companyOptions}
        serviceCategoryOptions={serviceCategoryOptions}
        onPatchProject={onPatchProject}
        onOpenDeliverables={onOpenDeliverables}
      />
    </div>
  );
}
