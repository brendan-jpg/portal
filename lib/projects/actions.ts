"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { Project } from "@/lib/projects/types";
import { revalidatePath } from "next/cache";

export type CreateProjectInput = {
  company_id?: string | null;
  service_category_id?: string | null;
  start_date?: string | null; // YYYY-MM-DD
  budget?: string | null;
};

function mapRowToProject(row: any): Project {
  // display_name is nullable in DB, but Project.name is required in UI
  const fallbackName = "Project";

  return {
    id: row.id,
    name: row.display_name ?? fallbackName,

    company_id: row.company_id ?? null,
    company_name: null, // not returned here; queries.ts resolves it via joins

    service_category_id: row.service_category_id ?? null,
    service_category_name: null, // not returned here; queries.ts resolves it via joins

    start_date: row.start_date ?? null,
    budget: row.budget ?? null,

    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function createProject(input: CreateProjectInput) {
  const supabase = await supabaseServer();

  const payload = {
    company_id: input.company_id ?? null,
    service_category_id: input.service_category_id ?? null,
    start_date: input.start_date ?? null,
    budget: input.budget ?? null,
  };

  const { error } = await supabase.from("projects").insert(payload);
  if (error) throw new Error(error.message);

  revalidatePath("/projects");
}

export async function patchProject(projectId: string, patch: Partial<Project>) {
  const supabase = await supabaseServer();

  // Whitelist allowed patch keys (do NOT include `name` because it's display_name-triggered)
  const allowed: (keyof Project)[] = [
    "company_id",
    "service_category_id",
    "start_date",
    "budget",
  ];

  const safePatch: Record<string, any> = {};
  for (const k of allowed) {
    if (k in patch) safePatch[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("projects")
    .update(safePatch)
    .eq("id", projectId)
    .select(`
      id,
      company_id,
      service_category_id,
      start_date,
      budget,
      display_name,
      created_at,
      updated_at
    `)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/projects");
  return mapRowToProject(data);
}
