import { supabaseServer } from "@/lib/supabase/server";
import type { Project } from "./types";

export type Option = { id: string; label: string };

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

  return (data ?? []).map((row: any) => {
    const fallbackName =
      [row.service_categories?.name, row.companies?.name]
        .filter(Boolean)
        .join(" — ") || "Project";

    return {
      id: row.id,
      name: row.display_name ?? fallbackName,

      company_id: row.company_id ?? null,
      company_name: row.companies?.name ?? null,

      service_category_id: row.service_category_id ?? null,
      service_category_name: row.service_categories?.name ?? null,

      start_date: row.start_date ?? null,
      budget: row.budget ?? null,

      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }) as Project[];
}

export async function getProjectById(id: string): Promise<Project> {
  const supabase = await supabaseServer();

  if (!id || id === "undefined") {
    throw new Error(`getProjectById called with invalid id: ${String(id)}`);
  }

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
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Project not found for id=${id}`);

  const row: any = data;
  const fallbackName =
    [row.service_categories?.name, row.companies?.name]
      .filter(Boolean)
      .join(" — ") || "Project";

  return {
    id: row.id,
    name: row.display_name ?? fallbackName,

    company_id: row.company_id ?? null,
    company_name: row.companies?.name ?? null,

    service_category_id: row.service_category_id ?? null,
    service_category_name: row.service_categories?.name ?? null,

    start_date: row.start_date ?? null,
    budget: row.budget ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,
  } as Project;
}

export async function getProjectsByCompanyId(companyId: string): Promise<Project[]> {
  const supabase = await supabaseServer();

  if (!companyId || companyId === "undefined") return [];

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
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => {
    const fallbackName =
      [row.service_categories?.name, row.companies?.name]
        .filter(Boolean)
        .join(" — ") || "Project";

    return {
      id: row.id,
      name: row.display_name ?? fallbackName,

      company_id: row.company_id ?? null,
      company_name: row.companies?.name ?? null,

      service_category_id: row.service_category_id ?? null,
      service_category_name: row.service_categories?.name ?? null,

      start_date: row.start_date ?? null,
      budget: row.budget ?? null,

      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }) as Project[];
}


/**
 * Options for project selects
 * (used on /projects/[id] inline page)
 */
export async function getCompanyOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("companies")
    .select(`id, name`)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((c: any) => ({ id: c.id, label: c.name }));
}

export async function getServiceCategoryOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("service_categories")
    .select(`id, name`)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((s: any) => ({ id: s.id, label: s.name }));
}
