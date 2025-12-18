// app/(app)/team/page.tsx
import TeamClient from "@/components/team/TeamClient";
import { getTeamPageData } from "@/lib/team/queries";

export default async function TeamPage() {
  const data = await getTeamPageData();

  return (
    <section className="pm-section" data-entity="base">
      <div className="pm-container">
        <TeamClient {...data} />
      </div>
    </section>
  );
}

