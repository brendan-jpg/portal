"use client";

import * as React from "react";

type Props = {
  value: boolean; // false = left, true = right
  onChange: (next: boolean) => void;

  leftLabel: string;
  rightLabel: string;

  ariaLabel?: string;
  className?: string;

  buttonClassName?: string;
  activeClassName?: string;
};

export default function ButtonSwitch({
  value,
  onChange,
  leftLabel,
  rightLabel,
  ariaLabel = "Button switch",
  className = "",
  buttonClassName = "button-switch__btn",
  activeClassName = "is-active",
}: Props) {
  const isRight = value;

  return (
    <div
      className={`button-switch ${className}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        aria-pressed={!isRight}
        className={`${buttonClassName} ${!isRight ? activeClassName : ""}`.trim()}
        onClick={() => {
          if (isRight) onChange(false);
        }}
      >
        {leftLabel}
      </button>

      <button
        type="button"
        aria-pressed={isRight}
        className={`${buttonClassName} ${isRight ? activeClassName : ""}`.trim()}
        onClick={() => {
          if (!isRight) onChange(true);
        }}
      >
        {rightLabel}
      </button>
    </div>
  );
}
