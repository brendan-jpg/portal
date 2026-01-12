// lib/tasks/types.ts (FULL REPLACE)

export type Option = { id: string; label: string };

export type TaskFrequency = "none" | "daily" | "weekly" | "monthly";

export type Task = {
  id: string;

  name?: string | null;

  project_id?: string | null;

  // ✅ section linkage (nullable)
  section_id?: string | null;

  quantity?: number | null;
  due_date?: string | null; // YYYY-MM-DD
  date_completed?: string | null; // YYYY-MM-DD or timestamp string (depending on your DB)
  frequency?: TaskFrequency | string | null;

  task_type_id?: string | null;
  task_type_custom?: string | null;

  description?: string | null;

  completed?: boolean | null;

  // text columns in your DB (per your earlier code)
  time_hour?: string | null;
  time_minute?: string | null;

  owner_user_id?: string | null;
  completed_by_user_id?: string | null;

  created_at?: string;
  updated_at?: string;

  // UI-only helpers (from joins)
  project_name?: string | null;
  task_type_name?: string | null;
  section_name?: string | null;

  owner_name?: string | null;

  href?: string | null;
};

export type TaskSection = {
  id: string;
  name: string | null;

  /**
   * NULL = global section (usable on /tasks and anywhere)
   * non-NULL = project-scoped section
   */
  project_id: string | null;

  sort_order: number;

  created_at?: string;
  updated_at?: string;
};

export type CreateTaskInput = {
  name?: string | null;
  project_id?: string | null;

  // ✅ NEW
  section_id?: string | null;

  quantity?: number | null;
  due_date?: string | null;
  frequency?: TaskFrequency | string | null;

  task_type_id?: string | null;
  task_type_custom?: string | null;

  description?: string | null;

  owner_user_id?: string | null;

  // ✅ text columns
  time_hour?: string | null;
  time_minute?: string | null;
};

export type CreateTaskSectionInput = {
  name: string;
  project_id?: string | null; // null = global
  sort_order?: number; // optional, defaults to 0
};
