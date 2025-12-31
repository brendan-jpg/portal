"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Task } from "@/lib/tasks/types";
import Select from "@/components/ui/Select";

type Option = { id: string; label: string };

type BaseProps = {
  task: Task;

  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];

  defaultExpanded?: boolean;

  // pass from server (tasks/page.tsx) -> TasksClient -> TasksList -> InlineTaskCard
  roleSlug?: string | null;
};

type EditProps = {
  mode?: "edit";
  onPatchTask: (taskId: string, patch: Partial<Task>) => void;
  onDraftChange?: never;
  onCreate?: never;
  onCancel?: never;
};

type CreateProps = {
  mode: "create";
  onPatchTask?: never;

  // In create mode we mutate a draft in parent state
  onDraftChange: (patch: Partial<Task>) => void;

  // Called when user hits Create
  onCreate?: () => Promise<void> | void;

  /**
   * Back-compat only: keep prop so callers don't break,
   * but we intentionally do NOT render a Cancel button anymore.
   */
  onCancel?: () => void;
};

type Props = BaseProps & (EditProps | CreateProps);

function formatMMDD(d: string | null | undefined) {
  if (!d) return "";
  const s = String(d).slice(0, 10);
  const [yyyy, mm, dd] = s.split("-");
  if (!yyyy || !mm || !dd) return s;
  return `${mm}/${dd}`;
}

function toDateInputValue(d: unknown): string {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  if (d instanceof Date && !Number.isNaN(d.getTime()))
    return d.toISOString().slice(0, 10);
  return "";
}

function findOptionById(options: Option[], id?: string | null) {
  if (!id) return null;
  return options.find((o) => String(o.id) === String(id)) ?? null;
}

function findOptionByLabel(options: Option[], label: string) {
  const needle = (label ?? "").trim().toLowerCase();
  if (!needle) return null;
  return (
    options.find((o) => (o.label ?? "").trim().toLowerCase() === needle) ?? null
  );
}

const HOUR_OPTIONS = ["0", "1", "2", "3", "4"];
const MINUTE_OPTIONS = [
  "0",
  "5",
  "10",
  "15",
  "20",
  "25",
  "30",
  "35",
  "40",
  "45",
  "50",
  "55",
];

/** Your enum values in Supabase */
type TaskFrequency = "none" | "daily" | "weekly" | "monthly";
const FREQ_OPTIONS: { value: TaskFrequency; label: string }[] = [
  { value: "none", label: "None" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

function toInt(v: any) {
  const n = parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

function normalizeFrequency(v: unknown): TaskFrequency {
  const s = String(v ?? "").trim().toLowerCase();
  if (s === "daily" || s === "weekly" || s === "monthly" || s === "none")
    return s;
  // If you have old rows w/ null/empty, coerce to none
  return "none";
}

export default function InlineTaskCard({
  task,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  defaultExpanded = false,
  roleSlug,

  mode = "edit",

  // edit
  onPatchTask,

  // create
  onDraftChange,
  onCreate,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancel,
}: Props) {
  const isCreate = mode === "create";
  const [expanded, setExpanded] = React.useState(
    Boolean(defaultExpanded) || isCreate
  );

  const isContractor = roleSlug === "contractor";

  // message that shows in the BAR (right side) and fades out
  const [barError, setBarError] = React.useState<string>("");
  const [barErrorVisible, setBarErrorVisible] = React.useState(false);
  const barErrorTimerRef = React.useRef<number | null>(null);

  // transient red outline ONLY while the bar error is visible
  const showTimeDanger = isContractor && barErrorVisible;

  function showBarError(msg: string) {
    // clear any prior timer
    if (barErrorTimerRef.current) {
      window.clearTimeout(barErrorTimerRef.current);
      barErrorTimerRef.current = null;
    }

    setBarError(msg);
    setBarErrorVisible(true);

    // fade out after a few seconds
    barErrorTimerRef.current = window.setTimeout(() => {
      setBarErrorVisible(false);
      // clear text after fade window, so you can animate opacity in CSS if you want
      window.setTimeout(() => setBarError(""), 250);
    }, 2600);
  }

  React.useEffect(() => {
    return () => {
      if (barErrorTimerRef.current) {
        window.clearTimeout(barErrorTimerRef.current);
        barErrorTimerRef.current = null;
      }
    };
  }, []);

  function patch(p: Partial<Task>) {
    // any successful interaction clears the bar message immediately
    if (barError) {
      setBarErrorVisible(false);
      setBarError("");
    }

    if (isCreate) onDraftChange?.(p);
    else onPatchTask?.(task.id, p);
  }

  const projectLabel =
    task.project_name ??
    findOptionById(projectOptions, task.project_id)?.label ??
    "";

  const canonicalTaskTypeLabel =
    task.task_type_name ??
    findOptionById(taskTypeOptions, task.task_type_id)?.label ??
    "";

  const taskLabel = (canonicalTaskTypeLabel || task.task_type_custom || "").trim();

  /**
   * Typing fields: keep local while typing, commit on blur/Enter in edit mode.
   * In create mode: update draft via patch() and commits are no-ops.
   */
  const taskInputDraft = useInlineDraft<string>({
    value: String(taskLabel ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      commitTaskTypeFromInput(next);
    },
  });

  // Keep the inline-draft value synced when taskLabel changes due to selects/DB
  React.useEffect(() => {
    if (isCreate) {
      taskInputDraft.setDraft(String(taskLabel ?? ""));
    } else if (String(taskLabel ?? "") !== String(taskInputDraft.draft ?? "")) {
      taskInputDraft.setDraft(String(taskLabel ?? ""));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.task_type_id, task.task_type_custom, task.task_type_name]);

  function commitTaskTypeFromInput(value: string) {
    const raw = (value ?? "").trim();

    if (!raw) {
      patch({ task_type_id: null, task_type_custom: null });
      return;
    }

    const match = findOptionByLabel(taskTypeOptions, raw);

    if (match) patch({ task_type_id: match.id, task_type_custom: null });
    else patch({ task_type_id: null, task_type_custom: raw });
  }

  const qtyDraft = useInlineDraft<string>({
    value: String(task.quantity ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      const n = String(next ?? "").trim() === "" ? null : Number(next);
      patch({ quantity: Number.isFinite(n as any) ? (n as any) : null } as any);
    },
  });

  const descDraft = useInlineDraft<string>({
    value: String(task.description ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ description: normOptionalText(next) } as any);
    },
  });

  const linksDraft = useInlineDraft<string>({
    value: String(task.work_completed_links ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ work_completed_links: normOptionalText(next) } as any);
    },
  });

  const qty = task.quantity ?? 0;
  const dueShort = formatMMDD(task.due_date ?? null);

  const canCreate =
    isCreate &&
    (task.task_type_id != null ||
      (task.task_type_custom != null &&
        String(task.task_type_custom).trim() !== "") ||
      (taskInputDraft.draft ?? "").trim() !== "");

  // WP parity: selects default to "0" even if DB has null
  const hour = String(task.time_hour ?? "0");
  const minute = String(task.time_minute ?? "0");

  const hourVal = hour.trim() === "" ? null : toInt(hour);
  const minuteVal = minute.trim() === "" ? null : toInt(minute);

  const contractorTimeInvalid =
    isContractor &&
    (hourVal === null ||
      minuteVal === null ||
      (hourVal === 0 && minuteVal === 0));

  function handleToggleComplete(next: boolean) {
    if (next && contractorTimeInvalid) {
      showBarError("Enter time before completing.");
      return;
    }

    // Let server stamp date_completed + completed_by_user_id
    patch({ completed: next });
  }

  function stopBarToggle(e: React.SyntheticEvent) {
    e.stopPropagation();
  }

  const freqValue = normalizeFrequency(task.frequency);

  return (
    <div
      className="card task-card inline-editor"
      data-post={isCreate ? "draft" : task.id}
      aria-expanded={expanded ? "true" : "false"}
      data-mode={mode}
    >
      {/* NOTE: bar is ONE button so clicking empty bar toggles.
          We stopPropagation on time + checkbox so those don't toggle. */}
      <button
        type="button"
        className="task-card__bar"
        onClick={() => setExpanded((v) => !v)}
      >
        <span className="task-card__bar-left">
          <span className="task-card__icon task-icon">
            <Icon name="task" />
          </span>

          <span className="task-card__bar-title">
            <span className="task-card__qty">({qty})</span>
            <span className="task-card__dash"> - </span>

            <span className="task-card__task expander-text">
              {taskInputDraft.draft || "—"}
            </span>

            {projectLabel ? (
              <>
                <span className="task-card__pipe"> | </span>
                <span data-entity="project" className="task-card__project">
                  {projectLabel}
                </span>
              </>
            ) : null}
          </span>
        </span>

        <span className="task-card__bar-right">
          {/* Error message lives in the BAR and fades */}
          {barError ? (
            <span
              className="task-card__bar-error"
              role="alert"
              aria-live="polite"
              onClick={stopBarToggle}
              onMouseDown={stopBarToggle}
              style={{
                marginRight: 10,
                color: "var(--danger)",
                opacity: barErrorVisible ? 1 : 0,
                transition: "opacity 250ms ease",
                whiteSpace: "nowrap",
              }}
            >
              {barError}
            </span>
          ) : null}

          {/* Contractor-only time fields in the top bar */}
          {isContractor ? (
            <span
              className="task-card__time"
              onClick={stopBarToggle}
              onMouseDown={stopBarToggle}
              style={{ display: "inline-flex", gap: 6, alignItems: "center" }}
              title={showTimeDanger ? "Time is required before completing." : ""}
            >
              <select
                className="input task-time__hours"
                value={hour}
                onChange={(e) =>
                  patch({
                    time_hour: e.target.value,
                    time_minute: task.time_minute ?? "0",
                  })
                }
                aria-label="Hours"
                aria-required="true"
                style={{
                  width: 64,
                  padding: "6px 8px",
                  outline: showTimeDanger
                    ? "2px solid var(--danger, #c33)"
                    : undefined,
                }}
              >
                {HOUR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                className="input task-time__minutes"
                value={minute}
                onChange={(e) =>
                  patch({
                    time_minute: e.target.value,
                    time_hour: task.time_hour ?? "0",
                  })
                }
                aria-label="Minutes"
                aria-required="true"
                style={{
                  width: 72,
                  padding: "6px 8px",
                  outline: showTimeDanger
                    ? "2px solid var(--danger, #c33)"
                    : undefined,
                }}
              >
                {MINUTE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </span>
          ) : null}

          <span className="task-card__due">{dueShort}</span>

          {!isCreate ? (
            <span
              className="task-card__done"
              onClick={stopBarToggle}
              onMouseDown={stopBarToggle}
            >
              <input
                className="completed"
                type="checkbox"
                checked={Boolean(task.completed)}
                onChange={(e) => handleToggleComplete(e.target.checked)}
                aria-label="Mark complete"
              />
            </span>
          ) : null}
        </span>
      </button>

      {expanded ? (
        <div className="task-card__body">
          <div className="card__row__1">
            <div className="field">
              <div className="label">Qty</div>
              <input
                className="input"
                type="number"
                value={isCreate ? String(task.quantity ?? "") : qtyDraft.draft}
                onChange={(e) => {
                  const v = e.target.value;
                  if (isCreate) patch({ quantity: v ? Number(v) : null } as any);
                  else qtyDraft.setDraft(v);
                }}
                onFocus={isCreate ? undefined : qtyDraft.bind.onFocus}
                onBlur={isCreate ? undefined : qtyDraft.bind.onBlur}
                onKeyDown={isCreate ? undefined : qtyDraft.bind.onKeyDown}
              />
            </div>

            <div className="field">
              <div className="label">Task</div>
              <input
                className="input"
                list={`task-types-${isCreate ? "draft" : task.id}`}
                value={String(taskInputDraft.draft ?? "")}
                onChange={(e) => {
                  const v = e.target.value;
                  taskInputDraft.setDraft(v);
                }}
                onFocus={isCreate ? undefined : taskInputDraft.bind.onFocus}
                onBlur={() => {
                  if (isCreate) {
                    const raw = (taskInputDraft.draft ?? "").trim();
                    if (!raw)
                      patch({
                        task_type_id: null,
                        task_type_custom: null,
                      } as any);
                    else {
                      const match = findOptionByLabel(taskTypeOptions, raw);
                      if (match)
                        patch({
                          task_type_id: match.id,
                          task_type_custom: null,
                        } as any);
                      else
                        patch({
                          task_type_id: null,
                          task_type_custom: raw,
                        } as any);
                    }
                    return;
                  }
                  taskInputDraft.bind.onBlur();
                }}
                onKeyDown={(e) => {
                  if (isCreate) {
                    if (e.key === "Enter") (e.target as HTMLElement).blur();
                    if (e.key === "Escape") {
                      taskInputDraft.setDraft(String(taskLabel ?? ""));
                      (e.target as HTMLElement).blur();
                    }
                    return;
                  }
                  taskInputDraft.bind.onKeyDown(e);
                }}
                placeholder="Pick or type…"
              />
              <datalist id={`task-types-${isCreate ? "draft" : task.id}`}>
                {taskTypeOptions.map((o) => (
                  <option key={o.id} value={o.label} />
                ))}
              </datalist>
            </div>

            <div className="field">
              <div className="label">Project</div>
              <Select
                value={task.project_id ?? null}
                options={projectOptions.map((o) => ({
                  value: o.id,
                  label: o.label,
                }))}
                placeholder="—"
                onChange={(next) => patch({ project_id: next })}
              />
            </div>

            <div className="field">
              <div className="label">Due</div>
              <input
                className="input"
                type="date"
                value={toDateInputValue(task.due_date)}
                onChange={(e) => patch({ due_date: e.target.value || null })}
              />
            </div>

            <div className="field">
              <div className="label">Freq</div>
              <Select
                value={freqValue ?? null}
                options={FREQ_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
                placeholder="None"
                allowNull={false}
                onChange={(next) =>
                  patch({ frequency: normalizeFrequency(next) } as any)
                }
              />
            </div>

            <div className="field">
              <div className="label">Assignee</div>
              <Select
                value={task.owner_user_id ?? null}
                options={ownerOptions.map((o) => ({
                  value: o.id,
                  label: o.label,
                }))}
                placeholder="—"
                onChange={(next) => patch({ owner_user_id: next })}
              />
            </div>
          </div>

          <div className="field" style={{ marginTop: 12 }}>
            <div className="label">Description</div>
            <textarea
              className="input"
              rows={5}
              value={isCreate ? String(task.description ?? "") : descDraft.draft}
              onChange={(e) => {
                const v = e.target.value;
                if (isCreate) patch({ description: v || null } as any);
                else descDraft.setDraft(v);
              }}
              onFocus={isCreate ? undefined : descDraft.bind.onFocus}
              onBlur={isCreate ? undefined : descDraft.bind.onBlur}
              onKeyDown={isCreate ? undefined : descDraft.bind.onKeyDown}
            />
          </div>

          <div className="field" style={{ marginTop: 12 }}>
            <div className="label">Work completed links</div>
            <textarea
              className="input"
              rows={5}
              value={
                isCreate ? String(task.work_completed_links ?? "") : linksDraft.draft
              }
              placeholder="One URL per line"
              onChange={(e) => {
                const v = e.target.value;
                if (isCreate) patch({ work_completed_links: v || null } as any);
                else linksDraft.setDraft(v);
              }}
              onFocus={isCreate ? undefined : linksDraft.bind.onFocus}
              onBlur={isCreate ? undefined : linksDraft.bind.onBlur}
              onKeyDown={isCreate ? undefined : linksDraft.bind.onKeyDown}
            />
          </div>

          {isCreate ? (
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button
                type="button"
                className="create-btn"
                disabled={!canCreate}
                onClick={() => onCreate?.()}
              >
                Create
              </button>
            </div>
          ) : (
            <>
              <div className="field" style={{ marginTop: 12 }}>
                <textarea className="input" rows={2} placeholder="Add a comment..." />
              </div>

              <button type="button" className="create-btn btn--wide" style={{ marginTop: 10 }}>
                Add comment
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
