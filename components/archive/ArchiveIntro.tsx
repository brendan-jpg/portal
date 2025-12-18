"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

type Entity = "company" | "contact" | "project" | "task" | "base";

const ENTITY_LABEL: Record<Entity, string> = {
  company: "Company",
  contact: "Contact",
  project: "Project",
  task: "Task",
  base: "Item",
};

const ENTITY_ICON: Record<Entity, React.ComponentProps<typeof Icon>["name"]> = {
  company: "company",
  contact: "contact",
  project: "project",
  task: "task",
  base: "status",
};

type Props = {
  entity: Entity;
  title: string;

  // Center slot (filters, tabs, search, etc.)
  center?: React.ReactNode;

  // Right slot (create button, inline form, etc.)
  right?: React.ReactNode;

  // Back-compat: simple "New" button
  onNew?: () => void;
  newLabel?: string;

  // Optional: allow hiding the right button even if onNew exists (rare)
  showNewButton?: boolean;
};

export default function ArchiveIntro({
  entity,
  title,
  center,
  right,

  onNew,
  newLabel,
  showNewButton = true,
}: Props) {
  const btnLabel = newLabel ?? `New ${ENTITY_LABEL[entity]}`;

  return (
    <div data-entity={entity} className="pm-page-intro">
      {/* LEFT */}
      <div className="pm-page-intro__left">
        <div className="pm-page-intro__title">
          <span className="pm-page-intro__icon">
            <Icon name={ENTITY_ICON[entity]} />
          </span>
          <h1 className="pm-h1">{title}</h1>
        </div>
      </div>

      {/* CENTER */}
      <div className="pm-page-intro__center">{center ?? null}</div>

      {/* RIGHT */}
      <div className="pm-page-intro__right">
        {right ?? null}

        {right == null && showNewButton && onNew && (
          <button className="pm-btn" type="button" onClick={onNew}>
            {btnLabel}
          </button>
        )}
      </div>
    </div>
  );
}
