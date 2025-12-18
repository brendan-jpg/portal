"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { Project } from "@/lib/projects/types";
import { revalidatePath } from "next/cache";
import { PROJECT_SELECT, mapProjectRow } from "@/lib/projects/queries"; // <-- export these

export type CreateProjectInput = {
  company_id?: string | null;
  service_category_id?: string | null;
  start_date?: string | null; // YYYY-MM-DD
  budget?: string | null;
};

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const supabase = await supabaseServer();

  const payload = {
    company_id: input.company_id ?? null,
    service_category_id: input.service_category_id ?? null,
    start_date: input.start_date ?? null,
    budget: input.budget ?? null,
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(payload)
    .select(PROJECT_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/projects");
  return mapProjectRow(data);
}

export async function patchProject(
  projectId: string,
  patch: Partial<Project>
): Promise<Project> {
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
    .select(PROJECT_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/projects");
  return mapProjectRow(data);
}
