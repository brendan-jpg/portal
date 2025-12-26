// app/(app)/team/page.tsx
import TeamClient from "@/components/team/TeamClient";
import { getTeamPageData } from "@/lib/team/queries";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const data = await getTeamPageData();
  return <TeamClient {...data} />;
}
