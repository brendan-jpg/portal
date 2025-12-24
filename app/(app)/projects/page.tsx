import ProjectsClient from "@/components/projects/ProjectsClient";
import { getProjectsPageData } from "@/lib/projects/queries";

export default async function ProjectsPage() {
  const { projects, companyOptions, serviceOptions, teamMemberOptions } =
    await getProjectsPageData();

  return (
    <div className="pm-page-grid" data-entity="project">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <ProjectsClient
          projects={projects}
          companyOptions={companyOptions}
          serviceOptions={serviceOptions}
          teamMemberOptions={teamMemberOptions}
        />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
