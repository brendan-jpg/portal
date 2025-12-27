"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

export type SelectOption = { value: string; label: string };

type Props = {
  value: string | null;
  options: SelectOption[];
  placeholder?: string;
  onChange: (next: string | null) => void;

  // Optional: allow clearing to null
  allowNull?: boolean;

  // Styling + accessibility
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
};

export default function Select({
  value,
  options,
  placeholder = "—",
  onChange,
  allowNull = true,
  className,
  ariaLabel,
  disabled = false,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [focusedIndex, setFocusedIndex] = React.useState(-1);
  
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  // All selectable items (null option + regular options)
  const allItems = React.useMemo(() => {
    const items = allowNull ? [{ value: null, label: placeholder }] : [];
    return [...items, ...options.map(o => ({ value: o.value, label: o.label }))];
  }, [allowNull, placeholder, options]);

  // Close on outside click
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  // Reset focused index when opening
  React.useEffect(() => {
    if (open) {
      // Find current value's index
      const currentIndex = allItems.findIndex(
        (item) => item.value === value
      );
      setFocusedIndex(currentIndex >= 0 ? currentIndex : 0);
    } else {
      setFocusedIndex(-1);
    }
  }, [open, value, allItems]);

  // Keyboard navigation
  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    if (!open) {
      // Open on Enter, Space, or Arrow keys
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
        if (focusedIndex >= 0 && focusedIndex < allItems.length) {
          const item = allItems[focusedIndex];
          onChange(item.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
        break;

      case "ArrowDown":
        e.preventDefault();
        setFocusedIndex((prev) =>
          prev < allItems.length - 1 ? prev + 1 : prev
        );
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
        setFocusedIndex(allItems.length - 1);
        break;

      case "Tab":
        // Allow natural tab behavior but close dropdown
        setOpen(false);
        break;
    }
  }

  // Scroll focused option into view
  React.useEffect(() => {
    if (open && focusedIndex >= 0 && menuRef.current) {
      const focusedElement = menuRef.current.children[focusedIndex] as HTMLElement;
      if (focusedElement) {
        focusedElement.scrollIntoView({
          block: "nearest",
          behavior: "smooth",
        });
      }
    }
  }, [focusedIndex, open]);

  function handleSelect(itemValue: string | null) {
    onChange(itemValue);
    setOpen(false);
    triggerRef.current?.focus();
  }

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
        <span className="select-text">{selected?.label ?? placeholder}</span>
        <Icon name="caret" />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={`${selectId}-listbox`}
          className="select-menu"
          role="listbox"
          aria-label={ariaLabel}
          aria-activedescendant={
            focusedIndex >= 0 ? `${selectId}-option-${focusedIndex}` : undefined
          }
        >
          {allItems.map((item, index) => {
            const isActive = item.value === value;
            const isFocused = index === focusedIndex;

            return (
              <button
                key={`${selectId}-item-${index}`}
                id={`${selectId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`select-option${isActive ? " is-active" : ""}${
                  isFocused ? " is-focused" : ""
                }`}
                onClick={() => handleSelect(item.value)}
                onMouseEnter={() => setFocusedIndex(index)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}