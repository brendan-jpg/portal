// lib/payroll/types.ts

export type RangeKey =
  | "all"
  | "this_month"
  | "last_month"
  | "this_period"
  | "last_period";

export type PayrollTaskRow = {
  id: string;

  name: string | null;

  project_id: string | null;
  projects: { display_name: string | null } | null;

  completed_by_user_id: string | null;

  quantity: number | null;
  completed: boolean | null;
  date_completed: string | null;

  time_hour: string | null;
  time_minute: string | null;

  task_type_custom: string | null;

  // ✅ many-to-one join returns an OBJECT, not an array
  task_types: { name: string | null } | null;
};
