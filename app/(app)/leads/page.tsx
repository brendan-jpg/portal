// app/(app)/leads/page.tsx
import { supabaseServer } from "@/lib/supabase/server";
import LeadsPageClient from "@/components/leads/LeadsPageClient";
import type { Lead } from "@/lib/leads/types";

export const dynamic = "force-dynamic";

type LeadRow = Lead & {
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

type Option = { id: string; label: string };

const LEADS_SELECT = `
  id,
  email,
  first_name,
  last_name,
  company_name,
  phone,
  website,
  status,
  owner_user_id,
  notes,
  last_contacted_at,
  last_inbound_at,
  created_at
`;

export default async function LeadsPage() {
  const supabase = await supabaseServer();

  const [leadsRes, ownersRes] = await Promise.all([
    supabase.from("leads").select(LEADS_SELECT).order("created_at", { ascending: false }),
    supabase
      .from("user_profiles")
      .select("auth_user_id, display_name, role:roles!user_profiles_role_id_fkey(slug)")
      .not("auth_user_id", "is", null)
      .order("display_name", { ascending: true }),
  ]);

  if (leadsRes.error) {
    return (
      <div className="page-grid" data-entity="lead">
        <div className="page-main">
          <div className="card">
            <div className="card__title">Leads</div>
            <div className="muted">Error: {leadsRes.error.message}</div>
          </div>
        </div>
      </div>
    );
  }

  const leadsBase = (leadsRes.data ?? []) as unknown as (Lead & { id: string })[];

  // Fetch conversations in bulk (polymorphic)
  const leadIds = leadsBase.map((l) => l.id);

  const convosByLeadId = new Map<
    string,
    { id: string; last_message_at: string | null; last_message_preview: string | null }
  >();

  if (leadIds.length) {
    // NOTE: .in() has practical limits; if you ever paginate 1000+ leads,
    // do chunking like you already do elsewhere.
    const convosRes = await supabase
      .from("conversations")
      .select("id, entity_id, last_message_at, last_message_preview")
      .eq("entity_type", "lead")
      .in("entity_id", leadIds);

    if (!convosRes.error) {
      for (const c of convosRes.data ?? []) {
        const entityId = String((c as any).entity_id ?? "");
        if (!entityId) continue;
        convosByLeadId.set(entityId, {
          id: String((c as any).id),
          last_message_at: (c as any).last_message_at ?? null,
          last_message_preview: (c as any).last_message_preview ?? null,
        });
      }
    }
  }

  const leads: LeadRow[] = leadsBase.map((l: any) => ({
    ...(l as Lead),
    convo: convosByLeadId.get(String(l.id)) ?? null,
  }));

  // Filter out users with 'client' role
  const ownerOptions: Option[] = (ownersRes.data ?? [])
    .filter((r: any) => {
      if (!r?.auth_user_id) return false;
      if (r?.role?.slug === "client") return false;
      return true;
    })
    .map((r: any) => ({
      id: r.auth_user_id as string,
      label: (r.display_name ?? "User") as string,
    }));

  return (
    <div className="page-grid" data-entity="lead">
      <div className="page-main">
        <LeadsPageClient leads={leads} ownerOptions={ownerOptions} />
      </div>

      <div className="page-side">
        <div className="card side-card">
          <div className="card-header">
            <span className="card-title">Lead Insights</span>
          </div>
          <div className="card-body">
            <p className="muted">Analytics, conversion rates, and lead scoring will live here.</p>
          </div>
        </div>

        <div className="card side-card">
          <div className="card-header">
            <span className="card-title">Recent Activity</span>
          </div>
          <div className="card-body">
            <p className="muted">Timeline of lead interactions and status changes.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
