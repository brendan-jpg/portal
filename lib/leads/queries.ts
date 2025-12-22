// lib/leads/queries.ts
import { supabaseServer } from "@/lib/supabase/server";

export type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  website: string | null;
  status: string;
  owner_user_id: string | null;
  notes: string | null;
  last_contacted_at: string | null;
  last_inbound_at: string | null;
  created_at: string;
  updated_at: string;
};

const LEAD_SELECT = `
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
  updated_at
`;

export async function getLeadById(id: string): Promise<LeadRow | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("leads")
    .select(LEAD_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as LeadRow) ?? null;
}
