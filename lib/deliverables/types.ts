export type JoinedTaskType = {
  id: string;
  name: string;
};

export type ProjectDeliverable = {
  id: string;
  project_id: string;

  task_group_id: string | null;

  task_type_id: string | null;
  task_type_custom: string | null;

  quantity: number | null;
  frequency: string;

  section_id?: string | null;

  sort_index: number;

  created_at: string;
  updated_at: string;

  /**
   * PostgREST can return joined relations as an array.
   * We'll normalize to a string label in the UI anyway.
   */
  task_type?: JoinedTaskType[] | JoinedTaskType | null;
};

export type ProjectDeliverableGroup = {
  id: string;
  project_id: string;
  task_group_id: string;
  sort_index: number;
  created_at: string;
};
