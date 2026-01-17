// lib/cycles/queries.ts
import { supabaseServer } from "@/lib/supabase/server";

export type Cycle = {
  id: string;
  project_id: string;
  company_id: string;
  cycle_index: number;
  period_start: string;
  period_end: string;
  created_at: string;
  updated_at: string;
};

/**
 * Get the most recent cycle for a project
 */
export async function getLatestCycleForProject(
  projectId: string
): Promise<Cycle | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_cycles")
    .select("*")
    .eq("project_id", projectId)
    .order("cycle_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Cycle | null;
}

/**
 * Get all cycles for a project
 */
export async function getCyclesByProjectId(
  projectId: string
): Promise<Cycle[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_cycles")
    .select("*")
    .eq("project_id", projectId)
    .order("cycle_index", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Cycle[];
}

/**
 * Get a specific cycle by ID
 */
export async function getCycleById(cycleId: string): Promise<Cycle | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("project_cycles")
    .select("*")
    .eq("id", cycleId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Cycle | null;
}

/**
 * Get the video URL for a cycle's report
 */
export async function getReportVideoUrlForCycle(
  cycleId: string
): Promise<string | null> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("reports")
    .select("video_url")
    .eq("cycle_id", cycleId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data?.video_url ?? null;
}