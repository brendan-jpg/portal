import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

type Props = {
  searchParams?: Promise<{ next?: string }>;
};

export default async function PostSignInPage({ searchParams }: Props) {
  const sp = (await searchParams) ?? {};
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/";

  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // If somehow hit without a valid session, bounce to /login
  if (!user) redirect("/login");

  // Your rule: everyone lands at root (or the intended next route)
  redirect(next);
}
