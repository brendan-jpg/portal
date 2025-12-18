// lib/revenue/types.ts

export type RevenueTaskRow = {
  id: string;

  quantity: number | null;
  time_hour: string | null;
  time_minute: string | null;
  date_completed: string | null;

  task_type_custom: string | null;

  task_types: null | {
    name: string;
    parts_cost: number | null;
  };

  completed_by_profile: null | {
    auth_user_id: string | null;
    display_name: string | null;
    wage: number | null;
  };
};

export type RevenueProjectRow = {
  id: string;
  start_date: string | null;
  budget: string | null;
  display_name: string | null;

  companies: null | { name: string | null };
  service_categories: null | { id: string; name: string | null };

  tasks: RevenueTaskRow[];
};


export type RevenuePageData = {
  projects: RevenueProjectRow[];
};
