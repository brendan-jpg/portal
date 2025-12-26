"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

export type Entity = "company" | "contact" | "project" | "task" | "team" | "lead" | "base";

const ENTITY_ICON: Record<Entity, React.ComponentProps<typeof Icon>["name"]> = {
  company: "company",
  contact: "contact",
  project: "project",
  task: "task",
  team: "team",
  lead: "contact",
  base: "status",
};

type Props = {
  entity: Entity;
  title: string;
};

export function ToolbarTitle({ entity, title }: Props) {
  return (
    <div data-entity={entity} className="toolbar-title">
      <span className="toolbar-title__icon" aria-hidden="true">
        <Icon name={ENTITY_ICON[entity]} />
      </span>

      <div className="toolbar-title__text">
        <div className="toolbar-title__main">{title}</div>
      </div>
    </div>
  );
}
