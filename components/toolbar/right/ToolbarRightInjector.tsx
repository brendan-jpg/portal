import { ToolbarNotifications } from "./ToolbarNotifications";
import { ToolbarProfile } from "./ToolbarProfile";
import { ToolbarRight } from "./ToolbarRight";
import { getToolbarNotifications } from "@/lib/notifications/queries";
import { supabaseServer } from "@/lib/supabase/server";
import { markAllNotificationsRead } from "@/lib/notifications/actions";

function splitName(displayName: string | null | undefined, email?: string | null) {
  const fallbackBase = (email ?? "").split("@")[0] ?? "";
  const safe = String(displayName ?? "").trim() || fallbackBase || "User";
  const parts = safe.split(/\s+/).filter(Boolean);

  if (parts.length === 0) return { firstName: "User", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };

  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

export default async function ToolbarRightInjector() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ items, unreadCount }, profileRes] = await Promise.all([
    getToolbarNotifications(),
    supabase
      .from("user_profiles")
      .select("display_name")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
  ]);

  const displayName = profileRes.data?.display_name ?? null;
  const { firstName, lastName } = splitName(displayName, user.email);

  return (
    <ToolbarRight>
      <ToolbarNotifications
        items={(items ?? []).map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body ?? null,
          href: n.url ?? "/dashboard",
          createdAtLabel: null,
          unread: !n.read_at,
        }))}
        unreadCount={unreadCount}
        onMarkAllRead={markAllNotificationsRead}
      />
      <ToolbarProfile
        firstName={firstName}
        lastName={lastName}
        email={user.email ?? ""}
        avatarUrl={null}
      />
    </ToolbarRight>
  );
}
