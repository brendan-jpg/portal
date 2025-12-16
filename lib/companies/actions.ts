"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { Company } from "@/lib/companies/types";
import { revalidatePath } from "next/cache";

export type CreateCompanyInput = {
  name: string;

  business_phone?: string | null;
  street_address?: string | null;

  website?: string | null;
  website_cms?: string | null;
  website_email?: string | null;
  website_password?: string | null;

  looker_studio_link?: any | null; // jsonb
  ga4_property_id?: string | null;
  ga4_property_start_date?: string | null;

  primary_contact_id?: string | null;
};

export async function createCompany(input: CreateCompanyInput) {
  const supabase = await supabaseServer();

  const payload = {
    name: input.name,

    business_phone: input.business_phone ?? null,
    street_address: input.street_address ?? null,

    website: input.website ?? null,
    website_cms: input.website_cms ?? null,
    website_email: input.website_email ?? null,
    website_password: input.website_password ?? null,

    looker_studio_link: input.looker_studio_link ?? null,
    ga4_property_id: input.ga4_property_id ?? null,
    ga4_property_start_date: input.ga4_property_start_date ?? null,

    primary_contact_id: input.primary_contact_id ?? null,
  };

  const { error } = await supabase.from("companies").insert(payload);
  if (error) throw new Error(error.message);

  revalidatePath("/companies");
}

export async function patchCompany(companyId: string, patch: Partial<Company>) {
  const supabase = await supabaseServer();

  // Whitelist allowed patch keys (prevents accidental junk updates)
  const allowed: (keyof Company)[] = [
    "name",
    "business_phone",
    "street_address",
    "website",
    "website_cms",
    "website_email",
    "website_password",
    "looker_studio_link",
    "ga4_property_id",
    "ga4_property_start_date",
    "primary_contact_id",
  ];

  const safePatch: Partial<Company> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("companies")
    .update(safePatch)
    .eq("id", companyId)
    .select(
      `
      id,
      name,
      business_phone,
      street_address,
      website,
      website_cms,
      website_email,
      website_password,
      looker_studio_link,
      ga4_property_id,
      ga4_property_start_date,
      primary_contact_id,
      created_at,
      updated_at
      `
    )
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/companies");
  return data as Company;
}
