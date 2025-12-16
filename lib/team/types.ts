export type TeamMember = {
  id: string; // in UI we use profile_id mapped to id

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

  href?: string | null;
};
