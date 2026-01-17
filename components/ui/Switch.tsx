"use client";

import * as React from "react";

type Props = {
  value: boolean; // true = Due (right), false = Done (left)
  onChange: (next: boolean) => void;

  ariaLabel?: string;
  className?: string;

  toggleClassName?: string;
  knobClassName?: string;
};

export default function Switch({
  value,
  onChange,
  ariaLabel = "Toggle due / done",
  className = "",
  toggleClassName = "switch-toggle",
  knobClassName = "switch-knob",
}: Props) {
  const isDone = value;

  return (
    <div
      className={`task-status-switch ${isDone ? "is-closed" : ""} ${className}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        className={toggleClassName}
        role="switch"
        aria-checked={isDone}
        onClick={() => onChange(!isDone)}
      >
        {/* Labels inside track */}
        <span className="switch-labels" aria-hidden="true">
          <span className="switch-label">Done</span>
          <span className="switch-label">Due</span>
        </span>

        <span className={knobClassName} aria-hidden="true" />
      </button>
    </div>
  );
}
