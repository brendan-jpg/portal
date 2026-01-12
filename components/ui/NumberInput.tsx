"use client";

import * as React from "react";

type Props = {
  value: number | null | undefined;
  onChange?: (next: number | null) => void;

  onCommit?: (next: number | null) => void;

  min?: number;
  max?: number;
  step?: number;

  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

export default function NumberInput({
  value,
  onChange,
  onCommit,
  min,
  max,
  step = 1,
  placeholder,
  className = "number",
  disabled,
}: Props) {
  const [draft, setDraft] = React.useState<string>(
    value == null ? "" : String(value)
  );

  // keep draft in sync if value changes externally
  React.useEffect(() => {
    const next = value == null ? "" : String(value);
    if (next !== draft) setDraft(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function normalize(v: string): number | null {
    if (v.trim() === "") return null;

    const n = Number(v);
    if (!Number.isFinite(n)) return null;

    if (min != null && n < min) return min;
    if (max != null && n > max) return max;

    return n;
  }

  function commit(v: string) {
    const next = normalize(v);
    onCommit?.(next);
    onChange?.(next);
  }

  return (
    <input
      type="number"
      className={className}
      value={draft}
      disabled={disabled}
      placeholder={placeholder}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const v = e.target.value;
        setDraft(v);
        onChange?.(normalize(v));
      }}
      onBlur={() => commit(draft)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          (e.target as HTMLInputElement).blur();
        }
        if (e.key === "Escape") {
          const reset = value == null ? "" : String(value);
          setDraft(reset);
          (e.target as HTMLInputElement).blur();
        }
      }}
    />
  );
}
