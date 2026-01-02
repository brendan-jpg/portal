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

  signed_proposal_path?: string | null;
signed_proposal_at?: string | null; 

  is_locked?: boolean | null;
  locked_at?: string | null;
  locked_reason?: string | null;
  
  converted_project_id?: string | null;
  converted_at?: string | null;

};

export type CreateDealInput = {
  source_lead_id: null;
  company_name: string;
  stage?: DealStage | null;
  source_entity_id?: string | null;

  service_category_id?: string | null;
  budget?: number | null;

  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
};
