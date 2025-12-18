export type DealAction = {
  id: string;
  deal_id: string;

  action?: string | null;
  notes?: string | null;
  action_date?: string | null; // YYYY-MM-DD
  status: boolean;

  created_at?: string;
  updated_at?: string;
};

export type CreateDealActionInput = {
  deal_id: string;

  action?: string | null;
  notes?: string | null;
  action_date?: string | null;
  status?: boolean;
};
