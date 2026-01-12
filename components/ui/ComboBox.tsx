"use client";

import * as React from "react";


export type ComboBoxOption = {
  value: string;
  label: string;
};

type Props = {
  options: ComboBoxOption[];

  /** controlled text value */
  value: string;

  /** called on each keystroke */
  onChange: (text: string) => void;

  /** user selected an option */
  onSelect: (option: ComboBoxOption) => void;

  /** user committed free text (blur / Enter) */
  onCommit: (text: string) => void;

  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
};

export default function ComboBox({
  options,
  value,
  onChange,
  onSelect,
  onCommit,
  placeholder = "Type…",
  disabled = false,
  ariaLabel,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [focusedIndex, setFocusedIndex] = React.useState(-1);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const query = value.trim().toLowerCase();

  const filtered = React.useMemo(() => {
    if (!query) return options;
    return options.filter((o) =>
      o.label.toLowerCase().includes(query)
    );
  }, [options, query]);

  // close on outside click (capture phase = bulletproof)
  React.useEffect(() => {
    if (!open) return;

    function onPointerDown(e: PointerEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
        onCommit(value.trim());
      }
    }

    window.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      window.removeEventListener("pointerdown", onPointerDown, true);
  }, [open, value, onCommit]);

  React.useEffect(() => {
    if (!open) {
      setFocusedIndex(-1);
      return;
    }
    setFocusedIndex(filtered.length ? 0 : -1);
  }, [open, filtered.length]);

  React.useEffect(() => {
    if (!open || focusedIndex < 0 || !listRef.current) return;
    const el = listRef.current.children[focusedIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [focusedIndex, open]);

  function commit() {
    onCommit(value.trim());
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setOpen(true);
        setFocusedIndex((i) =>
          i < filtered.length - 1 ? i + 1 : i
        );
        break;

      case "ArrowUp":
        e.preventDefault();
        setFocusedIndex((i) => (i > 0 ? i - 1 : i));
        break;

      case "Enter":
        e.preventDefault();
        if (open && focusedIndex >= 0 && filtered[focusedIndex]) {
          onSelect(filtered[focusedIndex]);
          setOpen(false);
        } else {
          commit();
        }
        break;

      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  }

  return (
    <div
      ref={containerRef}
      className={`combobox${open ? " is-open" : ""}`}
    >
      <div className="combobox-trigger input">
        <input
          ref={inputRef}
          className="combobox-input"
          value={value}
          placeholder={placeholder}
          aria-label={ariaLabel}
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      {open && filtered.length > 0 && (
        <div className="combobox-menu">
          <div ref={listRef} className="combobox-options">
            {filtered.map((opt, i) => (
              <button
                key={opt.value}
                type="button"
                className={`combobox-option${
                  i === focusedIndex ? " is-focused" : ""
                }`}
                onMouseEnter={() => setFocusedIndex(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(opt);
                  setOpen(false);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
