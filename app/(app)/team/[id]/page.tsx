import { notFound } from "next/navigation";

import ToolbarTitleInjector from "@/components/toolbar/left/ToolbarTitleInjector";

import InlineTeamMemberCardClient from "../../../../components/team/InlineTeamCardClient";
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
    <>
      <ToolbarTitleInjector
        entity="team"
        title={member.display_name ?? "Team member"}
      />

      <div className="page-grid" data-entity="team" data-id={id}>
        <div className="page-main">
          <InlineTeamMemberCardClient
            member={member}
            departmentOptions={departmentOptions}
            roleOptions={roleOptions}
          />
        </div>

        <aside className="page-side" id="team-rail"></aside>
      </div>
    </>
  );
}
