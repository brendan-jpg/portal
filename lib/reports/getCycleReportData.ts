// lib/reports/getCycleReportData.ts
import { supabaseServer } from "@/lib/supabase/server";
import { getGa4TrafficSnapshotForCycleWindow, type Ga4TrafficSnapshot } from "@/lib/analytics/ga4Snapshot";

export type ReportData = {
  company: {
    id: string;
    name: string;
    ga4_property_id?: string | null;
  };
  project: {
    id: string;
    display_name: string;
  };
  cycle: {
    id: string;
    cycle_index: number | null;
    period_start: string;
    period_end: string; // exclusive
  };
  workGroups: {
    groupName: string;
    items: {
      taskId: string;
      label: string;
      quantity: number;
      links: { label: string; url: string }[];
    }[];
  }[];
  analytics: Ga4TrafficSnapshot | null;
};

type CompanyRow = {
  id: string;
  name: string | null;
  ga4_property_id: string | null;
};

// ...keep your other types/helpers...

export async function getCycleReportData(cycleId: string): Promise<ReportData> {
  const supabase = await supabaseServer();

  // 1) Load cycle (unchanged)
  const { data: cycle, error: cycleErr } = await supabase
    .from("project_cycles")
    .select("id, project_id, company_id, cycle_index, period_start, period_end")
    .eq("id", cycleId)
    .single();

  if (cycleErr) throw cycleErr;
  if (!cycle) throw new Error("Cycle not found.");

  // 2) Load project + company (add ga4_property_id)
  const [{ data: project, error: projectErr }, { data: company, error: companyErr }] =
    await Promise.all([
      supabase.from("projects").select("id, display_name").eq("id", cycle.project_id).single(),
      supabase
        .from("companies")
        .select("id, name, ga4_property_id")
        .eq("id", cycle.company_id)
        .single<CompanyRow>(),
    ]);

  if (projectErr) throw projectErr;
  if (companyErr) throw companyErr;
  if (!project) throw new Error("Project not found.");
  if (!company) throw new Error("Company not found.");

  // 3) Tasks + deliverables + grouping (KEEP YOUR CURRENT WORKING VERSION)
  // NOTE: you already learned your schema uses task_deliverables, and your joins can be flaky.
  // So do it the same way you did in ClientReportsPage (separate queries), not PostgREST joins.

  // ---- tasks
  const { data: tasksRaw, error: tasksErr } = await supabase
    .from("tasks")
    .select("id, project_id, task_type_id, quantity, completed, date_completed")
    .eq("project_id", cycle.project_id)
    .eq("completed", true)
    .not("task_type_id", "is", null)
    .not("date_completed", "is", null)
    .gte("date_completed", cycle.period_start)
    .lt("date_completed", cycle.period_end);

  if (tasksErr) throw new Error(`Failed to load tasks: ${tasksErr.message}`);
  const tasksAll = tasksRaw ?? [];

  // ---- deliverables
  const taskIds = tasksAll.map((t: any) => t.id);
  let deliverablesAll: any[] = [];

  if (taskIds.length) {
    const { data: delivsRaw, error: delivsErr } = await supabase
      .from("task_deliverables")
      .select("id, task_id, label, url, created_at")
      .in("task_id", taskIds)
      .order("created_at", { ascending: false });

    if (delivsErr) throw new Error(`Failed to load deliverables: ${delivsErr.message}`);
    deliverablesAll = delivsRaw ?? [];
  }

  const deliverablesByTaskId: Record<string, { label: string | null; url: string }[]> = {};
  for (const d of deliverablesAll) {
    (deliverablesByTaskId[d.task_id] ??= []).push({ label: d.label ?? null, url: d.url });
  }

  // ---- task types + groups
  const typeIds = Array.from(new Set(tasksAll.map((t: any) => t.task_type_id).filter(Boolean)));
  const typesById: Record<string, { typeName: string; groupName: string }> = {};

  if (typeIds.length) {
    const { data: typesRaw, error: typesErr } = await supabase
      .from("task_types")
      .select(`id, name, task_group_id, task_group:task_group_id (id, name)`)
      .in("id", typeIds);

    if (typesErr) throw new Error(`Failed to load task types: ${typesErr.message}`);

    for (const r of typesRaw ?? []) {
      const typeName = (r.name ?? "").trim() || "Untitled task type";
      const groupName = ((r as any).task_group?.name ?? "").trim() || "Work completed";
      typesById[r.id] = { typeName, groupName };
    }
  }

  // ---- build workGroups
  const agg: Record<
    string,
    Record<
      string,
      { taskTypeName: string; qty: number; links: { label: string | null; url: string }[]; seen: Set<string> }
    >
  > = {};

  for (const t of tasksAll) {
    const typeId = (t as any).task_type_id as string | null;
    if (!typeId) continue;

    const meta = typesById[typeId];
    const groupName = meta?.groupName ?? "Work completed";
    const typeName = meta?.typeName ?? "Untitled task type";

    agg[groupName] ??= {};
    agg[groupName][typeId] ??= { taskTypeName: typeName, qty: 0, links: [], seen: new Set<string>() };

    const bucket = agg[groupName][typeId];

    const q = (t as any).quantity;
    bucket.qty += typeof q === "number" && Number.isFinite(q) && q > 0 ? q : 1;

    const links = deliverablesByTaskId[(t as any).id] ?? [];
    for (const l of links) {
      if (!l.url) continue;
      if (bucket.seen.has(l.url)) continue;
      bucket.seen.add(l.url);
      bucket.links.push(l);
    }
  }

  const workGroups = Object.entries(agg)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([groupName, typeMap]) => ({
      groupName,
      items: Object.entries(typeMap)
        .sort(([, a], [, b]) => a.taskTypeName.localeCompare(b.taskTypeName))
        .map(([taskTypeId, x]) => ({
          taskId: taskTypeId,
          label: x.taskTypeName,
          quantity: x.qty,
          links: x.links.map((l) => ({ label: (l.label ?? "").trim() || "Link", url: l.url })),
        })),
    }));

  // 4) GA4 snapshot (cycle window)
  const analytics = await getGa4TrafficSnapshotForCycleWindow({
    ga4PropertyId: company.ga4_property_id,
    periodStart: cycle.period_start,
    periodEndExclusive: cycle.period_end,
    topLimit: 10,
  }).catch(() => null);

  return {
    company: {
      id: company.id,
      name: (company.name ?? "").trim() || "Company",
      ga4_property_id: company.ga4_property_id,
    },
    project: {
      id: project.id,
      display_name: (project.display_name ?? "").trim() || "Project",
    },
    cycle: {
      id: cycle.id,
      cycle_index: cycle.cycle_index ?? null,
      period_start: cycle.period_start,
      period_end: cycle.period_end,
    },
    workGroups,
    analytics,
  };
}
