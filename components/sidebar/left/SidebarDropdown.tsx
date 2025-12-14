"use client";

import { useId, useState } from "react";

export function SidebarDropdown({
  label,
  postType = "base",
  children,
}: {
  label: string;
  postType?: "task" | "company" | "project" | "contact" | "base" | "deal";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={`pm-sidebar-dropdown-wrap ${open ? "is-open" : ""}`} data-post-type={postType}>
      <button
        type="button"
        className="pm-sidebar-dropdown-btn"
        aria-expanded={open ? "true" : "false"}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{label}</span>
        <span className="pm-sidebar-caret" aria-hidden="true">▾</span>
      </button>

      <div
        id={panelId}
        className="pm-sidebar-dropdown-panel"
        aria-hidden={open ? "false" : "true"}
      >
        {children}
      </div>
    </div>
  );
}
