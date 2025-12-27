"use server";

import { supabaseServer } from "@/lib/supabase/server";
import type { Company, WebsiteCMS } from "@/lib/companies/types";
import { revalidatePath } from "next/cache";

export type CreateCompanyInput = {
  name: string;

  business_phone?: string | null;
  street_address?: string | null;

  website?: string | null;
  website_cms?: WebsiteCMS;
  website_email?: string | null;
  website_password?: string | null;

  looker_studio_link?: any | null; // jsonb
  ga4_property_id?: string | null;
  ga4_property_start_date?: string | null;

  primary_contact_id?: string | null;
};

const COMPANY_SELECT = `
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

  drive_folder_id,
  drive_folder_url,
  drive_folder_name,
  drive_folder_created_at,

  created_at,
  updated_at
`;

export async function createCompany(input: CreateCompanyInput): Promise<Company> {
  const supabase = await supabaseServer();

  const payload = {
    name: input.name?.trim(),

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

  if (!payload.name) throw new Error("Company name is required.");

  const { data, error } = await supabase
    .from("companies")
    .insert(payload)
    .select(COMPANY_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/companies");
  return data as Company;
}

export async function patchCompany(companyId: string, patch: Partial<Company>) {
  const supabase = await supabaseServer();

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
    // NOTE: intentionally NOT allowing drive_folder_* here.
    // Those should be written by your Drive routes only.
  ];

  const safePatch: Partial<Company> = {};
  for (const k of allowed) {
    if (k in patch) (safePatch as any)[k] = (patch as any)[k];
  }

  const { data, error } = await supabase
    .from("companies")
    .update(safePatch)
    .eq("id", companyId)
    .select(COMPANY_SELECT)
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/companies");
  return data as Company;
}
