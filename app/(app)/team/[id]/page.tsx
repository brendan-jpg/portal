import { notFound } from "next/navigation";
import SingleIntro from "@/components/single/SingleIntro";
import InlineTeamMemberCardClient from "./ui/InlineTeamCardClient";
import { getTeamMemberById } from "@/lib/team/queries";

type Props = { params: Promise<{ id?: string }> };

export default async function TeamMemberPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const member = await getTeamMemberById(id);

  return (
    <section className="pm-section" data-entity="team" data-id={id}>
      <div className="pm-container">
        <SingleIntro
          entity="base"
          title={member.display_name ?? "Team member"}
          subtitle="Team member details"
        />

        <InlineTeamMemberCardClient member={member} />
      </div>
    </section>
  );
}
