import { supabaseServer } from "@/lib/supabase/server";
import type { Task } from "./types";

export async function getTasks(): Promise<Task[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("tasks")
    .select(`
      id,
      name,
      project_id,
      quantity,
      due_date,
      date_completed,
      frequency,
      type,
      work_completed_links,
      description,
      completed,
      time_hour,
      time_minute,
      owner_user_id,
      completed_by_user_id,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as Task[];
}
