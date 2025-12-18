"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Task } from "@/lib/tasks/types";

type Option = { id: string; label: string };

type BaseProps = {
  task: Task;

  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];

  freqOptions?: Option[];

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

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

export default function InlineTaskCard({
  task,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  freqOptions,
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
  const [uiError, setUiError] = React.useState("");

  function patch(p: Partial<Task>) {
    setUiError("");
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
      // In create mode, keep draft aligned with whatever the parent draft is
      taskInputDraft.setDraft(String(taskLabel ?? ""));
    } else if (String(taskLabel ?? "") !== String(taskInputDraft.draft ?? "")) {
      // The hook already syncs when not editing, but this ensures the bar text
      // updates immediately if task type changes programmatically.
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

  const freqDraft = useInlineDraft<string>({
    value: String(task.frequency ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ frequency: normOptionalText(next) } as any);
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

  function toInt(v: any) {
    const n = parseInt(String(v ?? "").trim(), 10);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, n);
  }

  const hourVal = hour.trim() === "" ? null : toInt(hour);
  const minuteVal = minute.trim() === "" ? null : toInt(minute);

  const contractorTimeInvalid =
    isContractor &&
    (hourVal === null ||
      minuteVal === null ||
      (hourVal === 0 && minuteVal === 0));

  function handleToggleComplete(next: boolean) {
    if (next && contractorTimeInvalid) {
      setUiError("Enter time before completing.");
      if (!expanded) setExpanded(true);
      return;
    }

    // Let server stamp date_completed + completed_by_user_id
    patch({ completed: next });
  }

  function stopBarToggle(e: React.SyntheticEvent) {
    e.stopPropagation();
  }

  return (
    <div
      className="pm-card pm-task-card pm-inline-editor"
      data-post={isCreate ? "draft" : task.id}
      aria-expanded={expanded ? "true" : "false"}
      data-mode={mode}
    >
      <button
        type="button"
        className="pm-task-card__bar"
        onClick={() => setExpanded((v) => !v)}
      >
        <span className="pm-task-card__bar-left">
          <span className="pm-task-card__icon pm-task-icon">
            <Icon name="task" />
          </span>

          <span className="pm-task-card__bar-title">
            <span className="pm-task-card__qty">({qty})</span>
            <span className="pm-task-card__dash"> - </span>

            <span className="pm-task-card__task pm-expander-text">
              {taskInputDraft.draft || "—"}
            </span>

            {projectLabel ? (
              <>
                <span className="pm-task-card__pipe"> | </span>
                <span className="pm-task-card__project">{projectLabel}</span>
              </>
            ) : null}
          </span>
        </span>

        <span className="pm-task-card__bar-right">
          {/* Contractor-only time fields in the top bar */}
          {!isCreate && isContractor ? (
            <span
              className="pm-task-card__time"
              onClick={stopBarToggle}
              onMouseDown={stopBarToggle}
              style={{ display: "inline-flex", gap: 6, alignItems: "center" }}
            >
              <select
                className="pm-input pm-task-time__hours"
                value={hour}
                onChange={(e) =>
                  patch({
                    time_hour: e.target.value,
                    // safety: ensure minute isn't null if DB has old rows
                    time_minute: task.time_minute ?? "0",
                  })
                }
                aria-label="Hours"
                style={{ width: 64, padding: "6px 8px" }}
              >
                {HOUR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                className="pm-input pm-task-time__minutes"
                value={minute}
                onChange={(e) =>
                  patch({
                    time_minute: e.target.value,
                    // safety: ensure hour isn't null if DB has old rows
                    time_hour: task.time_hour ?? "0",
                  })
                }
                aria-label="Minutes"
                style={{ width: 72, padding: "6px 8px" }}
              >
                {MINUTE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </span>
          ) : null}

          <span className="pm-task-card__due">{dueShort}</span>

          {!isCreate ? (
            <span
              className="pm-task-card__done"
              onClick={stopBarToggle}
              onMouseDown={stopBarToggle}
            >
              <input
                className="pm-completed"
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
        <div className="pm-task-card__body">
          {uiError ? (
            <div
              className="pm-muted"
              style={{ marginBottom: 10, color: "var(--pm-danger, #c33)" }}
              role="alert"
            >
              {uiError}
            </div>
          ) : null}

          <div className="pm-card__row__1">
            <div className="pm-field">
              <div className="pm-label">Qty</div>
              <input
                className="pm-input"
                type="number"
                value={isCreate ? String(task.quantity ?? "") : qtyDraft.draft}
                onChange={(e) => {
                  const v = e.target.value;
                  if (isCreate) {
                    patch({ quantity: v ? Number(v) : null } as any);
                  } else {
                    qtyDraft.setDraft(v);
                  }
                }}
                onFocus={isCreate ? undefined : qtyDraft.bind.onFocus}
                onBlur={isCreate ? undefined : qtyDraft.bind.onBlur}
                onKeyDown={isCreate ? undefined : qtyDraft.bind.onKeyDown}
              />
            </div>

            <div className="pm-field">
              <div className="pm-label">Task</div>
              <input
                className="pm-input"
                list={`pm-task-types-${isCreate ? "draft" : task.id}`}
                value={isCreate ? String(taskInputDraft.draft ?? "") : taskInputDraft.draft}
                onChange={(e) => {
                  const v = e.target.value;
                  if (isCreate) {
                    // In create mode: keep local input + set custom on blur (below)
                    taskInputDraft.setDraft(v);
                  } else {
                    taskInputDraft.setDraft(v);
                  }
                }}
                onFocus={isCreate ? undefined : taskInputDraft.bind.onFocus}
                onBlur={() => {
                  // Commit behavior differs by mode:
                  if (isCreate) {
                    // Update draft task_type_* fields when leaving the input
                    const raw = (taskInputDraft.draft ?? "").trim();
                    if (!raw) patch({ task_type_id: null, task_type_custom: null } as any);
                    else {
                      const match = findOptionByLabel(taskTypeOptions, raw);
                      if (match) patch({ task_type_id: match.id, task_type_custom: null } as any);
                      else patch({ task_type_id: null, task_type_custom: raw } as any);
                    }
                    return;
                  }

                  // Edit mode: let the hook commit (which calls commitTaskTypeFromInput)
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
              <datalist id={`pm-task-types-${isCreate ? "draft" : task.id}`}>
                {taskTypeOptions.map((o) => (
                  <option key={o.id} value={o.label} />
                ))}
              </datalist>
            </div>

            <div className="pm-field">
              <div className="pm-label">Project</div>
              <select
                className="pm-input"
                value={task.project_id ?? ""}
                onChange={(e) => patch({ project_id: e.target.value || null })}
              >
                <option value="">—</option>
                {projectOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pm-field">
              <div className="pm-label">Due</div>
              <input
                className="pm-input"
                type="date"
                value={toDateInputValue(task.due_date)}
                onChange={(e) => patch({ due_date: e.target.value || null })}
              />
            </div>

            <div className="pm-field">
              <div className="pm-label">Freq</div>
              {freqOptions?.length ? (
                <select
                  className="pm-input"
                  value={task.frequency ?? ""}
                  onChange={(e) => patch({ frequency: e.target.value || null })}
                >
                  <option value="">None</option>
                  {freqOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="pm-input"
                  type="text"
                  value={isCreate ? String(task.frequency ?? "") : freqDraft.draft}
                  placeholder="None"
                  onChange={(e) => {
                    const v = e.target.value;
                    if (isCreate) patch({ frequency: v || null } as any);
                    else freqDraft.setDraft(v);
                  }}
                  onFocus={isCreate ? undefined : freqDraft.bind.onFocus}
                  onBlur={isCreate ? undefined : freqDraft.bind.onBlur}
                  onKeyDown={isCreate ? undefined : freqDraft.bind.onKeyDown}
                />
              )}
            </div>

            <div className="pm-field">
              <div className="pm-label">Assignee</div>
              <select
                className="pm-input"
                value={task.owner_user_id ?? ""}
                onChange={(e) => patch({ owner_user_id: e.target.value || null })}
              >
                <option value="">—</option>
                {ownerOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pm-field" style={{ marginTop: 12 }}>
            <div className="pm-label">Description</div>
            <textarea
              className="pm-input"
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

          <div className="pm-field" style={{ marginTop: 12 }}>
            <div className="pm-label">Work completed links</div>
            <textarea
              className="pm-input"
              rows={5}
              value={isCreate ? String(task.work_completed_links ?? "") : linksDraft.draft}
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
                className="pm-create-btn"
                disabled={!canCreate}
                onClick={() => onCreate?.()}
              >
                Create
              </button>
            </div>
          ) : (
            <>
              <div className="pm-field" style={{ marginTop: 12 }}>
                <textarea
                  className="pm-input"
                  rows={2}
                  placeholder="Add a comment..."
                />
              </div>

              <button
                type="button"
                className="pm-btn pm-btn--wide"
                style={{ marginTop: 10 }}
              >
                Add comment
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
