import ArchiveIntro from "@/components/archive/ArchiveIntro";
import TeamList from "@/components/team/TeamList";
import { getTeamMembers } from "@/lib/team/queries";

export default async function TeamPage() {
  const team = await getTeamMembers();

  return (
    <section className="pm-section" data-entity="base">
      <div className="pm-container">
        <ArchiveIntro entity="base" title="Team" />

        <TeamList team={team} />
      </div>
    </section>
  );
}

