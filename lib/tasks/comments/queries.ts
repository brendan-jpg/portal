import { supabaseServer } from "@/lib/supabase/server";

export async function getTaskComments(taskId: string) {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("task_comments")
    .select(`
      id,
      created_at,
      body,
      mentions,
      author_user_id,
      author:user_profiles!user_profiles_auth_user_id_key (
        display_name,
        handle,
        auth_user_id
      )
    `)
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}
