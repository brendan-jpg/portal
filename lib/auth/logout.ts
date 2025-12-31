"use client";

import { supabaseBrowser } from "@/lib/supabase/browser";

export async function logout() {
  await supabaseBrowser.auth.signOut();

  // Force hard navigation so middleware re-evaluates session
  window.location.href = "/login";
}
