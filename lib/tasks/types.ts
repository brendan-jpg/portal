// lib/tasks/types.ts - UPDATED with scope field

export type Option = { id: string; label: string };

export type TaskFrequency = "none" | "daily" | "weekly" | "monthly";

// ✅ Add scope type
export type TaskSectionScope = "global" | "project";

export type Task = {
  id: string;

  name?: string | null;

  project_id?: string | null;

  // ✅ section linkage (nullable)
  section_id?: string | null;

  sort_index?: number | null;


  quantity?: number | null;
  due_date?: string | null; // YYYY-MM-DD
  date_completed?: string | null; // YYYY-MM-DD or timestamp string (depending on your DB)
  frequency?: TaskFrequency | string | null;

  task_type_id?: string | null;
  task_type_custom?: string | null;

  description?: string | null;

  /**
   * ✅ Work completed deliverables stored directly on the task
   * - work_completed_raw: original paste (may include extra text)
   * - work_completed_links: parsed/clean list of URLs (supports 100+)
   */
  work_completed_raw?: string | null;
  work_completed_links?: string[] | null;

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
   * ✅ NEW: Scope determines if section is global or project-specific
   * - 'global': section available across all projects (project_id must be null)
   * - 'project': section belongs to specific project (project_id must be set)
   */
  scope: TaskSectionScope;

  /**
   * NULL = global section (when scope='global')
   * non-NULL = project-scoped section (when scope='project')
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
  
  /**
   * ✅ NEW: Must specify scope
   * - 'global': creates global section (project_id will be ignored/set to null)
   * - 'project': creates project section (project_id is required)
   */
  scope?: TaskSectionScope;
  
  /**
   * Required when scope='project', must be null when scope='global'
   */
  project_id?: string | null;
  
  sort_order?: number; // optional, defaults to 0
};