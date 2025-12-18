import { supabaseServer } from "@/lib/supabase/server";
import type { Contact } from "./types";

export type Option = { id: string; label: string };

const CONTACT_SELECT = `
  id,
  first_name,
  last_name,
  email,
  phone,
  linked_user_id,
  created_at,
  updated_at,

  contact_companies:contact_companies ( company_id )
`;

function mapContactRow(row: any): Contact {
  const companyIds: string[] = Array.isArray(row.contact_companies)
    ? row.contact_companies
        .map((cc: any) => cc?.company_id)
        .filter(Boolean)
        .map((x: any) => String(x))
    : [];

  return {
    id: row.id,
    first_name: row.first_name ?? null,
    last_name: row.last_name ?? null,
    email: row.email ?? null,
    phone: row.phone ?? null,
    linked_user_id: row.linked_user_id ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    company_ids: companyIds,
  } as Contact;
}

/**
 * Full contacts (used by Contacts page)
 * ✅ includes company_ids via contact_companies join
 */
export async function getContacts(): Promise<Contact[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("contacts")
    .select(CONTACT_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapContactRow) as Contact[];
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
    .select(CONTACT_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Contact not found for id=${id}`);

  return mapContactRow(data);
}

/**
 * Safe single contact (for embedding inside other pages)
 */
export async function getContactByIdSafe(id: string): Promise<Contact | null> {
  const supabase = await supabaseServer();

  if (!id || id === "undefined") return null;

  const { data, error } = await supabase
    .from("contacts")
    .select(CONTACT_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapContactRow(data) : null;
}

/**
 * Lightweight contact options
 * Used for Company primary contact select / label resolution
 */
export async function getContactOptions(): Promise<{ id: string; label: string }[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("contacts")
    .select(`id, first_name, last_name, email`)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((c: any) => ({
    id: c.id,
    label:
      [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
      c.email ||
      c.id,
  }));
}

/**
 * ✅ Company options for linking contacts ↔ companies
 */
export async function getCompanyOptionsForContacts(): Promise<Option[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("companies")
    .select(`id, name`)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((c: any) => ({ id: c.id, label: c.name }));
}

/**
 * ✅ One-stop loader for /contacts page
 */
export async function getContactsPageData() {
  const [contacts, companyOptions] = await Promise.all([
    getContacts(),
    getCompanyOptionsForContacts(),
  ]);

  return { contacts, companyOptions };
}
