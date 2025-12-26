import ProjectsClient from "@/components/projects/ProjectsClient";
import { getProjectsPageData } from "@/lib/projects/queries";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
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
