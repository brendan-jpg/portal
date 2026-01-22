// app/(app)/team/[id]/page.tsx
import { notFound } from "next/navigation";

import InlineTeamMemberCardClient from "@/components/team/InlineTeamCardClient";
import EntityPageTabs from "@/components/ui/EntityPageTabs";

import { getTeamMemberById } from "@/lib/team/queries";
import { supabaseServer } from "@/lib/supabase/server";

type Props = { params: Promise<{ id?: string }> };

export default async function TeamMemberPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const supabase = await supabaseServer();

  const [member, deptRes, roleRes] = await Promise.all([
    getTeamMemberById(id),
    supabase.from("departments").select(`id, name`).order("name"),
    supabase.from("roles").select(`id, name`).order("name"),
  ]);

  if (deptRes.error) throw new Error(deptRes.error.message);
  if (roleRes.error) throw new Error(roleRes.error.message);

  const departmentOptions = (deptRes.data ?? []).map((d: any) => ({
    id: d.id,
    label: d.name,
  }));

  const roleOptions = (roleRes.data ?? []).map((r: any) => ({
    id: r.id,
    label: r.name,
  }));

  return (
    <EntityPageTabs
      entityType="team"
      entityId={id}
      tabs={[
        {
          id: "overview",
          label: "Overview",
          content: (
            <InlineTeamMemberCardClient
              member={member}
              departmentOptions={departmentOptions}
              roleOptions={roleOptions}
            />
          ),
        },
      ]}
    />
  );
}