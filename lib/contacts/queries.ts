import { supabaseServer } from "@/lib/supabase/server";
import type { Contact } from "./types";

/**
 * Full contacts (used by Contacts page)
 */
export async function getContacts(): Promise<Contact[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("contacts")
    .select(`
      id,
      first_name,
      last_name,
      email,
      phone,
      linked_user_id,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as Contact[];
}

/**
 * Lightweight contact options
 * Used for Company primary contact select / label resolution
 */
export async function getContactOptions(): Promise<
  { id: string; label: string }[]
> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("contacts")
    .select(`
      id,
      first_name,
      last_name
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((c: any) => ({
    id: c.id,
    label:
      [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || c.id,
  }));
}
