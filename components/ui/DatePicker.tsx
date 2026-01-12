"use client";

import * as React from "react";
import Icon from "@/components/ui/icons"; // ✅ your icon system

type Props = {
  value?: Date | null;
  onChange?: (next: Date | null) => void;
  id?: string;
  name?: string;
  disabled?: boolean;
  className?: string;

  // optional: min/max in YYYY-MM-DD
  min?: string;
  max?: string;
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function toYmd(d: Date) {
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  return `${y}-${m}-${day}`;
}

function fromYmd(ymd: string): Date | null {
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-").map((x) => Number(x));
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatMmDd(d: Date) {
  return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
}

function formatMmDdYy(d: Date) {
  const yy = String(d.getFullYear()).slice(-2);
  return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}/${yy}`;
}

export function CompactDateField({
  value = null,
  onChange,
  id,
  name,
  disabled,
  className,
  min,
  max,
}: Props) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);

  const ymd = value ? toYmd(value) : "";
  const label = value
    ? isOpen
      ? formatMmDdYy(value)
      : formatMmDd(value)
    : "mm/dd";

  function openNativePicker() {
    const el = inputRef.current;
    if (!el || disabled) return;

    const anyEl = el as HTMLInputElement & { showPicker?: () => void };

    if (anyEl.showPicker) {
      anyEl.showPicker();
    } else {
      el.focus();
      el.click();
    }
  }

  return (
    <div
      className={`compact-date ${disabled ? "is-disabled" : ""} ${className ?? ""}`}
      onMouseDown={(e) => {
        e.preventDefault();
        openNativePicker();
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openNativePicker();
        }
      }}
      aria-disabled={disabled ? "true" : "false"}
    >
      <span className={`compact-date__text ${value ? "" : "is-placeholder"}`}>
        {label}
      </span>

      {/* ✅ your existing date icon */}
      <span className="compact-date__icon" aria-hidden="true">
        <Icon name="date" />
      </span>

      {/* Native date input */}
      <input
        ref={inputRef}
        type="date"
        id={id}
        name={name}
        value={ymd}
        min={min}
        max={max}
        disabled={disabled}
        className="compact-date__native"
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onChange={(e) => onChange?.(fromYmd(e.target.value))}
        aria-label="Choose date"
      />
    </div>
  );
}
