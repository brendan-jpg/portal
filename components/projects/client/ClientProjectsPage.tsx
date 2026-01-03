// components/projects/client/ClientProjectsPage.tsx
import * as React from "react";
import { supabaseServer } from "@/lib/supabase/server";

type ServiceJoin = {
  id: string;
  name: string | null;
};

type ProjectRow = {
  id: string;
  company_id: string | null;

  display_name: string | null;
  budget: number | null;
  start_date: string | null;

  // Supabase nested selects commonly come back as arrays
  service: ServiceJoin[];
};

type TaskRow = {
  id: string;
  project_id: string | null;
  name: string | null;
  completed: boolean | null;
};

function money(v: number | null | undefined) {
  const n = typeof v === "number" && Number.isFinite(v) ? v : 0;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

function fmtDate(dateStr: string | null | undefined) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function serviceLabel(p: ProjectRow) {
  const svc = p.service?.[0]?.name ?? null;
  return (svc ?? p.display_name ?? "—").trim() || "—";
}

export default async function ClientProjectsPage({
  companyIds,
}: {
  companyIds: string[];
}) {
  const supabase = await supabaseServer();

  // ===== Projects (scoped to client company) =====
  const { data: projectsRaw, error: projectsErr } = await supabase
    .from("projects")
    .select(
      `
      id,
      company_id,
      display_name,
      budget,
      start_date,
      service:service_category_id (
        id,
        name
      )
    `
    )
    .in("company_id", companyIds)
    .order("start_date", { ascending: false });

  if (projectsErr) {
    throw new Error(`Failed to load projects: ${projectsErr.message}`);
  }

  const projects = (projectsRaw ?? []) as unknown as ProjectRow[];
  const projectIds = projects.map((p) => p.id);

  // ===== Tasks (“what’s included”) =====
  let tasksByProject: Record<string, TaskRow[]> = {};

  if (projectIds.length) {
    const { data: tasksRaw, error: tasksErr } = await supabase
      .from("tasks")
      .select("id, project_id, name, completed")
      .in("project_id", projectIds)
      .order("created_at", { ascending: true });

    if (tasksErr) {
      throw new Error(`Failed to load tasks: ${tasksErr.message}`);
    }

    const tasks = (tasksRaw ?? []) as TaskRow[];
    for (const t of tasks) {
      if (!t.project_id) continue;
      (tasksByProject[t.project_id] ??= []).push(t);
    }
  }

  return (
    <div className="page-grid" data-entity="base">
      <div className="page-main">
        <div className="modules-grid">
          {projects.length ? (
            projects.map((p) => {
              const tasks = tasksByProject[p.id] ?? [];
              const ordered = [
                ...tasks.filter((t) => !t.completed),
                ...tasks.filter((t) => t.completed),
              ];

              return (
                <section key={p.id} className="module-card" data-entity="project">
                  <div className="module-card__top">
                    <div className="module-card__title">{serviceLabel(p)}</div>
                    <div className="module-card__kicker">Active</div>
                  </div>

                  <div className="module-card__body">
                    <div className="module-metric-row">
                      <div className="module-metric-label">Service</div>
                      <div className="module-metric-value">{serviceLabel(p)}</div>
                    </div>

                    <div className="module-metric-row">
                      <div className="module-metric-label">Budget</div>
                      <div className="module-metric-value">{money(p.budget)}</div>
                    </div>

                    <div className="module-metric-row">
                      <div className="module-metric-label">Date started</div>
                      <div className="module-metric-value">{fmtDate(p.start_date)}</div>
                    </div>

                    <div className="module-metric-row">
                      <div className="module-metric-label">Status</div>
                      <div className="module-metric-value">Active</div>
                    </div>

                    <div className="module-metric-row" style={{ alignItems: "flex-start" }}>
                      <div className="module-metric-label">What’s included</div>
                      <div className="module-metric-value">
                        {ordered.length ? (
                          <ul className="bullets" style={{ margin: 0, paddingLeft: 18 }}>
                            {ordered.slice(0, 12).map((t) => (
                              <li key={t.id}>
                                {(t.name ?? "").trim() || "Untitled task"}
                                {t.completed ? <span className="muted"> (done)</span> : null}
                              </li>
                            ))}
                            {ordered.length > 12 ? <li className="muted">…and more</li> : null}
                          </ul>
                        ) : (
                          <span className="muted">No tasks listed yet.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })
          ) : (
            <section className="module-card" data-entity="project">
              <div className="module-card__top">
                <div className="module-card__title">Projects</div>
                <div className="module-card__kicker">Client</div>
              </div>
              <div className="module-card__body">
                <div className="module-metric-row">
                  <div className="module-metric-label">Status</div>
                  <div className="module-metric-value muted">No projects found.</div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="page-side" />
    </div>
  );
}
