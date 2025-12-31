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
  created_at,
  convo:lead_conversations!lead_conversations_lead_id_fkey (
    id,
    last_message_at,
    last_message_preview
  )
`;

export default async function LeadsPage() {
  const supabase = await supabaseServer();

  const [{ data, error }, ownersRes] = await Promise.all([
    supabase.from("leads").select(LEADS_SELECT).order("created_at", { ascending: false }),
    supabase
      .from("user_profiles")
      .select("auth_user_id, display_name, role:roles!user_profiles_role_id_fkey(slug)")
      .not("auth_user_id", "is", null)
      .order("display_name", { ascending: true }),
  ]);

  if (error) {
    return (
      <div className="page-grid" data-entity="lead">
        <div className="page-main">
          <div className="card">
            <div className="card__title">Leads</div>
            <div className="muted">Error: {error.message}</div>
          </div>
        </div>
      </div>
    );
  }

  const leads = (data ?? []) as unknown as LeadRow[];

  // Filter out users with 'client' role
  const ownerOptions: Option[] = (ownersRes.data ?? [])
    .filter((r: any) => {
      // Exclude if no auth_user_id
      if (!r?.auth_user_id) return false;
      // Exclude if role is 'client'
      if (r?.role?.slug === "client") return false;
      return true;
    })
    .map((r: any) => ({
      id: r.auth_user_id as string,
      label: (r.display_name ?? "User") as string,
    }));

  return (
    <div className="page-grid" data-entity="lead">
      {/* LEFT COLUMN - Main content */}
      <div className="page-main">
        <LeadsPageClient leads={leads} ownerOptions={ownerOptions} />
      </div>

      {/* RIGHT COLUMN - Sidebar */}
      <div className="page-side">
       
          <div className="card side-card">
            <div className="card-header">
              <span className="card-title">Lead Insights</span>
            </div>
            <div className="card-body">
              <p className="muted">
                Analytics, conversion rates, and lead scoring will live here.
              </p>
            </div>
          </div>

          <div className="card side-card">
            <div className="card-header">
              <span className="card-title">Recent Activity</span>
            </div>
            <div className="card-body">
              <p className="muted">
                Timeline of lead interactions and status changes.
              </p>
            </div>
          </div>

      </div>
    </div>
  );
}