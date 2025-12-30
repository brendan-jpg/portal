import { supabaseServer } from "@/lib/supabase/server";

export type AgencySettingsRow = {
  id: string;

  total_mrr: number | null;
  pipeline_mrr: number | null;

  total_leads: number | null;
  deals_per_stage: Record<string, number> | null;

  total_profit: number | null;
  employee_count: number | null;
  total_payroll: number | null;

  active_projects_count: number | null;
  open_tasks_count: number | null;

  updated_at: string;
};

function toNumber(v: unknown): number | null {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;

  const s = String(v).trim();
  if (!s) return null;

  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export async function getAgencySettingsSingleton(): Promise<AgencySettingsRow | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("agency_settings")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,

    total_mrr: toNumber(data.total_mrr),
    pipeline_mrr: toNumber(data.pipeline_mrr),

    total_leads: toNumber(data.total_leads),
    deals_per_stage: data.deals_per_stage ?? null,

    total_profit: toNumber(data.total_profit),
    employee_count: toNumber(data.employee_count),
    total_payroll: toNumber(data.total_payroll),

    active_projects_count: toNumber(data.active_projects_count),
    open_tasks_count: toNumber(data.open_tasks_count),

    updated_at: data.updated_at,
  };
}
