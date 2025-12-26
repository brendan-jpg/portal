"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";

type Entity = "company" | "contact" | "project" | "task" | "base";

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
};

export default function SingleIntro({ entity, title,  }: Props) {
  return (
    <div data-entity={entity} className="page-intro page-intro--single">
      <div className="page-intro__left">
        <div className="page-intro__title">
          <span className="page-intro__icon">
            <Icon name={ENTITY_ICON[entity]} />
          </span>

          <div className="page-intro__text">
            <h1 className="h1">{title}</h1>
            { (
              <div className="page-intro__">
                {}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
