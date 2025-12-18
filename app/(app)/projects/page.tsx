import ProjectsClient from "@/components/projects/ProjectsClient";
import { getProjectsPageData } from "@/lib/projects/queries";

export default async function ProjectsPage() {
  const { projects, companyOptions, serviceOptions, teamMemberOptions } =
    await getProjectsPageData();

  return (
    <section className="pm-section" data-entity="project">
      <div className="pm-container">
        <ProjectsClient
          projects={projects}
          companyOptions={companyOptions}
          serviceOptions={serviceOptions}
          teamMemberOptions={teamMemberOptions}
        />
      </div>
    </section>
  );
}

