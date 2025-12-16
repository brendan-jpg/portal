export type Task = {
  id: string;

  name?: string | null;
  project_id?: string | null;

  quantity?: number | null;
  due_date?: string | null;
  date_completed?: string | null;

  frequency?: string | null;
  type?: string | null;

  work_completed_links?: string | null;
  description?: string | null;

  completed?: boolean | null;

  time_hour?: string | null;
  time_minute?: string | null;

  owner_user_id?: string | null;
  completed_by_user_id?: string | null;

  created_at?: string;
  updated_at?: string;

  // later
  href?: string | null;
};
