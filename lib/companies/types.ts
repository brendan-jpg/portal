export type WebsiteCMS =
  | "wordpress"
  | "wix"
  | "squarespace"
  | "custom"
  | null;

export type Company = {
  id: string;
  name: string;

  website?: string | null;
  website_cms?: WebsiteCMS;
  website_email?: string | null;
  website_password?: string | null;

  business_phone?: string | null;
  street_address?: string | null;

  looker_studio_link?: any | null;
  ga4_property_id?: string | null;
  ga4_property_start_date?: string | null;

  primary_contact_id?: string | null;

  created_at?: string;
  updated_at?: string;
};
