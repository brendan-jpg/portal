"use client";

import * as React from "react";

type Props = {
  /**
   * Semantics for THIS UI:
   * false = Due (knob left)
   * true  = Done (knob right)
   */
  value: boolean;
  onChange: (next: boolean) => void;

  // ✅ Accept these so callers can pass them (even if this switch ignores them)
  leftLabel?: string;
  rightLabel?: string;

  ariaLabel?: string;
  className?: string;

  toggleClassName?: string;
  knobClassName?: string;
};

export default function Switch({
  value,
  onChange,

  // ✅ Destructure to avoid "unused prop" warnings at the call site; we just ignore them here.
  leftLabel: _leftLabel,
  rightLabel: _rightLabel,

  ariaLabel = "Toggle due / done",
  className = "",
  toggleClassName = "switch-toggle",
  knobClassName = "switch-knob",
}: Props) {
  const isDone = value; // true => knob RIGHT => Done exposed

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
        {/* Labels are fixed in place; knob "exposes" the active one */}
        <span className="switch-labels" aria-hidden="true">
          {/* LEFT = Due (knob-left exposes Due) */}
          <span className="switch-label">Done</span>
          {/* RIGHT = Done (knob-right exposes Done) */}
          <span className="switch-label">Due</span>
        </span>

        <span className={knobClassName} aria-hidden="true" />
      </button>
    </div>
  );
}
