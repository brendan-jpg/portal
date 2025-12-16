import { supabaseServer } from "@/lib/supabase/server";
import type { Project } from "./types";

export async function getProjects(): Promise<Project[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("projects")
    .select(`
      id,
      display_name,
      company_id,
      service_category_id,
      start_date,
      budget,
      created_at,
      updated_at,
      companies:company_id ( name ),
      service_categories:service_category_id ( name )
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    id: row.id,
    name: row.display_name, // keep UI using project.name
    company_id: row.company_id,
    company_name: row.companies?.name ?? null,
    service_category_id: row.service_category_id,
    service_category_name: row.service_categories?.name ?? null,
    start_date: row.start_date,
    budget: row.budget,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })) as Project[];
}
