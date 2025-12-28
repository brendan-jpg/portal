"use server";

import { supabaseServer } from "@/lib/supabase/server";

export async function markAllNotificationsRead() {
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("archived_at", null)
    .is("read_at", null);
}
