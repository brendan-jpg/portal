import type { DealStage } from "@/lib/deals/stages";

export type Deal = {
  id: string;

  // DB fields
  company_name: string;
  service_category_id?: string | null;
  budget?: number | null;
  stage?: DealStage | null;

  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;

  // trigger-driven
  display_name?: string | null;

  created_at?: string;
  updated_at?: string;
};

export type CreateDealInput = {
  company_name: string;
  stage?: DealStage | null;

  service_category_id?: string | null;
  budget?: number | null;

  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
};
