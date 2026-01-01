import { supabaseServer } from "@/lib/supabase/server";
import { unstable_noStore as noStore } from 'next/cache';

export type ToolbarNotificationRow = {
  id: string;
  title: string;
  body: string | null;
  url: string | null;
  severity: "info" | "success" | "warning" | "danger";
  created_at: string;
  read_at: string | null;
};

export async function getToolbarNotifications(): Promise<{
  items: ToolbarNotificationRow[];
  unreadCount: number;
}> {
  // Disable Next.js caching for this function
  noStore();
  
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { items: [], unreadCount: 0 };

  const [{ data: items, error: itemsErr }, { count, error: countErr }] =
    await Promise.all([
      supabase
        .from("notifications")
        .select("id,title,body,url,severity,created_at,read_at")
        .eq("user_id", user.id)
        .is("archived_at", null)
        .order("created_at", { ascending: false })
        .limit(12),

      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("archived_at", null)
        .is("read_at", null),
    ]);

  // Fail soft: don't crash the whole toolbar if RLS/edge hiccups
  if (itemsErr) return { items: [], unreadCount: 0 };
  if (countErr) return { items: items ?? [], unreadCount: 0 };

  return {
    items: (items ?? []) as ToolbarNotificationRow[],
    unreadCount: count ?? 0,
  };
}