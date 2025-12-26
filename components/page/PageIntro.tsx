"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

type Entity = "company" | "contact" | "project" | "task" | "team" | "lead" | "base";

const ENTITY_LABEL: Record<Entity, string> = {
  company: "Company",
  contact: "Contact",
  project: "Project",
  task: "Task",
  team: "Team member",
  lead: "Lead",
  base: "Item",
};

type CreateConfig = {
  /** Button text (defaults to New {Entity}) */
  label?: string;

  /** If provided, button becomes icon-only and uses ariaLabel for accessibility */
  icon?: React.ReactNode;

  /** Accessible label for icon-only button */
  ariaLabel?: string;

  /** Render the create panel when open */
  panel: (ctx: { close: () => void }) => React.ReactNode;
};

type Props = {
  entity: Entity;

  /** Optional title (display name) for ID pages */
  title?: React.ReactNode;

  /** LEFT area (filters/controls) */
  left?: React.ReactNode;

  /** RIGHT area (actions: create/new/etc.) */
  right?: React.ReactNode;

  /** Default "New X" button (only shows when create is not provided) */
  onNew?: () => void;
  newLabel?: string;
  showNewButton?: boolean;

  /** Optional inline create toggle (panel) */
  create?: CreateConfig;

  isCompact?: boolean;

  /** Uncontrolled: initial open state */
  defaultOpen?: boolean;

  /** Controlled: parent owns open state (optional) */
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
};

export default function PageIntro({
  entity,
  title,
  left,
  right,

  onNew,
  newLabel,
  showNewButton = true,

  create,
  isCompact,

  defaultOpen = false,
  open: openControlled,
  onOpenChange,
}: Props) {
  const isControlled = typeof openControlled === "boolean";
  const [openUncontrolled, setOpenUncontrolled] = React.useState(defaultOpen);

  React.useEffect(() => {
    if (!isControlled) setOpenUncontrolled(defaultOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultOpen]);

  const open = isControlled ? (openControlled as boolean) : openUncontrolled;

  function setOpen(next: boolean) {
    if (!isControlled) setOpenUncontrolled(next);
    onOpenChange?.(next);
  }

  function close() {
    setOpen(false);
  }

  const defaultNewLabel = newLabel ?? `New ${ENTITY_LABEL[entity]}`;

  const createLabel = create?.label ?? defaultNewLabel;
  const createIcon = create?.icon ?? <Icon name="plus" />;
  const isIconOnly = Boolean(create?.icon);

  const shouldShowDefaultNew = showNewButton && Boolean(onNew) && !create;

  const hasHeader = Boolean(title);

  return (
    <div data-entity={entity} className="page-introWrap">
      <div className={`page-intro ${isCompact ? "is-compact" : ""}`}>
        <div className="page-intro__left">
          {hasHeader ? (
            <div>
              <div className="kicker">{ENTITY_LABEL[entity]}</div>
              <div className="h1">{title}</div>

              {/* If you also passed filters/controls, render them under the title */}
              {left ? <div style={{ marginTop: 10 }}>{left}</div> : null}
            </div>
          ) : (
            left ?? null
          )}
        </div>

        <div className="page-intro__right">
          {right ?? null}

          {create ? (
            <button
              className="new-toggle-btn"
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label={isIconOnly ? create.ariaLabel ?? createLabel : undefined}
              title={isIconOnly ? createLabel : undefined}
            >
              {isIconOnly ? createIcon : createLabel}
            </button>
          ) : null}

          {shouldShowDefaultNew ? (
            <button className="btn" type="button" onClick={onNew}>
              {defaultNewLabel}
            </button>
          ) : null}
        </div>
      </div>

      {create && open ? (
        <div className="new-toggle-panel">{create.panel({ close })}</div>
      ) : null}
    </div>
  );
}
