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

const ENTITY_ICON: Record<Entity, React.ComponentProps<typeof Icon>["name"]> = {
  company: "company",
  contact: "contact",
  project: "project",
  task: "task",
  team: "team",
  lead: "contact",
  base: "status",
};

type CreateConfig = {
  label?: string;
  icon?: React.ReactNode;
  ariaLabel?: string;
  panel: (ctx: { close: () => void }) => React.ReactNode;
};

type Props = {
  entity: Entity;
  title: string;
  subtitle?: string;

  center?: React.ReactNode;
  right?: React.ReactNode;

  onNew?: () => void;
  newLabel?: string;
  showNewButton?: boolean;

  create?: CreateConfig;
  isCompact?: boolean;

  /** ✅ Uncontrolled: initial open state */
  defaultOpen?: boolean;

  /** ✅ Controlled: parent owns open state (optional) */
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
};

export default function ArchiveIntro({
  entity,
  title,
  subtitle,
  center,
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

  // If defaultOpen changes (rare), keep uncontrolled state in sync.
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

  const shouldShowDefaultNew =
    right == null && showNewButton && Boolean(onNew) && !create;

  return (
    <div data-entity={entity} className="pm-archive-intro">
      <div className={`pm-page-intro ${isCompact ? "is-compact" : ""}`}>
        {/* LEFT */}
        <div className="pm-page-intro__left">
          <div className="pm-page-intro__title">
            <span className="pm-page-intro__icon">
              <Icon name={ENTITY_ICON[entity]} />
            </span>

            <div className="pm-page-intro__text">
              {subtitle ? (
                <div className="pm-page-intro__subtitle">{subtitle}</div>
              ) : null}

              <h1 className="pm-h1">{title}</h1>
            </div>
          </div>
        </div>

        {/* CENTER */}
        <div className="pm-page-intro__center">{center ?? null}</div>

        {/* RIGHT */}
        <div className="pm-page-intro__right">
          {right ?? null}

          {create && (
            <button
              className="pm-new-toggle-btn"
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label={isIconOnly ? create.ariaLabel ?? createLabel : undefined}
              title={isIconOnly ? createLabel : undefined}
            >
              {isIconOnly ? createIcon : createLabel}
            </button>
          )}

          {shouldShowDefaultNew && (
            <button className="pm-btn" type="button" onClick={onNew}>
              {defaultNewLabel}
            </button>
          )}
        </div>
      </div>

      {create && open ? (
        <div className="pm-new-toggle-panel">{create.panel({ close })}</div>
      ) : null}
    </div>
  );
}
