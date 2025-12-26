"use client";

import * as React from "react";
import { useId } from "react";
import Icon from "@/components/ui/icons";

type Props = {
  id: string;
  label: string;
  children: React.ReactNode;
  open: boolean;
  onToggle: (id: string) => void;
  entity?: "base" | "task" | "project" | "company" | "contact";
};

export function SidebarDropdown({
  id,
  label,
  children,
  open,
  onToggle,
  entity = "base",
}: Props) {
  const panelId = useId();

  return (
    <div
      className={`sidebar-dropdown-wrap ${open ? "is-open" : ""}`}
      data-entity={entity}
    >
      <button
        type="button"
        className={`sidebar-link sidebar-link--dropdown ${open ? "is-open" : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
      >
        <span className="sidebar-link-txt">{label}</span>

        <span className="sidebar-caret" aria-hidden="true">
          <Icon name="caret" className="sidebar-caretIcon" />
        </span>
      </button>

      <div id={panelId} className="sidebar-dropdown-panel" aria-hidden={!open}>
        <div className="sidebar-dropdown-inner">{children}</div>
      </div>
    </div>
  );
}
