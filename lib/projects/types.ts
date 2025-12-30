export type Project = {
  id: string;

  // UI name (backed by projects.display_name)
  name: string;

  company_id?: string | null;
  company_name?: string | null;

  service_category_id?: string | null;
  service_category_name?: string | null;

  start_date?: string | null; // YYYY-MM-DD
  budget?: number | null;

  created_at?: string;
  updated_at?: string;

  // UI-only
  href?: string | null;

  // ✅ REQUIRED for "team member associated" filter
  team_user_ids?: string[]; // auth.users.id[]
};
