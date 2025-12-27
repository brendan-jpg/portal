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
      <div className="card" data-entity="lead">
        <div className="card__title">Leads</div>
        <div className="muted">Error: {error.message}</div>
      </div>
    );
  }

  const leads = (data ?? []) as unknown as LeadRow[];

  // TODO: wire real owners later (e.g. from profiles/users table)
  const ownerOptions: { id: string; label: string }[] = [];

  return <LeadsPageClient leads={leads} ownerOptions={ownerOptions} />;
}
