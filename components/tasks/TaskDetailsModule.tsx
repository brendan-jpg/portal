"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Task, TaskSection } from "@/lib/tasks/types";
import Select from "@/components/ui/Select";
import TaskCommentsPanel from "@/components/tasks/TaskCommentsPanel";
import TaskDeliverablesPanel from "@/components/tasks/TaskDeliverablesPanel";
import ComboBox from "@/components/ui/ComboBox";
import { CompactDateField } from "../ui/DatePicker";
import PmIcon from "../ui/icons";

type Option = { id: string; label: string };

type Mode = "edit" | "create";

type Props = {
  task: Task | null;

  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];

  roleSlug?: string | null;
  sections?: TaskSection[];

  /**
   * In edit mode: patches DB (taskId is real)
   * In create mode: you can pass a "draft patcher" from TasksClient
   */
  onPatchTask: (taskId: string, patch: Partial<Task>) => void;

  /** ✅ create-mode only */
  mode?: Mode;
  onCreate?: () => void | Promise<void>;
  onCancelCreate?: () => void;
};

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

function normalizeFrequency(v: unknown): TaskFrequency {
  const s = String(v ?? "").trim().toLowerCase();
  if (s === "daily" || s === "weekly" || s === "monthly" || s === "none")
    return s;
  return "none";
}

function toYmdFromDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseYmdToDate(ymd: unknown): Date | null {
  if (!ymd) return null;
  const s = String(ymd).slice(0, 10);
  const [y, m, d] = s.split("-").map((x) => Number(x));
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function isBlank(v: unknown) {
  return v == null || String(v).trim() === "";
}

export default function TaskDetailsModule({
  task,
  sections,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
  onPatchTask,
  mode = "edit",
  onCreate,
  onCancelCreate,
}: Props) {
  const isCreate = mode === "create";
  const isContractor = roleSlug === "contractor";

  // ✅ render nothing if no selection (or no draft)
  if (!task) return null;

  const taskId = task.id;

  function patch(p: Partial<Task>) {
    onPatchTask(taskId, p);
  }

  // --- create commit guards (avoid double-firing: blur + outside click, etc.)
  const lastCommitRef = React.useRef<number>(0);

  const canCreate = React.useMemo(() => {
    if (!isCreate) return false;

    const hasType =
      !isBlank(task.task_type_id) ||
      !isBlank(task.task_type_custom) ||
      !isBlank(task.task_type_name);

    const hasName = !isBlank(task.name);

    // allow create if either a task "name" OR a task type was supplied
    return hasName || hasType;
  }, [
    isCreate,
    task.task_type_id,
    task.task_type_custom,
    task.task_type_name,
    task.name,
  ]);

  const commitCreate = React.useCallback(() => {
    if (!isCreate) return;
    if (!onCreate) return;
    if (!canCreate) return;

    const now = Date.now();
    if (now - lastCommitRef.current < 250) return; // debounce dupes
    lastCommitRef.current = now;

    void onCreate();
  }, [isCreate, onCreate, canCreate]);

  // ✅ Root for focus/blur & outside logic
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  // --- Title/label computation (task type name/custom is the real “task name”)
  const canonicalTaskTypeLabel =
    task.task_type_name ??
    findOptionById(taskTypeOptions, task.task_type_id)?.label ??
    "";

  const taskLabel = (canonicalTaskTypeLabel || task.task_type_custom || "").trim();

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

  const taskInputDraft = useInlineDraft<string>({
    value: String(taskLabel ?? ""),
    onCommit: async (next) => {
      // In create & edit mode, this should patch so it persists
      commitTaskTypeFromInput(next);
    },
  });

  const qtyDraft = useInlineDraft<string>({
    value: String(task.quantity ?? ""),
    onCommit: async (next) => {
      const n = String(next ?? "").trim() === "" ? null : Number(next);
      patch({ quantity: Number.isFinite(n as any) ? (n as any) : null } as any);
    },
  });

  const descDraft = useInlineDraft<string>({
    value: String(task.description ?? ""),
    onCommit: async (next) => {
      patch({ description: normOptionalText(next) } as any);
    },
  });

  // Keep drafts synced when task changes / updates come in
  React.useEffect(() => {
    taskInputDraft.setDraft(String(taskLabel ?? ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id, task.task_type_id, task.task_type_custom, task.task_type_name]);

  // ✅ CRITICAL: Ensure drafts commit even if the module unmounts
  // (e.g. click outside causes rail to close before blur fires)
  const flushRef = React.useRef<() => void>(() => {});
  React.useEffect(() => {
    flushRef.current = () => {
      void taskInputDraft.commit();
      void qtyDraft.commit();
      void descDraft.commit();
    };
  }, [taskInputDraft, qtyDraft, descDraft]);

  React.useEffect(() => {
    return () => {
      flushRef.current();
    };
  }, []);

  const freqValue = normalizeFrequency(task.frequency);
  const dueDate = React.useMemo(() => parseYmdToDate(task.due_date), [task.due_date]);

  // ✅ Enter creates (create mode only)
  // - Don’t block textarea newlines
  // - schedule after so drafts can commit
  function onKeyDownCapture(e: React.KeyboardEvent) {
    if (!isCreate) return;
    if (e.key !== "Enter") return;

    const el = e.target as HTMLElement | null;
    const tag = (el?.tagName ?? "").toLowerCase();
    if (tag === "textarea") return;

    window.setTimeout(() => {
      commitCreate();
    }, 0);
  }

  // ✅ Blur-to-outside creates (create mode only)
  function onBlurCapture(e: React.FocusEvent) {
    if (!isCreate) return;

    const root = rootRef.current;
    const next = e.relatedTarget as Node | null;

    // if focus stays inside module, do nothing
    if (root && next && root.contains(next)) return;

    // focus left the module -> commit
    commitCreate();
  }

  return (
    <div ref={rootRef} onKeyDownCapture={onKeyDownCapture} onBlurCapture={onBlurCapture}>
      <div className="module-task-card__body" style={{ padding: 0 }}>
        <div className="field">
          <div className="label">Section</div>
          <Select
            value={task.section_id ?? null}
            options={(sections ?? []).map((s) => ({
              value: s.id,
              label: s.name ?? "Untitled section",
            }))}
            placeholder="Unsectioned"
            onChange={(next) => patch({ section_id: next })}
          />
        </div>

        <div className="module-task-card__row__1">
          <div className="field">
            <div className="label">Qty</div>
            <input
              className="input"
              type="number"
              value={qtyDraft.draft}
              onChange={(e) => qtyDraft.setDraft(e.target.value)}
              onBlur={qtyDraft.bind.onBlur}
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
                commitTaskTypeFromInput(text);
              }}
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
              onChange={(next) => patch({ frequency: normalizeFrequency(next) } as any)}
            />
          </div>

          <div className="field">
            <div className="label">Due</div>
            <CompactDateField
              className="input"
              value={dueDate}
              onChange={(next) =>
                patch({ due_date: next ? toYmdFromDate(next) : null } as any)
              }
            />
          </div>
        </div>

        <div className="module-task-card__row__2">
          <div className="field">
            <div className="label">Project</div>
            <Select
              value={task.project_id ?? null}
              icon={<PmIcon name="project" />}
              options={projectOptions.map((o) => ({
                value: o.id,
                label: o.label,
              }))}
              placeholder="—"
              onChange={(next) => patch({ project_id: next })}
            />
          </div>

          <div className="field">
            <div className="label">Assignee</div>
            <Select
              value={task.owner_user_id ?? null}
              icon={<PmIcon name="team" />}
              options={ownerOptions.map((o) => ({ value: o.id, label: o.label }))}
              placeholder="—"
              onChange={(next) => patch({ owner_user_id: next })}
            />
          </div>

          {isContractor ? (
            <div className="field">
              <div className="label">Time</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="input"
                  style={{ width: 90 }}
                  value={String(task.time_hour ?? "0")}
                  onChange={(e) => patch({ time_hour: e.target.value } as any)}
                  placeholder="Hrs"
                />
                <input
                  className="input"
                  style={{ width: 90 }}
                  value={String(task.time_minute ?? "0")}
                  onChange={(e) => patch({ time_minute: e.target.value } as any)}
                  placeholder="Mins"
                />
              </div>
            </div>
          ) : (
            <div className="field" style={{ opacity: 0.7 }}>
              <div className="label">Time</div>
              <div className="input" style={{ display: "flex", alignItems: "center" }}>
                —
              </div>
            </div>
          )}
        </div>

        <div className="module-task-card__row__3">
          <div className="field">
            <div className="label">Description</div>
            <textarea
              className="input"
              rows={5}
              value={descDraft.draft}
              onChange={(e) => descDraft.setDraft(e.target.value)}
              onBlur={descDraft.bind.onBlur}

            />
          </div>

          {/* ✅ hide deliverables in create mode */}
          {!isCreate ? (
            <div className="field">
              <TaskDeliverablesPanel taskId={task.id} />
            </div>
          ) : null}
        </div>

        {/* ✅ hide comments in create mode */}
        {!isCreate ? (
          <div className="module-task-card__row__4">
            <TaskCommentsPanel taskId={task.id} />
          </div>
        ) : null}

        {/* Optional: cancel create */}
        {isCreate && onCancelCreate ? (
          <div style={{ padding: 12 }}>
            <button
              type="button"
              className="new-toggle-btn"
              onClick={() => onCancelCreate()}
              onKeyDown={(e) => {
                if (e.key === "Escape") onCancelCreate();
              }}
            >
              Cancel
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
