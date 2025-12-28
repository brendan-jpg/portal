import { supabaseServer } from "@/lib/supabase/server";

export type AgencySettingsRow = {
  id: string;
  total_mrr: number | null;

  total_leads: number | null;
  deals_per_stage: Record<string, number> | null;
  pipeline_mrr: number | null;

  total_profit: number | null;
  employee_count: number | null;
  total_payroll: number | null;

  active_projects_count: number | null;
  open_tasks_count: number | null;

  updated_at: string;
};

export async function getAgencySettingsSingleton() {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("agency_settings")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as AgencySettingsRow | null;
}
