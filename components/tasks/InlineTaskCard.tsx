"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import type { Task } from "@/lib/tasks/types";

type Option = { id: string; label: string };

type BaseProps = {
  task: Task;

  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];

  freqOptions?: Option[];

  defaultExpanded?: boolean;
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

  // Optional cancel hook (usually closes panel)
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

export default function InlineTaskCard({
  task,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  freqOptions,
  defaultExpanded = false,

  mode = "edit",

  // edit
  onPatchTask,

  // create
  onDraftChange,
  onCreate,
  onCancel,
}: Props) {
  const isCreate = mode === "create";
  const [expanded, setExpanded] = React.useState(Boolean(defaultExpanded) || isCreate);

  function patch(p: Partial<Task>) {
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

  const [taskInput, setTaskInput] = React.useState(taskLabel);

  React.useEffect(() => {
    setTaskInput(taskLabel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.task_type_id, task.task_type_custom, task.task_type_name]);

function commitTaskTypeFromInput(value: string) {
  const raw = (value ?? "").trim();

  if (!raw) {
    patch({ task_type_id: null, task_type_custom: null });
    return;
  }

  const match = findOptionByLabel(taskTypeOptions, raw);

  if (match) {
    patch({ task_type_id: match.id, task_type_custom: null });
  } else {
    patch({ task_type_id: null, task_type_custom: raw });
  }
}


  const qty = task.quantity ?? 0;
  const dueShort = formatMMDD(task.due_date ?? null);

  const canCreate =
    isCreate &&
    (
      (task.task_type_id != null) ||
      (task.task_type_custom != null && String(task.task_type_custom).trim() !== "") ||
      (taskInput ?? "").trim() !== ""
    );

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
              {taskInput || "—"}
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
          <span className="pm-task-card__due">{dueShort}</span>

          {!isCreate ? (
            <span
              className="pm-task-card__done"
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <input
                className="pm-completed"
                type="checkbox"
                checked={Boolean(task.completed)}
                onChange={(e) =>
                  patch({
                    completed: e.target.checked,
                    date_completed: e.target.checked
                      ? new Date().toISOString().slice(0, 10)
                      : null,
                  })
                }
                aria-label="Mark complete"
              />
            </span>
          ) : null}
        </span>
      </button>

      {expanded ? (
        <div className="pm-task-card__body">
          <div className="pm-card__row__1">
            <div className="pm-field">
              <div className="pm-label">Qty</div>
              <input
                className="pm-input"
                type="number"
                value={task.quantity ?? ""}
                onChange={(e) =>
                  patch({
                    quantity: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
            </div>

            <div className="pm-field">
              <div className="pm-label">Task</div>
              <input
                className="pm-input"
                list={`pm-task-types-${isCreate ? "draft" : task.id}`}
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                onBlur={() => commitTaskTypeFromInput(taskInput)}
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
                  value={task.frequency ?? ""}
                  placeholder="None"
                  onChange={(e) => patch({ frequency: e.target.value || null })}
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
              value={task.description ?? ""}
              onChange={(e) => patch({ description: e.target.value || null })}
            />
          </div>

          <div className="pm-field" style={{ marginTop: 12 }}>
            <div className="pm-label">Work completed links</div>
            <textarea
              className="pm-input"
              rows={5}
              value={task.work_completed_links ?? ""}
              placeholder="One URL per line"
              onChange={(e) =>
                patch({ work_completed_links: e.target.value || null })
              }
            />
          </div>

          {isCreate ? (
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button
                type="button"
                className="pm-btn"
                disabled={!canCreate}
                onClick={() => onCreate?.()}
              >
                Create
              </button>
              <button type="button" className="pm-btn" onClick={() => onCancel?.()}>
                Cancel
              </button>
            </div>
          ) : (
            <>
              <div className="pm-field" style={{ marginTop: 12 }}>
                <textarea className="pm-input" rows={2} placeholder="Add a comment..." />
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
