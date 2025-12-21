"use client";

import * as React from "react";
import PmIcon from "@/components/ui/icons";

export type PmFilterOption<T extends string> = {
  value: T;
  label: string;
};

function ChevronDown({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 9l6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ==========================
   Outside click + Escape helper
========================== */
function useDismiss(
  ref: React.RefObject<HTMLElement | null>,
  onDismiss: () => void,
  when: boolean
) {
  React.useEffect(() => {
    if (!when) return;

    function onDown(e: MouseEvent) {
      const el = ref.current;
      if (!el) return;
      if (el.contains(e.target as Node)) return;
      onDismiss();
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onDismiss();
    }

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, onDismiss, when]);
}

export type PmFilterKey =
  | "date"
  | "start"
  | "service"
  | "budget"
  | "team"
  // allow custom keys without breaking
  | (string & {});

export default function PmFilter<T extends string>({
  filterKey,
  title,
  iconName,
  value,
  options,
  defaultValue,
  onChange,
}: {
  filterKey: PmFilterKey;
  title: string;
  iconName: React.ComponentProps<typeof PmIcon>["name"];
  value: T;
  options: PmFilterOption<T>[];
  defaultValue?: T;
  onChange: (next: T) => void;
}) {
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = React.useState(false);

  useDismiss(wrapRef, () => setOpen(false), open);

  const selected = options.find((o) => o.value === value);
  const label = selected?.label ?? "All";

  function select(next: T) {
    onChange(next);
    setOpen(false);
  }

  function resetToDefault() {
    if (defaultValue !== undefined) select(defaultValue);
    else if (options[0]) select(options[0].value);
  }

  return (
    <div
      ref={wrapRef}
      className={`pm-filter ${open ? "is-open" : ""}`}
      data-filter={filterKey}
      data-default={
        defaultValue !== undefined ? String(defaultValue) : undefined
      }
    >
      {/* Left icon */}
      <PmIcon name={iconName} className="pm-mini-icon" />

      {/* Toggle */}
      <button
        type="button"
        className="pm-filter-toggle"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pm-filter-title">{title}</span>
        <span className="pm-filter-value">{label}</span>
        <ChevronDown />
      </button>

      {/* Menu */}
      <div className="pm-filter-menu" role="listbox" aria-label={title}>
        {options.map((opt) => {
          const checked = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              className={`pm-filter-option ${checked ? "is-checked" : ""}`}
              onClick={() => select(opt.value)}
              data-value={opt.value}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Hidden reset hook (optional future use) */}
      <button
        type="button"
        onClick={resetToDefault}
        style={{ display: "none" }}
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  );
}
