// components/reports/client/ClientReportsView.tsx
"use client";

import * as React from "react";
import type { CycleReportData } from "./ClientReportsPage";

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

function fmtDate(dateStr: string | null | undefined) {
  const s = clean(dateStr);
  if (!s) return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function fmtRange(startStr: string, endStr: string) {
  const a = new Date(startStr);
  const b = new Date(endStr);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return `${startStr} – ${endStr}`;
  const endInclusive = new Date(b);
  endInclusive.setDate(endInclusive.getDate() - 1);
  return `${a.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${endInclusive.toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: "numeric" }
  )}`;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ fontWeight: 800, marginBottom: 8 }}>{children}</div>;
}

export default function ClientReportsView({
  project,
  cycles,
}: {
  project: { id: string; displayName: string; startDate: string | null };
  cycles: CycleReportData[];
}) {
  const defaultIndex = cycles.length ? cycles[cycles.length - 1].cycleIndex : 1;
  const [selected, setSelected] = React.useState<number>(defaultIndex);

  const selectedCycle = React.useMemo(
    () => cycles.find((c) => c.cycleIndex === selected) ?? cycles[cycles.length - 1] ?? null,
    [cycles, selected]
  );

  return (
    <div className="page-grid" data-entity="base">
      <div className="page-main">
        <div className="modules-grid-2">
          {/* ===== Top-level header (outside of the cycle card) ===== */}
          <section className="module-card" data-entity="base">
            <div className="module-card__top">
              <div className="module-card__title">{project.displayName}</div>
              <div className="module-metric-label-value-wrap">
                <div className="module-card-title-label">Started:</div>
                <div className="module-metric-value">{fmtDate(project.startDate)}</div>
                </div>
            </div>

            <div className="module-card__body">
              <div className="module-metric-row">
              </div>

              <div className="module-metric-row" style={{ alignItems: "flex-start" }}>
                <div className="module-metric-label">Months</div>
                <div className="module-metric-value">
<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
  {cycles.length ? (
    cycles.map((c) => (
      <button
        key={c.cycleId}
        type="button"
        className={`data-cycle ${
          c.cycleIndex === selected ? "is-active" : ""
        }`}
        onClick={() => setSelected(c.cycleIndex)}
      >
        Month {c.cycleIndex}
      </button>
    ))
  ) : (
    <span className="muted">No cycles found.</span>
  )}
</div>

                </div>
              </div>
            </div>
          </section>

          {/* ===== One card/container that holds EVERYTHING for the selected month ===== */}
          <section className="module-card" data-entity="base">
            <div className="module-card__top">
              <div className="module-card__title">
                {selectedCycle ? `Month ${selectedCycle.cycleIndex}` : "Month"}
              </div>
              <div className="module-card__kicker">Billing cycle • Work • Assets</div>
            </div>

            <div className="module-card__body">
              {!selectedCycle ? (
                <div className="muted">No cycle selected.</div>
              ) : (
                <div style={{ display: "grid", gap: 18 }}>
                  {/* Billing cycle */}
                  <div>
                    <SectionTitle>Billing cycle</SectionTitle>

                    <div className="module-metric-row">
                      <div className="module-metric-label">Period</div>
                      <div className="module-metric-value">
                        {fmtRange(selectedCycle.periodStart, selectedCycle.periodEnd)}
                      </div>
                    </div>

                    <div className="module-metric-row">
                      <div className="module-metric-label">Tasks completed</div>
                      <div className="module-metric-value">{selectedCycle.totalCompletedTasks}</div>
                    </div>
                  </div>

                  {/* Work completed (with links) */}
                  <div>
                    <SectionTitle>Work completed</SectionTitle>

                    {!selectedCycle.groups.length ? (
                      <div className="muted">No completed task types in this cycle yet.</div>
                    ) : (
                      <div style={{ display: "grid", gap: 14 }}>
                        {selectedCycle.groups.map((g) => (
                          <div key={g.groupName}>
                            <div style={{ fontWeight: 800, marginBottom: 8 }}>{g.groupName}</div>

                            <div style={{ display: "grid", gap: 10 }}>
                              {g.items.map((it) => (
                                <div
                                  key={`${g.groupName}-${it.taskTypeName}`}
                                  className="module-metric-row"
                                  style={{ alignItems: "flex-start" }}
                                >
                                  <div className="module-metric-label">
                                    {it.qty}× {it.taskTypeName}
                                  </div>

                                  <div className="module-metric-value">
                                    {it.links.length ? (
                                      <ul className="bullets" style={{ margin: 0, paddingLeft: 18 }}>
                                        {it.links.slice(0, 10).map((l, idx) => (
                                          <li key={`${l.url}-${idx}`}>
                                            <a href={l.url} target="_blank" rel="noreferrer">
                                              {clean(l.label) ?? l.url}
                                            </a>
                                          </li>
                                        ))}
                                        {it.links.length > 10 ? <li className="muted">…and more</li> : null}
                                      </ul>
                                    ) : (
                                      <span className="muted">No links yet.</span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* PDF report */}
                  <div>
                    <SectionTitle>PDF report</SectionTitle>
                    <div className="module-metric-row">
                      <div className="module-metric-label">PDF</div>
                      <div className="module-metric-value muted">
                        Next step: store PDF in <code>company_files</code> and link via{" "}
                        <code>project_cycle_reports.pdf_file_id</code>
                      </div>
                    </div>
                  </div>

                  {/* Video report embed */}
                  <div>
                    <SectionTitle>Video report</SectionTitle>
                    <div className="module-metric-row" style={{ alignItems: "flex-start" }}>
                      <div className="module-metric-label">Video</div>
                      <div className="module-metric-value muted">
                        Next step: store Loom on <code>project_cycle_reports.video_url</code>
                        {/* Later: render an iframe when video_url exists */}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="page-side" />
    </div>
  );
}
