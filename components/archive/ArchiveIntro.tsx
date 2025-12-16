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
  title: string;                 // e.g. "Companies"
  onNew?: () => void;             // optional handler for later
  newLabel?: string;              // overrides default ("New Company", etc.)
};

export default function ArchiveIntro({ entity, title, onNew, newLabel }: Props) {
  const btnLabel = newLabel ?? `New ${ENTITY_LABEL[entity]}`;

  return (
    <div data-entity={entity} className="pm-page-intro">
      <div className="pm-page-intro__left">
        <div className="pm-page-intro__title">
          <span className="pm-page-intro__icon">
            <Icon name={ENTITY_ICON[entity]} />
          </span>
          <h1 className="pm-h1">{title}</h1>
        </div>
      </div>

      <div className="pm-page-intro__center" />

     <div className="pm-page-intro__right">
  {onNew && (
    <button className="pm-btn" type="button" onClick={onNew}>
      {btnLabel}
    </button>
  )}
</div>
    </div>
  );
}
