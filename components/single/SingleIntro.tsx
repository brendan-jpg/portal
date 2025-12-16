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
  title: string;        // e.g. "Acme Roofing"
  subtitle?: string;    // optional kicker / helper text
};

export default function SingleIntro({ entity, title, subtitle }: Props) {
  return (
    <div data-entity={entity} className="pm-page-intro pm-page-intro--single">
      <div className="pm-page-intro__left">
        <div className="pm-page-intro__title">
          <span className="pm-page-intro__icon">
            <Icon name={ENTITY_ICON[entity]} />
          </span>

          <div className="pm-page-intro__text">
            <h1 className="pm-h1">{title}</h1>
            {subtitle && (
              <div className="pm-page-intro__subtitle pm-muted">
                {subtitle}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
