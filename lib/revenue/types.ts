// ========================================
// FILE PATH: lib/revenue/types.ts
// FULL REPLACE
// ========================================

export type RevenueTaskType = {
  name: string | null;
  parts_cost: number | null;
};

export type RevenueCompletedByProfile = {
  display_name: string | null;
  wage: number | null;
};

export type RevenueTaskRow = {
  id: string;

  quantity: number | null;
  time_hour: string | null;
  time_minute: string | null;
  date_completed: string | null;

  task_type_custom: string | null;

  // auth.users.id
  completed_by_user_id: string | null;

  // aliased in query as task_type:task_types(...)
  task_type: RevenueTaskType | null;

  // hydrated in queries.ts
  completed_by_profile: RevenueCompletedByProfile | null;
};

export type RevenueProjectRow = {
  id: string;

  start_date: string | null;
  budget: string | null;
  display_name: string | null;

  companies: { name: string | null } | null;
  service_categories: { id: string; name: string | null } | null;

  tasks: RevenueTaskRow[];
};

export type RevenuePageData = {
  projects: RevenueProjectRow[];
};
