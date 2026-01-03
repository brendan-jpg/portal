import * as React from "react";
import { redirect } from "next/navigation";

import ProjectsClient from "@/components/projects/ProjectsClient";
import { getProjectsPageData } from "@/lib/projects/queries";

import { getViewerContext } from "@/lib/auth/getViewerContext";
import ClientProjectsPage from "@/components/projects/client/ClientProjectsPage";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const viewer = await getViewerContext();
  if (!viewer) redirect("/login");

  // ✅ Client route wrapper (same URL: /projects)
  if (viewer.roleSlug === "client") {
    if (!viewer.companyIds?.length) {
      throw new Error("Client user has no linked companies.");
    }
    return <ClientProjectsPage companyIds={viewer.companyIds} />;
  }

  // ✅ Internal/founder route (your existing page, unchanged)
  const { projects, companyOptions, serviceOptions, teamMemberOptions } =
    await getProjectsPageData();

  return (
    <ProjectsClient
      projects={projects}
      companyOptions={companyOptions}
      serviceOptions={serviceOptions}
      teamMemberOptions={teamMemberOptions}
    />
  );
}
