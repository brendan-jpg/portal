"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { Contact } from "./types";
import { revalidatePath } from "next/cache";
import { getContactById } from "@/lib/contacts/queries";

export type CreateContactInput = {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  linked_user_id?: string | null;

  // ✅ join table (optional at create time)
  company_ids?: string[] | null;
};

export async function createContact(input: CreateContactInput): Promise<Contact> {
  const supabase = await supabaseServer();

  const payload = {
    first_name: input.first_name ?? null,
    last_name: input.last_name ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    linked_user_id: input.linked_user_id ?? null,
  };

  const { data, error } = await supabase
    .from("contacts")
    .insert(payload)
    .select(`id`)
    .single();

  if (error) throw new Error(error.message);

  const contactId = data.id as string;

  // ✅ if companies were selected during create, link them
  if (input.company_ids?.length) {
    await setContactCompanies(contactId, input.company_ids);
  }

  revalidatePath("/contacts");

  // return full contact (with company_ids)
  return await getContactById(contactId);
}

export async function patchContact(
  contactId: string,
  patch: Partial<Contact>
): Promise<Contact> {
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

  const { error } = await supabase
    .from("contacts")
    .update(safePatch)
    .eq("id", contactId);

  if (error) throw new Error(error.message);

  revalidatePath("/contacts");
  return await getContactById(contactId);
}

/**
 * ✅ Set linked companies for a contact (contact_companies)
 * This diffs existing vs desired and applies adds/removes safely.
 */
export async function setContactCompanies(
  contactId: string,
  companyIds: string[]
): Promise<Contact> {
  const supabase = await supabaseServer();

  const desired = Array.from(new Set((companyIds ?? []).map(String)));

  // fetch existing
  const { data: existingRows, error: fetchErr } = await supabase
    .from("contact_companies")
    .select(`company_id`)
    .eq("contact_id", contactId);

  if (fetchErr) throw new Error(fetchErr.message);

  const existing = new Set(
    (existingRows ?? [])
      .map((r: any) => r?.company_id)
      .filter(Boolean)
      .map((x: any) => String(x))
  );

  const toAdd = desired.filter((id) => !existing.has(id));
  const toRemove = Array.from(existing).filter((id) => !desired.includes(id));

  // remove
  if (toRemove.length) {
    const { error: delErr } = await supabase
      .from("contact_companies")
      .delete()
      .eq("contact_id", contactId)
      .in("company_id", toRemove);

    if (delErr) throw new Error(delErr.message);
  }

  // add
  if (toAdd.length) {
    const insertPayload = toAdd.map((company_id) => ({
      contact_id: contactId,
      company_id,
    }));

    // unique index prevents dupes; this should be safe even if repeated
    const { error: insErr } = await supabase
      .from("contact_companies")
      .insert(insertPayload);

    if (insErr) throw new Error(insErr.message);
  }

  revalidatePath("/contacts");
  return await getContactById(contactId);
}
