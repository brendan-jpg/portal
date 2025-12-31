// app/auth/post-sign-in/page.tsx
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export default async function PostSignInPage() {
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Example: pull role from app metadata or profile table
  const role = user.user_metadata?.role;

  if (role === "client") {
    redirect("/client/dashboard");
  }

  if (role === "contractor") {
    redirect("/contractor/dashboard");
  }

  // default internal app
  redirect("/");
}
