// components/reports/client/ClientReportsPage.tsx

import * as React from "react";
import { supabaseServer } from "@/lib/supabase/server";
import ClientReportsView from "./ClientReportsView";

type ProjectRow = {
  id: string;
  company_id: string | null;
  display_name: string | null;
  start_date: string | null;
  status: string | null;
};

type CycleRow = {
  id: string;
  project_id: string;
  company_id: string;
  cycle_index: number;
  period_start: string;
  period_end: string;
};

type TaskRow = {
  id: string;
  project_id: string | null;
  task_type_id: string | null;
  quantity: number | null;
  completed: boolean | null;
  date_completed: string | null;
};

type DeliverableRow = {
  id: string;
  task_id: string;
  label: string | null;
  url: string;
  created_at: string;
};

type TaskTypeJoinRow = {
  id: string;
  name: string | null;
  task_group_id: string | null;
  task_group: { id: string; name: string | null } | null; // Changed from array to object
};

type ReportRow = {
  id: string;
  cycle_id: string;
  video_url: string | null;
  pdf_file_id: string | null;
  summary: string | null;
  pdf_file: {
    id: string;
    bucket: string;
    path: string;
    filename: string;
  } | null;
};

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

function qtyOf(t: TaskRow) {
  const q = t.quantity;
  return typeof q === "number" && Number.isFinite(q) && q > 0 ? q : 1;
}

function inCycle(dateIso: string, startDate: string, endDateExclusive: string) {
  const d = new Date(dateIso).getTime();
  const a = new Date(startDate).getTime();
  const b = new Date(endDateExclusive).getTime();
  return d >= a && d < b;
}

export type CycleItem = {
  taskTypeName: string;
  qty: number;
  links: { label: string | null; url: string }[];
};

export type CycleGroup = {
  groupName: string;
  items: CycleItem[];
};

export type CycleReportData = {
  cycleId: string;
  cycleIndex: number;
  periodStart: string;
  periodEnd: string;
  totalCompletedTasks: number;
  groups: CycleGroup[];
  pdfUrl: string | null;
  videoUrl: string | null;
  summary: string | null;
};

export default async function ClientReportsPage({
  companyIds,
}: {
  companyIds: string[];
}) {
  const supabase = await supabaseServer();

  // 1) Active projects
  const { data: projectsRaw, error: projectsErr } = await supabase
    .from("projects")
    .select("id, company_id, display_name, start_date, status")
    .in("company_id", companyIds)
    .order("start_date", { ascending: false });

  if (projectsErr) throw new Error(`Failed to load projects: ${projectsErr.message}`);

  const projectsAll = (projectsRaw ?? []) as ProjectRow[];
  const activeProjects = projectsAll.filter((p) => (p.status ?? "active") === "active");
  const project = activeProjects[0] ?? null;

  if (!project) {
    return (
      <div className="page-grid" data-entity="base">
        <div className="page-main">
          <div className="modules-grid">
            <section className="module-card" data-entity="base">
              <div className="module-card__top">
                <div className="module-card__title">Reports</div>
                <div className="module-card__kicker">Client</div>
              </div>
              <div className="module-card__body">
                <div className="module-metric-row">
                  <div className="module-metric-label">Status</div>
                  <div className="module-metric-value muted">No active projects.</div>
                </div>
              </div>
            </section>
          </div>
        </div>
        <div className="page-side" />
      </div>
    );
  }

  // 2) Cycles
  const { data: cyclesRaw, error: cyclesErr } = await supabase
    .from("project_cycles")
    .select("id, project_id, company_id, cycle_index, period_start, period_end")
    .eq("project_id", project.id)
    .order("cycle_index", { ascending: true });

  if (cyclesErr) throw new Error(`Failed to load cycles: ${cyclesErr.message}`);
  const cycles = (cyclesRaw ?? []) as CycleRow[];

  // 2b) Load reports
  const cycleIds = cycles.map((c) => c.id);
  let reportsById: Record<string, ReportRow> = {};

  if (cycleIds.length) {
    const { data: reportsRaw, error: reportsErr } = await supabase
      .from("reports")
      .select(`
        id,
        cycle_id,
        video_url,
        pdf_file_id,
        summary,
        pdf_file:company_files!pdf_file_id (
          id,
          bucket,
          path,
          filename
        )
      `)
      .in("cycle_id", cycleIds);

    if (reportsErr) throw new Error(`Failed to load reports: ${reportsErr.message}`);

    const reports = (reportsRaw ?? []) as unknown as ReportRow[];
    for (const r of reports) {
      reportsById[r.cycle_id] = r;
    }
  }

// 3) Tasks
const { data: tasksRaw, error: tasksErr } = await supabase
  .from("tasks")
  .select("id, project_id, task_type_id, quantity, completed, date_completed")
  .eq("project_id", project.id)
  .eq("completed", true)
  .not("task_type_id", "is", null)
  .not("date_completed", "is", null);

if (tasksErr) throw new Error(`Failed to load tasks: ${tasksErr.message}`);
const tasksAll = (tasksRaw ?? []) as TaskRow[];

  // 4) Deliverables
  const taskIds = tasksAll.map((t) => t.id);
  let deliverablesAll: DeliverableRow[] = [];

  if (taskIds.length) {
    const { data: delivsRaw, error: delivsErr } = await supabase
      .from("task_deliverables")
      .select("id, task_id, label, url, created_at")
      .in("task_id", taskIds)
      .order("created_at", { ascending: false });

    if (delivsErr) throw new Error(`Failed to load deliverables: ${delivsErr.message}`);
    deliverablesAll = (delivsRaw ?? []) as DeliverableRow[];
  }

  const deliverablesByTaskId: Record<string, { label: string | null; url: string }[]> = {};
  for (const d of deliverablesAll) {
    const label = clean(d.label);
    (deliverablesByTaskId[d.task_id] ??= []).push({ label, url: d.url });
  }

  // 5) Task types
  const typeIds = Array.from(new Set(tasksAll.map((t) => t.task_type_id!).filter(Boolean)));
  const typesById: Record<string, { typeName: string; groupName: string }> = {};

  if (typeIds.length) {
    const { data: typesRaw, error: typesErr } = await supabase
      .from("task_types")
      .select(`
        id,
        name,
        task_group_id,
        task_group:task_group_id (id, name)
      `)
      .in("id", typeIds);

    if (typesErr) throw new Error(`Failed to load task types: ${typesErr.message}`);

    const rows = (typesRaw ?? []) as unknown as TaskTypeJoinRow[];
    for (const r of rows) {
      const typeName = clean(r.name) ?? "Untitled task type";
      const groupName = clean(r.task_group?.name) ?? "Work completed"; // Removed [0]
      typesById[r.id] = { typeName, groupName };
    }
  }

  // 6) Build cycle data
  const cycleData: CycleReportData[] = cycles.map((c) => {
    const tasksInCycle = tasksAll.filter((t) => {
      const dc = clean(t.date_completed);
      return dc ? inCycle(dc, c.period_start, c.period_end) : false;
    });

    const agg: Record<string, Record<string, {
      taskTypeName: string;
      qty: number;
      links: { label: string | null; url: string }[];
      seen: Set<string>;
    }>> = {};

    for (const t of tasksInCycle) {
      const typeId = t.task_type_id;
      if (!typeId) continue;

      const meta = typesById[typeId];
      const groupName = meta?.groupName ?? "Work completed";
      const typeName = meta?.typeName ?? "Untitled task type";

      agg[groupName] ??= {};
      agg[groupName][typeId] ??= {
        taskTypeName: typeName,
        qty: 0,
        links: [],
        seen: new Set<string>(),
      };

      const bucket = agg[groupName][typeId];
      bucket.qty += qtyOf(t);

      const links = deliverablesByTaskId[t.id] ?? [];
      for (const l of links) {
        if (bucket.seen.has(l.url)) continue;
        bucket.seen.add(l.url);
        bucket.links.push(l);
      }
    }

    const groups: CycleGroup[] = Object.entries(agg)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([groupName, typeMap]) => {
        const items: CycleItem[] = Object.values(typeMap)
          .sort((a, b) => a.taskTypeName.localeCompare(b.taskTypeName))
          .map(({ taskTypeName, qty, links }) => ({ taskTypeName, qty, links }));
        return { groupName, items };
      });

    const report = reportsById[c.id];
    let pdfUrl: string | null = null;

    if (report?.pdf_file) {
      const { data } = supabase.storage
        .from(report.pdf_file.bucket)
        .getPublicUrl(report.pdf_file.path);
      pdfUrl = data.publicUrl;
    }

    return {
      cycleId: c.id,
      cycleIndex: c.cycle_index,
      periodStart: c.period_start,
      periodEnd: c.period_end,
      totalCompletedTasks: tasksInCycle.length,
      groups,
      pdfUrl,
      videoUrl: report?.video_url ?? null,
      summary: report?.summary ?? null,
    };
  });

  return (
    <ClientReportsView
      project={{
        id: project.id,
        displayName: clean(project.display_name) ?? "Project",
        startDate: project.start_date,
      }}
      cycles={cycleData}
    />
  );
}