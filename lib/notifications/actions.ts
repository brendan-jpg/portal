"use server";

import { supabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function markAllNotificationsRead(): Promise<void> {
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("archived_at", null)
    .is("read_at", null);

  if (error) {
    console.error("[markAllNotificationsRead] Database error:", error);
    throw new Error(`Failed to mark notifications as read: ${error.message}`);
  }

  // Force Next.js to revalidate all pages that use notification data
  revalidatePath("/", "layout");
}