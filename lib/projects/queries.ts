// lib/projects/queries.ts
import { supabaseServer } from "@/lib/supabase/server";
import type { Project } from "./types";

export type Option = { id: string; label: string };

export type ProjectsOrder = "created_desc" | "start_asc" | "start_desc";

/**
 * ✅ Exported so actions.ts can reuse the exact same select shape
 */
export const PROJECT_SELECT = `
  id,
  display_name,
  company_id,
  service_category_id,
  start_date,
  budget,
  created_at,
  updated_at,

  companies:company_id ( name ),
  service_categories:service_category_id ( name ),

  project_employees:project_employees ( user_id )
`;

/**
 * Supabase "numeric" often arrives as a string in JS.
 * Normalize to number|null for consistent UI behavior.
 */
function toBudgetNumber(v: unknown): number | null {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;

  const s = String(v).trim();
  if (!s) return null;

  // tolerate "$2,500" just in case legacy values leak in
  const cleaned = s.replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;

  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * ✅ Exported so actions.ts can map inserts/updates the same way as queries
 */
export function mapProjectRow(row: any): Project {
  const fallbackName =
    [row.service_categories?.name, row.companies?.name].filter(Boolean).join(" — ") ||
    "Project";

  const teamUserIds: string[] = Array.isArray(row.project_employees)
    ? row.project_employees
        .map((pe: any) => pe?.user_id)
        .filter(Boolean)
        .map((x: any) => String(x))
    : [];

  return {
    id: row.id,
    name: row.display_name ?? fallbackName,

    company_id: row.company_id ?? null,
    company_name: row.companies?.name ?? null,

    service_category_id: row.service_category_id ?? null,
    service_category_name: row.service_categories?.name ?? null,

    start_date: row.start_date ?? null,
    budget: toBudgetNumber(row.budget),

    created_at: row.created_at,
    updated_at: row.updated_at,

    // ✅ ensure your Project type includes this (optional is fine)
    team_user_ids: teamUserIds,
  } as unknown as Project;
}

function applyOrder(q: any, order: ProjectsOrder) {
  // deterministic secondary ordering so UI doesn't jump
  if (order === "start_asc") {
    return q
      .order("start_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
  }

  if (order === "start_desc") {
    return q
      .order("start_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
  }

  return q.order("created_at", { ascending: false });
}

/**
 * Revenue-style: fetch all projects once, filter on client
 * Includes team_user_ids via project_employees join.
 */
export async function getProjects(order: ProjectsOrder = "created_desc"): Promise<Project[]> {
  const supabase = await supabaseServer();

  let q = supabase.from("projects").select(PROJECT_SELECT);
  q = applyOrder(q, order);

  const { data, error } = await q;

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapProjectRow) as Project[];
}

export async function getProjectById(id: string): Promise<Project> {
  const supabase = await supabaseServer();

  if (!id || id === "undefined") {
    throw new Error(`getProjectById called with invalid id: ${String(id)}`);
  }

  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Project not found for id=${id}`);

  return mapProjectRow(data);
}

export async function getProjectsByCompanyId(
  companyId: string,
  order: ProjectsOrder = "created_desc"
): Promise<Project[]> {
  const supabase = await supabaseServer();

  if (!companyId || companyId === "undefined") return [];

  let q = supabase.from("projects").select(PROJECT_SELECT).eq("company_id", companyId);
  q = applyOrder(q, order);

  const { data, error } = await q;

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapProjectRow) as Project[];

}

/**
 * Options for project selects (used on /projects/[id] inline page)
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

/**
 * Team member options for the Projects filter
 * Uses user_profiles.auth_user_id as the id because project_employees.user_id should be auth.users.id.
 */
export async function getTeamMemberOptions(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`auth_user_id, display_name`)
    .not("auth_user_id", "is", null)
    .order("display_name", { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((u: any) => ({
    id: u.auth_user_id,
    label: (u.display_name ?? "").trim() || u.auth_user_id,
  }));
}

/**
 * ✅ One-stop “page data” loader (Revenue-style)
 * NOW includes companyOptions for Create Project UI.
 */
export async function getProjectsPageData(order: ProjectsOrder = "created_desc") {
  const [projects, companyOptions, serviceOptions, teamMemberOptions] =
    await Promise.all([
      getProjects(order),
      getCompanyOptions(),
      getServiceCategoryOptions(),
      getTeamMemberOptions(),
    ]);

  return { projects, companyOptions, serviceOptions, teamMemberOptions };
}
