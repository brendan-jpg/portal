export type ProposalGroup = {
  key: string;
  title: string;
  items: {
    template_id: string;
    label: string;
    qty: number | null;
    unit?: string | null;
    included: boolean;
    notes?: string | null;
  }[];
};

function ruleMatches(rule: any, budget: number) {
  const minOk = rule.min_budget == null || budget >= rule.min_budget;
  const maxOk = rule.max_budget == null || budget <= rule.max_budget;
  return minOk && maxOk;
}

export function buildGroupsFromTemplate(
  templateItems: any[],
  rules: any[],
  budget: number | null
): ProposalGroup[] {
  const budgetNum = budget ?? 0;

  const ruleByTemplate = new Map<string, any>();

  for (const r of rules) {
    if (budget == null) continue;
    if (!ruleMatches(r, budgetNum)) continue;

    const prev = ruleByTemplate.get(r.template_id);
    if (!prev) {
      ruleByTemplate.set(r.template_id, r);
      continue;
    }

    const prevSpan =
      (prev.max_budget ?? Infinity) - (prev.min_budget ?? -Infinity);
    const rSpan =
      (r.max_budget ?? Infinity) - (r.min_budget ?? -Infinity);

    if (rSpan < prevSpan) ruleByTemplate.set(r.template_id, r);
  }

  const groups = new Map<string, ProposalGroup>();

  for (const t of templateItems) {
    const r = ruleByTemplate.get(t.id);

    let included = true;
    let qty: number | null = t.has_quantity ? 1 : null;

    if (r) {
      if (typeof r.included === "boolean") included = r.included;
      if (r.quantity != null) qty = Number(r.quantity);
    }

    const groupKey = t.group_key || "General";

    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        key: groupKey,
        title: groupKey,
        items: [],
      });
    }

    groups.get(groupKey)!.items.push({
      template_id: t.id,
      label: t.label,
      qty,
      unit: t.unit,
      included,
    });
  }

  return Array.from(groups.values());
}
