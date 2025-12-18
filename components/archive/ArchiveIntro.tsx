"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

type Entity = "company" | "contact" | "project" | "task" | "team" | "base";

const ENTITY_LABEL: Record<Entity, string> = {
  company: "Company",
  contact: "Contact",
  project: "Project",
  task: "Task",
  team: "Team member",
  base: "Item",
};

const ENTITY_ICON: Record<Entity, React.ComponentProps<typeof Icon>["name"]> = {
  company: "company",
  contact: "contact",
  project: "project",
  task: "task",
  team: "team",
  base: "status",
};

type CreateConfig = {
  label?: string; // defaults to `New ${ENTITY_LABEL[entity]}`
  icon?: React.ReactNode; // e.g. <Icon name="plus" />
  ariaLabel?: string; // for icon-only buttons
  panel: (ctx: { close: () => void }) => React.ReactNode;
};

type Props = {
  entity: Entity;
  title: string;

  subtitle?: string;

  // Center slot (filters, tabs, search, etc.)
  center?: React.ReactNode;

  // Right slot (extra controls)
  right?: React.ReactNode;

  // Back-compat: simple "New" button
  onNew?: () => void;
  newLabel?: string;

  // Optional: allow hiding the right button even if onNew exists (rare)
  showNewButton?: boolean;

  // ✅ NEW: inline create panel that renders like a card row
  create?: CreateConfig;

  // Optional compact spacing
  isCompact?: boolean;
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
}: Props) {
  const [open, setOpen] = React.useState(false);

  function close() {
    setOpen(false);
  }

  const defaultNewLabel = newLabel ?? `New ${ENTITY_LABEL[entity]}`;
  const createLabel = create?.label ?? defaultNewLabel;
  const createIcon = create?.icon ?? <Icon name="plus" />;

  // If they pass an icon, treat trigger as icon-only (like your WP toggle)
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
          {/* custom right slot always allowed */}
          {right ?? null}

          {create && (
            <button
              className="pm-new-toggle-btn"
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={isIconOnly ? create.ariaLabel ?? createLabel : undefined}
              title={isIconOnly ? createLabel : undefined}
            >
              {isIconOnly ? createIcon : createLabel}
            </button>
          )}

          {/* Back-compat default New button (only when no `right` and no `create`) */}
          {shouldShowDefaultNew && (
            <button className="pm-btn" type="button" onClick={onNew}>
              {defaultNewLabel}
            </button>
          )}
        </div>
      </div>

      {/* Inline create panel row (pushes list down) */}
      {create && open ? (
        <div className="pm-new-toggle-panel">{create.panel({ close })}</div>
      ) : null}
    </div>
  );
}

