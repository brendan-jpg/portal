import { supabaseServer } from "@/lib/supabase/server";
import type { Company } from "./types";

/**
 * Get all companies (archive page)
 */
export async function getCompanies(): Promise<Company[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("companies")
    .select(`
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
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getCompanies error:", error);
    throw new Error(error.message);
  }

  return (data ?? []) as Company[];
}

export async function getCompaniesByContactId(
  contactId: string
): Promise<Company[]> {
  const supabase = await supabaseServer();

  if (!contactId || contactId === "undefined") return [];

  const { data, error } = await supabase
    .from("contact_companies")
    .select(
      `
      companies:company_id (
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
      )
    `
    )
    .eq("contact_id", contactId);

  if (error) throw new Error(error.message);

  // contact_companies rows look like { companies: {...} }
  return (data ?? [])
    .map((row: any) => row.companies)
    .filter(Boolean) as Company[];
}

/**
 * Get a single company by ID (detail / inline page)
 */
export async function getCompanyById(id: string): Promise<Company> {
  const supabase = await supabaseServer();

  // Guard early so Postgres never sees "undefined"
  if (!id || id === "undefined") {
    throw new Error(`getCompanyById called with invalid id: ${String(id)}`);
  }

  const { data, error } = await supabase
    .from("companies")
    .select(`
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
    `)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getCompanyById error:", { id, error });
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error(`Company not found for id=${id}`);
  }

  return data as Company;
}
