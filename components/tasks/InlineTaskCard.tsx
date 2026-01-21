"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import type { Task } from "@/lib/tasks/types";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

type Option = { id: string; label: string };

type Props = {
  task: Task;
  projectOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;

  // Right-rail selection
  isActive?: boolean;
  onOpen?: () => void;

  // Checkbox only
  onPatchTask: (taskId: string, patch: Partial<Task>) => void;

  // ✅ DnD: current section container id ("__none__" for unsectioned)
  dndSectionId?: string;
};

function findOptionById(options: Option[], id?: string | null) {
  if (!id) return null;
  return options.find((o) => String(o.id) === String(id)) ?? null;
}

function parseDateOnlyLocal(d: string) {
  const s = String(d).slice(0, 10);
  const [yyyy, mm, dd] = s.split("-").map((x) => parseInt(x, 10));
  if (!yyyy || !mm || !dd) return null;
  return new Date(yyyy, mm - 1, dd);
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// ✅ Completion animation delay (ms)
const COMPLETION_DELAY = 700;

export default function InlineTaskCard({
  task,
  projectOptions,
  taskTypeOptions,
  roleSlug,
  isActive,
  onOpen,
  onPatchTask,
  dndSectionId = "__none__",
}: Props) {
  const isContractor = roleSlug === "contractor";

  // ✅ Track "completing" state for animation
  const [isCompleting, setIsCompleting] = React.useState(false);

  const canonicalTaskTypeLabel =
    (task as any).task_type_name ??
    findOptionById(taskTypeOptions, task.task_type_id)?.label ??
    "";

  const taskName = (
    canonicalTaskTypeLabel ||
    task.task_type_custom ||
    task.name ||
    "Untitled"
  ).trim();

  const projectLabel =
    (task as any).project_name ??
    findOptionById(projectOptions, task.project_id)?.label ??
    "";

  const qty = task.quantity ?? 0;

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

  const [barError, setBarError] = React.useState("");
  const [barErrorVisible, setBarErrorVisible] = React.useState(false);
  const barErrorTimerRef = React.useRef<number | null>(null);

  const hour = task.time_hour ?? "0";
  const minute = task.time_minute ?? "0";
  const hasTime = parseInt(hour) > 0 || parseInt(minute) > 0;
  const showTimeDanger = isContractor && barErrorVisible;

  function showBarError(msg: string) {
    if (barErrorTimerRef.current) window.clearTimeout(barErrorTimerRef.current);
    setBarError(msg);
    setBarErrorVisible(true);
    barErrorTimerRef.current = window.setTimeout(() => {
      setBarErrorVisible(false);
      setTimeout(() => setBarError(""), 250);
    }, 2600);
  }

  React.useEffect(() => {
    return () => {
      if (barErrorTimerRef.current) window.clearTimeout(barErrorTimerRef.current);
    };
  }, []);

  function handleToggleComplete(checked: boolean) {
    if (barError) {
      setBarErrorVisible(false);
      setBarError("");
    }

    if (checked && isContractor && !hasTime) {
      showBarError("Please log time before completing.");
      return;
    }

    // ✅ If marking complete, show animation first, then patch after delay
    if (checked) {
      setIsCompleting(true);
      setTimeout(() => {
        onPatchTask(task.id, { completed: true });
      }, COMPLETION_DELAY);
    } else {
      // Uncompleting happens immediately
      onPatchTask(task.id, { completed: false });
    }
  }

  function handleBarClick(e: React.MouseEvent) {
    const target = e.target as HTMLElement;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "SELECT" ||
      target.closest(".task-card__done") ||
      target.closest(".task-card__time") ||
      target.closest(".task-card__drag")
    ) {
      return;
    }
    onOpen?.();
  }

  const HOUR_OPTIONS = ["0", "1", "2", "3", "4"];
  const MINUTE_OPTIONS = ["0", "5", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

  // ✅ task-only drag (move between sections)
  const draggable = useDraggable({
    id: task.id,
    data: { type: "task", sectionId: dndSectionId },
  });

  const dragStyle: React.CSSProperties = {
    transform: draggable.transform ? CSS.Translate.toString(draggable.transform) : undefined,
    opacity: draggable.isDragging ? 0.65 : 1,
  };

  // ✅ Visual state: show as completed if actually completed OR in completing animation
  const showAsCompleted = task.completed || isCompleting;

  return (
    <div
      className={`task-card ${isActive ? "task-card--active" : ""} ${isCompleting ? "task-card--completing" : ""}`}
      style={dragStyle}
      data-completing={isCompleting ? "true" : undefined}
    >
      {/* ✅ Drag handle sibling to bar (no nested buttons) */}
      <span
        className="task-card__drag"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        title="Drag to move task"
      >
        <button
          ref={draggable.setNodeRef}
          type="button"
          className="icon-btn drag-handle"
          aria-label="Drag task"
          {...draggable.attributes}
          {...draggable.listeners}
        >
          <Icon name="drag" />
        </button>
      </span>

      <button
        type="button"
        className="task-card__bar"
        onClick={handleBarClick}
        aria-label={`Open task: ${taskName}`}
      >
        <span className="task-card__bar-left">

          <span className="task-card__bar-title">
          <span className="task-card__qty">{qty}</span>

            <span className="task-card__dash"> - </span>
            <span className="task-card__task expander-text">{taskName}</span>

            {projectLabel && (
              <>
                <span className="task-card__pipe"> | </span>
                <span className="task-card__project">{projectLabel}</span>
              </>
            )}
          </span>
        </span>

        <span className="task-card__bar-right">
          {barError && (
            <span
              className="task-card__bar-error"
              role="alert"
              style={{
                marginRight: 10,
                color: "var(--danger)",
                opacity: barErrorVisible ? 1 : 0,
                transition: "opacity 250ms ease",
              }}
            >
              {barError}
            </span>
          )}

          {isContractor && (
            <span
              className="task-card__time"
              onClick={(e) => e.stopPropagation()}
              style={{ display: "inline-flex", gap: 6, alignItems: "center" }}
            >
              <span className="muted">Hrs</span>
              <select
                className="input task-time__hours"
                value={hour}
                onChange={(e) =>
                  onPatchTask(task.id, {
                    time_hour: e.target.value,
                    time_minute: task.time_minute ?? "0",
                  })
                }
                style={{
                  width: 64,
                  padding: "6px 8px",
                  outline: showTimeDanger ? "2px solid var(--danger)" : undefined,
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
                  onPatchTask(task.id, {
                    time_minute: e.target.value,
                    time_hour: task.time_hour ?? "0",
                  })
                }
                style={{
                  width: 72,
                  padding: "6px 8px",
                  outline: showTimeDanger ? "2px solid var(--danger)" : undefined,
                }}
              >
                {MINUTE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </span>
          )}

          <span className="task-card__due" style={{ color: dueColor }}>
            {dueShort}
          </span>

          <span className="task-card__done" onClick={(e) => e.stopPropagation()}>
            <input
              className="completed"
              type="checkbox"
              checked={showAsCompleted}
              onChange={(e) => handleToggleComplete(e.target.checked)}
              aria-label="Mark complete"
              disabled={isCompleting}
            />
          </span>
        </span>
      </button>
    </div>
  );
}