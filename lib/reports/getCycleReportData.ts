// lib/reports/getCycleReportData.ts
import { supabaseServer } from "@/lib/supabase/server";

export type ReportData = {
  company: {
    id: string;
    name: string;
  };
  project: {
    id: string;
    display_name: string;
  };
  cycle: {
    id: string;
    cycle_index: number | null;
    period_start: string; // YYYY-MM-DD
    period_end: string; // YYYY-MM-DD (exclusive)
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
};

type CycleRow = {
  id: string;
  project_id: string;
  company_id: string;
  cycle_index: number | null;
  period_start: string;
  period_end: string; // exclusive
};

type ProjectRow = {
  id: string;
  display_name: string | null;
};

type CompanyRow = {
  id: string;
  name: string | null;
};

type TaskRow = {
  id: string;
  project_id: string | null;
  task_type_id: string | null;
  quantity: number | null;
  completed: boolean | null;
  date_completed: string | null;
};

type TaskDeliverableRow = {
  id: string;
  task_id: string;
  label: string | null;
  url: string;
};

type TaskTypeRow = {
  id: string;
  name: string | null;
  task_group_id: string | null;
};

type TaskGroupRow = {
  id: string;
  name: string | null;
};

function n(v: number | null | undefined) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function s(v: string | null | undefined) {
  return (v ?? "").trim();
}

function chunk<T>(arr: T[], size = 200) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Loads everything needed to build a PDF report for a single cycle.
 * IMPORTANT: We do not rely on PostgREST relationship joins.
 */
export async function getCycleReportData(cycleId: string): Promise<ReportData> {
  const supabase = await supabaseServer();

  // 1) Load cycle
  const { data: cycle, error: cycleErr } = await supabase
    .from("project_cycles")
    .select("id, project_id, company_id, cycle_index, period_start, period_end")
    .eq("id", cycleId)
    .single<CycleRow>();

  if (cycleErr) throw cycleErr;
  if (!cycle) throw new Error("Cycle not found.");

  // 2) Load project + company
  const [{ data: project, error: projectErr }, { data: company, error: companyErr }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("id, display_name")
        .eq("id", cycle.project_id)
        .single<ProjectRow>(),
      supabase
        .from("companies")
        .select("id, name")
        .eq("id", cycle.company_id)
        .single<CompanyRow>(),
    ]);

  if (projectErr) throw projectErr;
  if (companyErr) throw companyErr;
  if (!project) throw new Error("Project not found.");
  if (!company) throw new Error("Company not found.");

  // 3) Tasks completed in [period_start, period_end)
  const { data: tasks, error: tasksErr } = await supabase
    .from("tasks")
    .select("id, project_id, task_type_id, quantity, completed, date_completed")
    .eq("project_id", cycle.project_id)
    .eq("completed", true)
    .gte("date_completed", cycle.period_start)
    .lt("date_completed", cycle.period_end)
    .order("date_completed", { ascending: true })
    .returns<TaskRow[]>();

  if (tasksErr) throw tasksErr;

  const taskIds = (tasks ?? []).map((t) => t.id);
  const taskTypeIds = Array.from(
    new Set((tasks ?? []).map((t) => t.task_type_id).filter(Boolean) as string[])
  );

  // 4) Deliverables for those tasks (task_deliverables)
  const deliverablesByTaskId = new Map<string, TaskDeliverableRow[]>();

  if (taskIds.length) {
    for (const ids of chunk(taskIds, 200)) {
      const { data: dels, error: delErr } = await supabase
        .from("task_deliverables")
        .select("id, task_id, label, url")
        .in("task_id", ids)
        .returns<TaskDeliverableRow[]>();

      if (delErr) throw delErr;

      for (const d of dels ?? []) {
        const list = deliverablesByTaskId.get(d.task_id) ?? [];
        list.push(d);
        deliverablesByTaskId.set(d.task_id, list);
      }
    }
  }

  // 5) Task types
  const taskTypeById = new Map<string, TaskTypeRow>();

  if (taskTypeIds.length) {
    for (const ids of chunk(taskTypeIds, 200)) {
      const { data: tts, error: ttErr } = await supabase
        .from("task_types")
        .select("id, name, task_group_id")
        .in("id", ids)
        .returns<TaskTypeRow[]>();

      if (ttErr) throw ttErr;

      for (const tt of tts ?? []) taskTypeById.set(tt.id, tt);
    }
  }

  // 6) Task groups
  const taskGroupIds = Array.from(
    new Set(
      Array.from(taskTypeById.values())
        .map((tt) => tt.task_group_id)
        .filter(Boolean) as string[]
    )
  );

  const taskGroupById = new Map<string, TaskGroupRow>();

  if (taskGroupIds.length) {
    for (const ids of chunk(taskGroupIds, 200)) {
      const { data: tgs, error: tgErr } = await supabase
        .from("task_groups")
        .select("id, name")
        .in("id", ids)
        .returns<TaskGroupRow[]>();

      if (tgErr) throw tgErr;

      for (const tg of tgs ?? []) taskGroupById.set(tg.id, tg);
    }
  }

  // 7) Group output
  const groupsMap = new Map<
    string,
    {
      groupName: string;
      items: {
        taskId: string;
        label: string;
        quantity: number;
        links: { label: string; url: string }[];
      }[];
    }
  >();

  for (const t of tasks ?? []) {
    const tt = t.task_type_id ? taskTypeById.get(t.task_type_id) : undefined;
    const tg = tt?.task_group_id ? taskGroupById.get(tt.task_group_id) : undefined;

    const groupName = s(tg?.name) || s(tt?.name) || "Work Completed";
    const label = s(tt?.name) || "Task";
    const quantity = n(t.quantity) || 1;

    const links = (deliverablesByTaskId.get(t.id) ?? [])
      .filter((d) => !!s(d.url))
      .map((d) => ({
        label: s(d.label) || "Link",
        url: d.url,
      }));

    const g = groupsMap.get(groupName) ?? { groupName, items: [] };
    g.items.push({ taskId: t.id, label, quantity, links });
    groupsMap.set(groupName, g);
  }

  const workGroups = Array.from(groupsMap.values()).sort((a, b) =>
    a.groupName.localeCompare(b.groupName)
  );

  return {
    company: {
      id: company.id,
      name: s(company.name) || "Company",
    },
    project: {
      id: project.id,
      display_name: s(project.display_name) || "Project",
    },
    cycle: {
      id: cycle.id,
      cycle_index: cycle.cycle_index ?? null,
      period_start: cycle.period_start,
      period_end: cycle.period_end,
    },
    workGroups,
  };
}
