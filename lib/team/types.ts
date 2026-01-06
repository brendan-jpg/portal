// lib/team/types.ts
export type TeamMember = {
  id: string;
  auth_user_id?: string | null;

  first_name?: string | null;
  last_name?: string | null;
  display_name?: string | null;

  role_id?: string | null;
  role_name?: string | null;
  role_slug?: string | null;

  department_id?: string | null;
  department_name?: string | null;

  wage?: number | null;
  salary?: number | null;
  rev_share?: number | null;

  created_at?: string;
  updated_at?: string;

  project_ids?: string[];

  // UI-only helpers
  href?: string | null;
};