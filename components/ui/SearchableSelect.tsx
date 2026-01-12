"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

export type SearchableOption = { value: string; label: string };

type Props = {
  // ===== shared =====
  options: SearchableOption[];
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  placeholder?: string;

  // ===== legacy select mode =====
  value?: string | null;
  onChange?: (next: string | null) => void;
  allowNull?: boolean;

  searchable?: boolean;
  searchPlaceholder?: string;

  /** ✅ legacy: keep menu open (used by @mention overlay) */
  forceOpen?: boolean;

  /** ✅ legacy: hide the trigger button (menu-only mode) */
  hideTrigger?: boolean;

  /** ✅ legacy: prefill query (e.g. what user typed after @) */
  initialQuery?: string;

  /** ✅ legacy: report query changes */
  onQueryChange?: (q: string) => void;

  // ===== combobox mode =====
  variant?: "select" | "combobox";

  /** combobox: controlled input text */
  inputValue?: string;

  /** combobox: called on each keystroke */
  onInputChange?: (next: string) => void;

  /** combobox: commit typed text on blur / Enter */
  onCommitText?: (text: string) => void;

  openOnFocus?: boolean;
  showAllOnEmpty?: boolean;
  menuMaxHeight?: number;
};

export default function SearchableSelect({
  options,
  className,
  ariaLabel,
  disabled = false,
  placeholder = "—",

  // select
  value = null,
  onChange,
  allowNull = true,
  searchable = true,
  searchPlaceholder = "Search…",
  forceOpen = false,
  hideTrigger = false,
  initialQuery = "",
  onQueryChange,

  // combobox
  variant = "select",
  inputValue,
  onInputChange,
  onCommitText,
  openOnFocus,
  showAllOnEmpty,
  menuMaxHeight = 260,
}: Props) {
  const isCombo = variant === "combobox";

  const [openState, setOpenState] = React.useState(false);
  const open = forceOpen ? true : openState;

  const [focusedIndex, setFocusedIndex] = React.useState(-1);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const comboInputRef = React.useRef<HTMLInputElement>(null);

  // internal query for select mode; combobox uses inputValue
  const [qInternal, setQInternal] = React.useState(initialQuery ?? "");
  React.useEffect(() => {
    setQInternal(initialQuery ?? "");
  }, [initialQuery]);

  const q = isCombo ? String(inputValue ?? "") : qInternal;

  const selected = options.find((o) => o.value === value) ?? null;

  const allItems = React.useMemo(
    () => options.map((o) => ({ value: o.value, label: o.label })),
    [options]
  );

  const filtered = React.useMemo(() => {
    if (!searchable) return allItems;

    const needle = q.trim().toLowerCase();
    const showAll =
      needle.length === 0 && (showAllOnEmpty ?? (isCombo ? true : false));

    if (showAll) return allItems;
    if (!needle) return [];

    return allItems.filter((item) =>
      String(item.label).toLowerCase().includes(needle)
    );
  }, [allItems, q, searchable, showAllOnEmpty, isCombo]);

  const effectiveOpenOnFocus = openOnFocus ?? (isCombo ? true : false);

// click-outside close (skip when forceOpen)
React.useEffect(() => {
  if (!open || forceOpen) return;

  function onPointerDownCapture(e: PointerEvent) {
    const el = e.target as Node | null;
    if (!el) return;

    if (!containerRef.current?.contains(el)) {
      setOpenState(false);
    }
  }

  // capture = true so we still see it even if something stops propagation later
  window.addEventListener("pointerdown", onPointerDownCapture, true);
  return () =>
    window.removeEventListener("pointerdown", onPointerDownCapture, true);
}, [open, forceOpen]);


  React.useEffect(() => {
    if (!open) {
      setFocusedIndex(-1);
      return;
    }

    // focus search box in select mode
    if (!isCombo && searchable) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }

    setFocusedIndex(filtered.length ? 0 : -1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    setFocusedIndex(filtered.length ? 0 : -1);
  }, [q, open, filtered.length]);

  React.useEffect(() => {
    if (!open || focusedIndex < 0 || !menuRef.current) return;
    const children = menuRef.current.querySelectorAll<HTMLElement>(".select-option");
    const el = children[focusedIndex];
    el?.scrollIntoView({ block: "nearest" });
  }, [focusedIndex, open]);

  function openMenu() {
    if (disabled) return;
    if (!forceOpen) setOpenState(true);
  }

  function closeMenu() {
    if (!forceOpen) setOpenState(false);
    setFocusedIndex(-1);
  }

  function handleSelectValue(nextValue: string | null) {
    if (disabled) return;

    // combobox: selecting an option should set input text too
    if (isCombo && nextValue) {
      const opt = options.find((o) => o.value === nextValue) ?? null;
      const label = opt?.label ?? "";
      onInputChange?.(label);
      onCommitText?.(label);
    }

    onChange?.(nextValue);
    closeMenu();

    if (!isCombo) triggerRef.current?.focus();
    else comboInputRef.current?.focus();
  }

  function commitComboText() {
    if (!isCombo) return;
    const text = String(inputValue ?? "").trim();
    onCommitText?.(text);
    closeMenu();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    // combobox keys (handled on input)
    if (isCombo) {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          if (!open) openMenu();
          setFocusedIndex((prev) =>
            prev < filtered.length - 1 ? prev + 1 : prev
          );
          return;

        case "ArrowUp":
          e.preventDefault();
          if (!open) openMenu();
          setFocusedIndex((prev) => (prev > 0 ? prev - 1 : prev));
          return;

        case "Enter":
          e.preventDefault();
          if (open && focusedIndex >= 0 && focusedIndex < filtered.length) {
            handleSelectValue(filtered[focusedIndex].value);
          } else {
            commitComboText();
          }
          return;

        case "Escape":
          e.preventDefault();
          closeMenu();
          return;
      }
      return;
    }

    // select keys (handled on trigger/container)
    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
        break;

      case "Enter":
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < filtered.length) {
          handleSelectValue(filtered[focusedIndex].value);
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
        closeMenu();
        break;
    }
  }

  const selectId = React.useId();

  return (
    <div
      ref={containerRef}
      className={`select${open ? " is-open" : ""}${disabled ? " is-disabled" : ""}${
        className ? ` ${className}` : ""
      }`}
      onKeyDown={!isCombo ? handleKeyDown : undefined}
    >
      {isCombo ? (
        <>
          <div className="select-trigger">
            <input
              ref={comboInputRef}

              value={String(inputValue ?? "")}
              placeholder={placeholder}
              disabled={disabled}
              aria-label={ariaLabel}
              onFocus={() => {
                if (effectiveOpenOnFocus) openMenu();
              }}
              onChange={(e) => {
                const next = e.target.value;
                onInputChange?.(next);
                openMenu();
              }}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                // if user clicks a menu item, it prevents blur via onMouseDown
                setTimeout(() => {
                  if (!containerRef.current?.contains(document.activeElement)) {
                    commitComboText();
                  }
                }, 0);
              }}
            />
            <button
              type="button"
              aria-label="Toggle suggestions"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => (open ? closeMenu() : openMenu())}
              disabled={disabled}
              style={{
                background: "transparent",
                border: 0,
                padding: 0,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: 0.9,
              }}
            >
              <Icon name="caret" />
            </button>
          </div>

          {open ? (
            <div
              id={`${selectId}-listbox`}
              className="select-menu"
              role="listbox"
              aria-label={ariaLabel}
            >
              <div
                ref={menuRef}
              >
                {filtered.length ? (
                  filtered.map((item, index) => (
                    <button
                      key={`${selectId}-item-${item.value}`}
                      type="button"
                      role="option"
                      className={`select-option${
                        index === focusedIndex ? " is-focused" : ""
                      }`}
                      onMouseEnter={() => setFocusedIndex(index)}
                      onMouseDown={(e) => e.preventDefault()} // keep input focus
                      onClick={() => handleSelectValue(item.value)}
                    >
                      {item.label}
                    </button>
                  ))
                ) : (
                  <div className="muted" style={{ padding: 10 }}>
                    No matches (you can keep what you typed)
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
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
              onClick={() => (open ? closeMenu() : openMenu())}
            >
              <span className="select-text">{selected?.label ?? placeholder}</span>
              <Icon name="caret" />
            </button>
          ) : null}

          {open ? (
            <div
              id={`${selectId}-listbox`}
              className="select-menu"
              role="listbox"
              aria-label={ariaLabel}
            >
              <div
                ref={menuRef}
              >
                {filtered.length ? (
                  filtered.map((item, index) => {
                    const isActive = item.value === value;
                    const isFocused = index === focusedIndex;

                    return (
                      <button
                        key={`${selectId}-item-${item.value}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={`select-option${isActive ? " is-active" : ""}${
                          isFocused ? " is-focused" : ""
                        }`}
                        onClick={() => handleSelectValue(item.value)}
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
                    value={qInternal}
                    onChange={(e) => {
                      setQInternal(e.target.value);
                      onQueryChange?.(e.target.value);
                    }}
                    placeholder={searchPlaceholder}
                    onKeyDown={(e) => {
                      if (e.key.length === 1) e.stopPropagation();
                    }}
                  />
                </div>
              ) : null}

            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
