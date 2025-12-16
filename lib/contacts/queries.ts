import { supabaseServer } from "@/lib/supabase/server";
import type { Contact } from "./types";
import type { Company } from "@/lib/companies/types";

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
 * Single contact (detail page)
 */
export async function getContactById(id: string): Promise<Contact> {
  const supabase = await supabaseServer();

  if (!id || id === "undefined") {
    throw new Error(`getContactById called with invalid id: ${String(id)}`);
  }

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
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Contact not found for id=${id}`);

  return data as Contact;
}

/**
 * Safe single contact (for embedding inside other pages)
 * Returns null instead of throwing if missing.
 */
export async function getContactByIdSafe(id: string): Promise<Contact | null> {
  const supabase = await supabaseServer();

  if (!id || id === "undefined") return null;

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
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data ?? null) as Contact | null;
}


/**
 * Lightweight contact options
 * Used for Company primary contact select / label resolution
 */
export async function getContactOptions(): Promise<{ id: string; label: string }[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("contacts")
    .select(`
      id,
      first_name,
      last_name,
      email
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((c: any) => ({
    id: c.id,
    label: [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || c.email || c.id,
  }));
}
