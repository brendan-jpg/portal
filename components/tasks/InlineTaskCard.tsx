"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Task } from "@/lib/tasks/types";
import Select from "@/components/ui/Select";
import TaskCommentsPanel from "@/components/tasks/TaskCommentsPanel";
import TaskDeliverablesPanel from "@/components/tasks/TaskDeliverablesPanel";
import ComboBox from "@/components/ui/ComboBox";
import NumberInput from "../ui/NumberInput";
import { CompactDateField } from "../ui/DatePicker";

type Option = { id: string; label: string };

type BaseProps = {
  task: Task;

  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];

  // create mode opens by default (kept)
  defaultExpanded?: boolean;

  // pass from server (tasks/page.tsx) -> TasksClient -> TasksList -> InlineTaskCard
  roleSlug?: string | null;

  // ✅ right-rail selection + open handler (edit mode)
  isActive?: boolean;
  onOpen?: (task: Task) => void;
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

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// ✅ avoids “one day behind” by treating YYYY-MM-DD as a local date, not UTC
function parseDateOnlyLocal(d: string) {
  const s = String(d).slice(0, 10);
  const [yyyy, mm, dd] = s.split("-").map((x) => parseInt(x, 10));
  if (!yyyy || !mm || !dd) return null;
  return new Date(yyyy, mm - 1, dd); // local midnight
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
  return "none";
}

export default function InlineTaskCard({
  task,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  defaultExpanded = false,
  roleSlug,
  onOpen,
  isActive,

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

  // ✅ only create mode uses expansion now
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
    if (barErrorTimerRef.current) {
      window.clearTimeout(barErrorTimerRef.current);
      barErrorTimerRef.current = null;
    }

    setBarError(msg);
    setBarErrorVisible(true);

    barErrorTimerRef.current = window.setTimeout(() => {
      setBarErrorVisible(false);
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

  // ✅ canonical “task name” in your system:
  // task_types.name (via task_type_id) OR task_type_custom
  const canonicalTaskTypeLabel =
    (task as any).task_type_name ??
    findOptionById(taskTypeOptions, task.task_type_id)?.label ??
    "";

  const canonicalTaskName = (
    canonicalTaskTypeLabel ||
    task.task_type_custom ||
    ""
  ).trim();

  // Optional fallback (since tasks.name exists in schema)
  const fallbackTaskName = String(task.name ?? "").trim();

  // This is the text we want on the BAR, even immediately after create.
  // Draft should only override while user is typing.
  const canonicalBarName = canonicalTaskName || fallbackTaskName || "";

  const taskInputDraft = useInlineDraft<string>({
    value: String(canonicalTaskName ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      commitTaskTypeFromInput(next);
    },
  });

  // Keep draft synced to canonical task type/custom (not tasks.name)
  React.useEffect(() => {
    const next = String(canonicalTaskName ?? "");
    if (isCreate) {
      taskInputDraft.setDraft(next);
    } else if (next !== String(taskInputDraft.draft ?? "")) {
      taskInputDraft.setDraft(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.task_type_id, task.task_type_custom, (task as any).task_type_name]);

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

  const qty = task.quantity ?? 0;

  // ✅ Jan 23 + warning/danger + no “day behind”
  const dueDate = task.due_date ? parseDateOnlyLocal(task.due_date) : null;

  let dueShort = "";
  let dueStatus: "normal" | "warning" | "danger" = "normal";

  if (dueDate && !Number.isNaN(dueDate.getTime())) {
    const today = startOfDay(new Date());
    const due = startOfDay(dueDate);

    dueShort = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(due);

    if (due.getTime() < today.getTime()) dueStatus = "danger";
    else if (due.getTime() === today.getTime()) dueStatus = "warning";
  }

  const dueColor =
    dueStatus === "danger"
      ? "var(--danger)"
      : dueStatus === "warning"
      ? "var(--warning)"
      : undefined;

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
    patch({ completed: next });
  }

  function stopBarClick(e: React.SyntheticEvent) {
    e.stopPropagation();
  }

  const freqValue = normalizeFrequency(task.frequency);

  function handleBarClick() {
    if (isCreate) setExpanded((v) => !v);
    else onOpen?.(task);
  }

  // ✅ Bar title should not go blank just because draft state is empty.
  // Draft overrides only if it has something meaningful.
  const barTaskText =
    String(taskInputDraft.draft ?? "").trim() ||
    canonicalBarName ||
    "—";

  return (
    <div
      className="task-card"
      data-post={isCreate ? "draft" : task.id}
      aria-expanded={expanded ? "true" : "false"}
      data-mode={mode}
      data-active={isActive ? "true" : "false"}
    >
      <button type="button" className="task-card__bar" onClick={handleBarClick}>
        <span className="task-card__bar-left">
          <span className="task-card__icon task-icon"></span>

          <span className="task-card__bar-title">
            <span className="task-card__qty">({qty})</span>
            <span className="task-card__dash"> - </span>

            <span className="task-card__task expander-text">{barTaskText}</span>

            {projectLabel ? (
              <>
                <span className="task-card__pipe"> | </span>
                <span className="task-card__project">{projectLabel}</span>
              </>
            ) : null}
          </span>
        </span>

        <span className="task-card__bar-right">
          {barError ? (
            <span
              className="task-card__bar-error"
              role="alert"
              aria-live="polite"
              onClick={stopBarClick}
              onMouseDown={stopBarClick}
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

          {isContractor ? (
            <span
              className="task-card__time"
              onClick={stopBarClick}
              onMouseDown={stopBarClick}
              style={{ display: "inline-flex", gap: 6, alignItems: "center" }}
              title={showTimeDanger ? "Time is required before completing." : ""}
            >
              <span className="muted">Hrs</span>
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

              <span className="muted">Mins</span>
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

          <span className="task-card__due" style={{ color: dueColor }}>
            {dueShort}
          </span>

          {!isCreate ? (
            <span
              className="task-card__done"
              onClick={stopBarClick}
              onMouseDown={stopBarClick}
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

      {/* ✅ Only create mode still has the inline “expanded” editor */}
      {isCreate && expanded ? (
        <div className="task-card__body">
          <div className="card__row__1">
            <div className="field">
              <div className="label">Qty</div>

              <NumberInput
                value={task.quantity}
                min={0}
                step={1}
                className="number"
                onCommit={(n) => patch({ quantity: n })}
              />
            </div>

            <div className="field">
              <div className="label">Task</div>

              <ComboBox
                placeholder="Pick or type…"
                value={String(taskInputDraft.draft ?? "")}
                options={taskTypeOptions.map((o) => ({
                  value: o.id,
                  label: o.label,
                }))}
                onChange={(text) => {
                  taskInputDraft.setDraft(text);
                }}
                onSelect={(opt) => {
                  taskInputDraft.setDraft(opt.label);
                  patch({ task_type_id: opt.value, task_type_custom: null } as any);
                }}
                onCommit={(text) => {
                  const raw = text.trim();
                  if (!raw) {
                    patch({ task_type_id: null, task_type_custom: null } as any);
                    return;
                  }

                  const match = findOptionByLabel(taskTypeOptions, raw);
                  if (match) {
                    taskInputDraft.setDraft(match.label);
                    patch({ task_type_id: match.id, task_type_custom: null } as any);
                  } else {
                    patch({ task_type_id: null, task_type_custom: raw } as any);
                  }
                }}
              />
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
              <CompactDateField
                value={task.due_date ? new Date(task.due_date) : null}
                onChange={(date) =>
                  patch({
                    due_date: date ? date.toISOString().slice(0, 10) : null,
                  })
                }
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
              rows={2}
              value={String(task.description ?? "")}
              onChange={(e) => {
                const v = e.target.value;
                patch({ description: v || null } as any);
              }}
            />
          </div>

          <div className="field" style={{ marginTop: 12 }}>
            {/* create mode: no deliverables/comments */}
          </div>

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
        </div>
      ) : null}
    </div>
  );
}
