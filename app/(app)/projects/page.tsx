import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ProjectsList from "@/components/projects/ProjectsList";
import { getProjects } from "@/lib/projects/queries";

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <section className="pm-section" data-entity="project">
      <div className="pm-container">
        <ArchiveIntro entity="project" title="Projects" />

        <ProjectsList projects={projects} />
      </div>
    </section>
  );
}

