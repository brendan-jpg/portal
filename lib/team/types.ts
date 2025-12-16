export type TeamMember = {
  // UI id = user_profiles.profile_id
  id: string;

  // Important for linking to project_employees (auth.users)
  auth_user_id?: string | null;

  display_name?: string | null;

  role_id?: string | null;
  role_name?: string | null;

  department_id?: string | null;
  department_name?: string | null;

  wage?: number | null;
  salary?: number | null;
  rev_share?: number | null;

  created_at?: string;
  updated_at?: string;

  // UI-only
  href?: string | null;
};
