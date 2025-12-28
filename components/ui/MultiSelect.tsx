"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

export type MultiSelectOption = { value: string; label: string };

type Props = {
  value: string[];
  options: MultiSelectOption[];
  placeholder?: string;
  onChange: (next: string[]) => void;

  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
};

export default function MultiSelect({
  value,
  options,
  placeholder = "—",
  onChange,
  className,
  ariaLabel,
  disabled = false,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [focusedIndex, setFocusedIndex] = React.useState(-1);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const selectedSet = React.useMemo(() => new Set(value.map(String)), [value]);

  const selectedLabels = React.useMemo(() => {
    const labels = options.filter((o) => selectedSet.has(o.value)).map((o) => o.label);
    return labels.length ? labels : [placeholder];
  }, [options, selectedSet, placeholder]);

  // Close on outside click
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  // Reset focused index when opening
  React.useEffect(() => {
    if (open) {
      const firstSelected = options.findIndex((o) => selectedSet.has(o.value));
      setFocusedIndex(firstSelected >= 0 ? firstSelected : 0);
    } else {
      setFocusedIndex(-1);
    }
  }, [open, options, selectedSet]);

  function toggleValue(v: string) {
    const next = new Set(selectedSet);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    onChange(Array.from(next));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;

      case "Enter":
      case " ":
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < options.length) {
          toggleValue(options[focusedIndex].value);
        }
        break;

      case "ArrowDown":
        e.preventDefault();
        setFocusedIndex((prev) => (prev < options.length - 1 ? prev + 1 : prev));
        break;

      case "ArrowUp":
        e.preventDefault();
        setFocusedIndex((prev) => (prev > 0 ? prev - 1 : prev));
        break;

      case "Home":
        e.preventDefault();
        setFocusedIndex(0);
        break;

      case "End":
        e.preventDefault();
        setFocusedIndex(options.length - 1);
        break;

      case "Tab":
        setOpen(false);
        break;
    }
  }

  // Scroll focused option into view
  React.useEffect(() => {
    if (open && focusedIndex >= 0 && menuRef.current) {
      const el = menuRef.current.children[focusedIndex] as HTMLElement;
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [focusedIndex, open]);

  const selectId = React.useId();

  return (
    <div
      ref={containerRef}
      className={`select${open ? " is-open" : ""}${disabled ? " is-disabled" : ""}${
        className ? ` ${className}` : ""
      }`}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        className="select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${selectId}-listbox`}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="select-text">
          {selectedLabels.length > 2
            ? `${selectedLabels[0]} +${selectedLabels.length - 1}`
            : selectedLabels.join(", ")}
        </span>
        <Icon name="caret" />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={`${selectId}-listbox`}
          className="select-menu"
          role="listbox"
          aria-label={ariaLabel}
          aria-multiselectable="true"
          aria-activedescendant={
            focusedIndex >= 0 ? `${selectId}-option-${focusedIndex}` : undefined
          }
        >
          {options.map((opt, index) => {
            const isActive = selectedSet.has(opt.value);
            const isFocused = index === focusedIndex;

            return (
              <button
                key={`${selectId}-item-${opt.value}`}
                id={`${selectId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`select-option${isActive ? " is-active" : ""}${
                  isFocused ? " is-focused" : ""
                }`}
                onClick={() => toggleValue(opt.value)}
                onMouseEnter={() => setFocusedIndex(index)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
