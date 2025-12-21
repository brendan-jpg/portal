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

export type ProposalPhaseKey = "month_1" | "month_2" | "month_3_plus";

export type ProposalPhase = {
  key: ProposalPhaseKey;
  title: string;
  groups: ProposalGroup[];
};

function ruleMatches(rule: any, budget: number) {
  const minOk = rule.min_budget == null || budget >= rule.min_budget;
  const maxOk = rule.max_budget == null || budget <= rule.max_budget;
  return minOk && maxOk;
}

function normalizePhaseKey(v: any): ProposalPhaseKey {
  const k = String(v ?? "").trim().toLowerCase();
  if (!k) return "month_1";

  if (k === "month_2" || k === "month2" || k === "2" || k === "m2")
    return "month_2";

  if (
    k === "month_3_plus" ||
    k === "month_3+" ||
    k === "month3+" ||
    k === "month_3" ||
    k === "month3" ||
    k === "3" ||
    k === "m3"
  )
    return "month_3_plus";

  if (k === "month_1" || k === "month1" || k === "1" || k === "m1")
    return "month_1";

  // Unknown values default to Month 1 (so existing templates don't break)
  return "month_1";
}

/**
 * IMPORTANT:
 * Titles here are BASE titles only (no "+").
 * The "+” is added dynamically to the LAST phase that actually exists.
 */
function phaseTitleFromKey(key: ProposalPhaseKey) {
  if (key === "month_1") return "Month 1";
  if (key === "month_2") return "Month 2";
  return "Month 3";
}

function addPlusToLastPhase(phases: ProposalPhase[]): ProposalPhase[] {
  if (!phases.length) return phases;

  const lastIndex = phases.length - 1;

  return phases.map((ph, idx) => ({
    ...ph,
    title: idx === lastIndex ? `${ph.title}+` : ph.title,
  }));
}

function groupTitleFromKey(key: string) {
  const k = String(key ?? "").trim().toLowerCase();
  if (!k) return "";

  // Normalize common buckets
  if (k === "setup") return "Setup";
  if (k === "management") return "Management";
  if (k === "reporting") return "Reporting";
  if (k === "general") return "General";

  // Generic title-case fallback
  return k
    .split(/[-_ ]+/g)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function cloneGroup(g: ProposalGroup): ProposalGroup {
  return {
    key: g.key,
    title: g.title,
    items: (g.items ?? []).map((it) => ({ ...it })),
  };
}

/**
 * Reporting should appear in every month.
 * - We treat Reporting as a "recurring group" and replicate it across phases.
 * - This avoids duplicating DB rows and keeps template IDs canonical.
 */
function ensureReportingInAllPhases(phases: ProposalPhase[]): ProposalPhase[] {
  // Find the first reporting group that exists anywhere
  let reporting: ProposalGroup | null = null;

  for (const ph of phases) {
    const g = (ph.groups ?? []).find((x) => x.key === "reporting");
    if (g) {
      reporting = g;
      break;
    }
  }

  if (!reporting) return phases;

  return phases.map((ph) => {
    const hasReporting = (ph.groups ?? []).some((g) => g.key === "reporting");
    if (hasReporting) return ph;

    return {
      ...ph,
      groups: [...(ph.groups ?? []), cloneGroup(reporting!)],
    };
  });
}

/**
 * Backwards compatible:
 * - If your template items don't have a `phase` field yet, everything goes into Month 1.
 * - If you add `phase` to proposal_task_templates, it will auto-separate into Month 1/2/3.
 * - The LAST phase returned is always displayed as "Month N+".
 */
export function buildPhasesFromTemplate(
  templateItems: any[],
  rules: any[],
  budget: number | null
): ProposalPhase[] {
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
    const rSpan = (r.max_budget ?? Infinity) - (r.min_budget ?? -Infinity);

    if (rSpan < prevSpan) ruleByTemplate.set(r.template_id, r);
  }

  // phases -> groups
  const phases = new Map<ProposalPhaseKey, Map<string, ProposalGroup>>();

  function ensurePhase(phaseKey: ProposalPhaseKey) {
    if (!phases.has(phaseKey)) phases.set(phaseKey, new Map());
    return phases.get(phaseKey)!;
  }

  for (const t of templateItems) {
    const r = ruleByTemplate.get(t.id);

    let included = true;
    let qty: number | null = t.has_quantity ? 1 : null;

    if (r) {
      if (typeof r.included === "boolean") included = r.included;
      if (r.quantity != null) qty = Number(r.quantity);
    }

    const phaseKey = normalizePhaseKey((t as any)?.phase);
    const rawKey = (t as any)?.group_key;
    const groupKey =
      rawKey && String(rawKey).trim() ? String(rawKey).trim() : "general";

    const phaseGroups = ensurePhase(phaseKey);

    if (!phaseGroups.has(groupKey)) {
      phaseGroups.set(groupKey, {
        key: groupKey,
        title: groupTitleFromKey(groupKey),
        items: [],
      });
    }

    phaseGroups.get(groupKey)!.items.push({
      template_id: t.id,
      label: t.label,
      qty,
      unit: t.unit,
      included,
    });
  }

  // Only return phases that actually have groups/items
  const out: ProposalPhase[] = [];
  const ordered: ProposalPhaseKey[] = ["month_1", "month_2", "month_3_plus"];

  for (const k of ordered) {
    const phaseGroups = phases.get(k);
    if (!phaseGroups) continue;

    const groupsArr = Array.from(phaseGroups.values());

    // filter out empty groups defensively (shouldn't happen)
    const nonEmpty = groupsArr.filter((g) => (g.items ?? []).length > 0);
    if (!nonEmpty.length) continue;

    out.push({
      key: k,
      title: phaseTitleFromKey(k), // base title only
      groups: nonEmpty,
    });
  }

  // ✅ Reporting appears in every month (if present in any month)
  const withReporting = ensureReportingInAllPhases(out);

  // ✅ Recurring services: last phase is "Month N+"
  return addPlusToLastPhase(withReporting);
}

/**
 * Compatibility wrapper so existing call-sites don't break.
 * - If you haven't updated the UI yet, it will still render "Month 1" groups only.
 * - Once the UI is updated, switch to buildPhasesFromTemplate().
 */
export function buildGroupsFromTemplate(
  templateItems: any[],
  rules: any[],
  budget: number | null
): ProposalGroup[] {
  const phases = buildPhasesFromTemplate(templateItems, rules, budget);
  const month1 = phases.find((p) => p.key === "month_1");
  return month1?.groups ?? [];
}
