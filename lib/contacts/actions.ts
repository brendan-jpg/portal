"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { Contact } from "./types";
import { revalidatePath } from "next/cache";

export type CreateContactInput = {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  linked_user_id?: string | null;
};

export async function createContact(input: CreateContactInput) {
  const supabase = await supabaseServer();

  const payload = {
    first_name: input.first_name ?? null,
    last_name: input.last_name ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    linked_user_id: input.linked_user_id ?? null,
  };

  const { error } = await supabase.from("contacts").insert(payload);
  if (error) throw new Error(error.message);

  revalidatePath("/contacts");
}

export async function patchContact(contactId: string, patch: Partial<Contact>) {
  const supabase = await supabaseServer();

  const allowed: (keyof Contact)[] = [
    "first_name",
    "last_name",
    "email",
    "phone",
    "linked_user_id",
  ];

  const safePatch: Partial<Contact> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("contacts")
    .update(safePatch)
    .eq("id", contactId)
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
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/contacts");
  return data as Contact;
}
