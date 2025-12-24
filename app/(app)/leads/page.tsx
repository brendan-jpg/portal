// app/(app)/leads/page.tsx
import * as React from "react";
import { supabaseServer } from "@/lib/supabase/server";
import LeadsPageClient from "@/components/leads/LeadsPageClient";

export const dynamic = "force-dynamic";

type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  status: string;
  owner_user_id: string | null;
  last_contacted_at: string | null;
  last_inbound_at: string | null;
  created_at: string;
  updated_at: string;
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

const LEADS_SELECT = `
  id,
  email,
  first_name,
  last_name,
  company_name,
  phone,
  status,
  owner_user_id,
  last_contacted_at,
  last_inbound_at,
  created_at,
  updated_at,
  convo:lead_conversations!lead_conversations_lead_id_fkey (
    id,
    last_message_at,
    last_message_preview
  )
`;

export default async function LeadsPage() {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("leads")
    .select(LEADS_SELECT)
    .order("updated_at", { ascending: false });

  if (error) {
    return (
      <div className="pm-page-grid" data-entity="lead">
        <div className="pm-page-main">
          <div className="pm-card">
            <div className="pm-card__title">Leads</div>
            <div className="pm-muted">Error: {error.message}</div>
          </div>
        </div>

        <div className="pm-page-side">{/* optional modules */}</div>
      </div>
    );
  }

  const leads = (data ?? []) as unknown as LeadRow[];

  // If you already have team members somewhere, pass them in here.
  // For now: empty list (Owner filter will still show "Unassigned" + "All")
  const ownerOptions: { id: string; label: string }[] = [];

  return (
    <div className="pm-page-grid" data-entity="lead">
      <div className="pm-page-main">
        <LeadsPageClient leads={leads} ownerOptions={ownerOptions} />
      </div>

      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
