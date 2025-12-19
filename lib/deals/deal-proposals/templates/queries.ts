"use server";

import { supabaseServer } from "@/lib/supabase/server";

export type ProposalTemplateItem = {
  id: string;
  service_category_id: string;
  label: string;
  group_key: string;
  unit: string | null;
  has_quantity: boolean;
  sort_order: number;
};

export type ProposalBudgetRule = {
  template_id: string;
  min_budget: number | null;
  max_budget: number | null;
  quantity: number | null;
  included: boolean | null;
};

export async function getProposalTemplate(serviceCategoryId: string) {
  const supabase = await supabaseServer();

  const { data: items, error: itemsErr } = await supabase
    .from("proposal_task_templates")
    .select("id, service_category_id, label, group_key, unit, has_quantity, sort_order")
    .eq("service_category_id", serviceCategoryId)
    .eq("active", true)
    .order("group_key", { ascending: true })
    .order("sort_order", { ascending: true });

  if (itemsErr) throw new Error(itemsErr.message);

  const { data: rules, error: rulesErr } = await supabase
    .from("proposal_budget_rules")
    .select("template_id, min_budget, max_budget, quantity, included")
    .eq("service_category_id", serviceCategoryId);

  if (rulesErr) throw new Error(rulesErr.message);

  return {
    items: (items ?? []) as ProposalTemplateItem[],
    rules: (rules ?? []) as ProposalBudgetRule[],
  };
}
