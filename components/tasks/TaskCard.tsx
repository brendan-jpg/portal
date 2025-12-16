"use client";

import * as React from "react";
import Link from "next/link";
import type { Task } from "@/lib/tasks/types";
import Icon from "@/components/ui/icons";

type Props = {
  task: Task;

  // placeholder for later inline editing (matches your pattern)
  onPatchTask?: (taskId: string, patch: Partial<Task>) => void;

  titleHref?: string | null;
  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="task" />;
}

export default function TaskCard({ task, titleHref, icon }: Props) {
  const href = titleHref ?? task.href ?? null;

  // display helpers (no editing yet)
  const title = task.name || "Untitled task";
  const status = task.completed ? "Completed" : "Open";

  const time =
    [task.time_hour, task.time_minute].filter(Boolean).join("h ") +
    (task.time_hour || task.time_minute ? (task.time_minute ? "m" : "h") : "");

  return (
    <div className="pm-card pm-task-card pm-inline-editor" data-post={task.id}>
      <div className="pm-card__row__1">
        {/* COL 1 */}
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            {href ? (
              <Link className="pm-card__icon" href={href}>
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Task</span>
                  <span className="pm-card__title_value">{title}</span>
                </div>
              </Link>
            ) : (
              <div className="pm-card__icon">
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Task</span>
                  <span className="pm-card__title_value">{title}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* COL 2 */}
        <div className="pm-card__col__2">
          <div className="pm-field">
            <div className="pm-label">Status</div>
            <div className="pm-input">{status}</div>
          </div>

          <div className="pm-field">
            <div className="pm-label">Due date</div>
            <div className="pm-input">{task.due_date ?? ""}</div>
          </div>

          <div className="pm-field">
            <div className="pm-label">Project</div>
            <div className="pm-input">{task.project_id ?? ""}</div>
          </div>

        </div>
      </div>
    </div>
  );
}
