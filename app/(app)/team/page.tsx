// app/(app)/team/page.tsx
import TeamClient from "@/components/team/TeamClient";
import { getTeamPageData } from "@/lib/team/queries";

export default async function TeamPage() {
  const data = await getTeamPageData();

  return (
    <div className="pm-page-grid" data-entity="base">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <TeamClient {...data} />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
