import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ProjectsList from "@/components/projects/ProjectsList";
import { getProjects } from "@/lib/projects/queries";
import ProjectsClient from "@/components/projects/ProjectsClient";
import { getProjectsPageData } from "@/lib/projects/queries";

export default async function ProjectsPage() {
  const { projects, serviceOptions, teamMemberOptions } = await getProjectsPageData();

  return (
    <section className="pm-section" data-entity="project">
      <div className="pm-container">
        <ProjectsClient
          projects={projects}
          serviceOptions={serviceOptions}
          teamMemberOptions={teamMemberOptions}
        />
      </div>
    </section>
  );
}

