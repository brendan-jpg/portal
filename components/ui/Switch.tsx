"use client";

import * as React from "react";

type Props = {
  value: boolean; // true = right/second option (ex: Closed)
  onChange: (next: boolean) => void;

  leftLabel: string;  // ex: "Open"
  rightLabel: string; // ex: "Closed"

  ariaLabel?: string;
  className?: string;

  leftLabelClassName?: string;
  rightLabelClassName?: string;
  toggleClassName?: string;
  knobClassName?: string;
};

export default function Switch({
  value,
  onChange,
  leftLabel,
  rightLabel,
  ariaLabel = "Toggle",
  className = "",
  leftLabelClassName = "switch-label",
  rightLabelClassName = "switch-label",
  toggleClassName = "switch-toggle",
  knobClassName = "switch-knob",
}: Props) {
  const isRight = value;

  return (
    <div
      className={`${isRight ? "task-status-switch is-closed" : "task-status-switch"} ${className}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      <span className={`${leftLabelClassName} ${!isRight ? "is-checked" : ""}`.trim()}>
        {leftLabel}
      </span>

      <button
        type="button"
        className={toggleClassName}
        aria-pressed={isRight}
        onClick={() => onChange(!isRight)}
      >
        <span className={knobClassName} />
      </button>

      <span className={`${rightLabelClassName} ${isRight ? "is-checked" : ""}`.trim()}>
        {rightLabel}
      </span>
    </div>
  );
}
