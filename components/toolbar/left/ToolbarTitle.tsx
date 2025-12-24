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
  ?: string;
};

export function ToolbarTitle({ entity, title,  }: Props) {
  return (
<div data-entity={entity} className="pm-toolbar-title">
  <span className="pm-toolbar-title__icon">
    <Icon name={ENTITY_ICON[entity]} />
  </span>

  <div className="pm-toolbar-title__text">
    { ? <div className="pm-toolbar-title__">{}</div> : null}
    <div className="pm-toolbar-title__main">{title}</div>
  </div>
</div>

  );
}
