"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

export type SearchableOption = { value: string; label: string };

type Props = {
  value: string | null;
  options: SearchableOption[];
  placeholder?: string;
  onChange: (next: string | null) => void;

  allowNull?: boolean;

  className?: string;
  ariaLabel?: string;
  disabled?: boolean;

  searchable?: boolean;
  searchPlaceholder?: string;

  /** force the menu open (no click) */
  forceOpen?: boolean;

  /** hide the trigger button (menu-only mode) */
  hideTrigger?: boolean;

  /** set query from parent (e.g. typed @token) */
  initialQuery?: string;

  /** get query changes back if you want */
  onQueryChange?: (q: string) => void;
};

export default function SearchableSelect({
  value,
  options,
  placeholder = "—",
  onChange,
  allowNull = true,
  className,
  ariaLabel,
  disabled = false,
  searchable = true,
  searchPlaceholder = "Search…",
  forceOpen = false,
  hideTrigger = false,
  initialQuery = "",
  onQueryChange,
}: Props) {
  const [openState, setOpenState] = React.useState(false);
  const open = forceOpen ? true : openState;

  const [focusedIndex, setFocusedIndex] = React.useState(-1);
  const [q, setQ] = React.useState(initialQuery ?? "");

  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setQ(initialQuery ?? "");
  }, [initialQuery]);

  const selected = options.find((o) => o.value === value) ?? null;

  // Build selectable items. IMPORTANT:
  // - allowNull defaults true, but we do NOT add a "Pick a user" item here.
  // - placeholder is only used for the trigger text when no value is selected.
  const allItems = React.useMemo(() => {
    return options.map((o) => ({ value: o.value, label: o.label }));
  }, [options]);

  const filtered = React.useMemo(() => {
    if (!searchable) return allItems;
    const needle = q.trim().toLowerCase();
    if (!needle) return allItems;

    return allItems.filter((item) =>
      String(item.label).toLowerCase().includes(needle)
    );
  }, [allItems, q, searchable]);

  // Close on outside click (only if not forceOpen)
  React.useEffect(() => {
    if (!open || forceOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpenState(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, forceOpen]);

  // Focus search when opened
  React.useEffect(() => {
    if (!open) {
      setFocusedIndex(-1);
      return;
    }

    requestAnimationFrame(() => {
      if (searchable) searchRef.current?.focus();
    });

    setFocusedIndex(filtered.length ? 0 : -1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // If filter changes while open, keep focus on first match
  React.useEffect(() => {
    if (!open) return;
    setFocusedIndex(filtered.length ? 0 : -1);
  }, [q, open, filtered.length]);

  function handleSelect(itemValue: string | null) {
    onChange(itemValue);
    if (!forceOpen) {
      setOpenState(false);
      triggerRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        setOpenState(true);
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        if (!forceOpen) {
          setOpenState(false);
          triggerRef.current?.focus();
        }
        break;

      case "Enter":
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < filtered.length) {
          const item = filtered[focusedIndex];
          handleSelect(item.value ?? null);
        }
        break;

      case "ArrowDown":
        e.preventDefault();
        setFocusedIndex((prev) =>
          prev < filtered.length - 1 ? prev + 1 : prev
        );
        break;

      case "ArrowUp":
        e.preventDefault();
        setFocusedIndex((prev) => (prev > 0 ? prev - 1 : prev));
        break;

      case "Home":
        e.preventDefault();
        setFocusedIndex(filtered.length ? 0 : -1);
        break;

      case "End":
        e.preventDefault();
        setFocusedIndex(filtered.length ? filtered.length - 1 : -1);
        break;

      case "Tab":
        if (!forceOpen) setOpenState(false);
        break;
    }
  }

  // Scroll focused into view
  React.useEffect(() => {
    if (!open || focusedIndex < 0 || !menuRef.current) return;
    const children = menuRef.current.querySelectorAll<HTMLElement>(
      ".select-option"
    );
    const el = children[focusedIndex];
    el?.scrollIntoView({ block: "nearest" });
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
      {!hideTrigger ? (
        <button
          ref={triggerRef}
          type="button"
          className="select-trigger"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${selectId}-listbox`}
          disabled={disabled}
          onClick={() => setOpenState((v) => !v)}
        >
          <span className="select-text">{selected?.label ?? placeholder}</span>
          <Icon name="caret" />
        </button>
      ) : null}

      {open && (
        <div
          id={`${selectId}-listbox`}
          className="select-menu"
          role="listbox"
          aria-label={ariaLabel}
        >
          {/* options first */}
          <div ref={menuRef} style={{ maxHeight: 260, overflow: "auto" }}>
            {filtered.length ? (
              filtered.map((item, index) => {
                const isActive = item.value === value;
                const isFocused = index === focusedIndex;

                return (
                  <button
                    key={`${selectId}-item-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`select-option${isActive ? " is-active" : ""}${
                      isFocused ? " is-focused" : ""
                    }`}
                    onClick={() => handleSelect(item.value ?? null)}
                    onMouseEnter={() => setFocusedIndex(index)}
                  >
                    {item.label}
                  </button>
                );
              })
            ) : (
              <div className="muted" style={{ padding: 10 }}>
                No matches
              </div>
            )}
          </div>

          {/* search last (sticky) */}
          {searchable ? (
            <div
              style={{

                borderTop: "1px solid var(--border)",
                position: "sticky",
                bottom: 0,
                zIndex: 2,
                background: "var(--surface-2)",
              }}
            >
              <input
                ref={searchRef}
                className="input"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  onQueryChange?.(e.target.value);
                }}
                placeholder={searchPlaceholder}
                onKeyDown={(e) => {
                  // allow normal typing without bubbling
                  if (e.key.length === 1) e.stopPropagation();
                }}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
