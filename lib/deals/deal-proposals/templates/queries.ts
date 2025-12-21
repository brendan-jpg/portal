"use server";

import { supabaseServer } from "@/lib/supabase/server";

export type ProposalTemplateItem = {
  id: string;
  service_category_id: string;
  label: string;
  group_key: string;
  phase: string | null; // Month bucketing (month_1 | month_2 | month_3_plus)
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

/**
 * Normalize globally-unique group keys back to canonical buckets
 * so templates can use slugs like "linkedin-setup" but the UI groups as "setup".
 */
function baseGroupKey(groupKey: string) {
  const key = String(groupKey ?? "").trim().toLowerCase();
  if (!key) return "";

  const parts = key.split("-").filter(Boolean);
  const last = parts[parts.length - 1] ?? key;

  if (last === "setup" || last === "management" || last === "reporting") return last;

  return key;
}

export async function getProposalTemplate(serviceCategoryId: string) {
  const supabase = await supabaseServer();

  const { data: items, error: itemsErr } = await supabase
    .from("proposal_task_templates")
    .select(
      "id, service_category_id, label, group_key, phase, unit, has_quantity, sort_order"
    )
    .eq("service_category_id", serviceCategoryId)
    .eq("active", true)
    .order("group_key", { ascending: true })
    .order("sort_order", { ascending: true });

  if (itemsErr) throw new Error(itemsErr.message);

  const normalizedItems: ProposalTemplateItem[] = (items ?? []).map((it: any) => ({
    id: it.id,
    service_category_id: it.service_category_id,
    label: it.label,
    group_key: baseGroupKey(it.group_key),
    phase: it.phase ?? null,
    unit: it.unit ?? null,
    has_quantity: Boolean(it.has_quantity),
    sort_order: Number(it.sort_order ?? 0),
  }));

  const { data: rules, error: rulesErr } = await supabase
    .from("proposal_budget_rules")
    .select("template_id, min_budget, max_budget, quantity, included")
    .eq("service_category_id", serviceCategoryId);

  if (rulesErr) throw new Error(rulesErr.message);

  return {
    items: normalizedItems,
    rules: (rules ?? []) as ProposalBudgetRule[],
  };
}
