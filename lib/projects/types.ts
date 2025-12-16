export type Project = {
  id: string;
  name: string; // display_name
  href?: string | null;

  company_id: string | null;
  company_name: string | null;

  service_category_id: string | null;
  service_category_name: string | null;

  start_date: string | null;
  budget: string | null;

  created_at: string;
  updated_at: string;
};
