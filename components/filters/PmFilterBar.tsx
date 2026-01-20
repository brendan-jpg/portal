"use client";

import * as React from "react";

export default function PmFilterBar({
  children,
  className = "",
  entity,
}: {
  children: React.ReactNode;
  className?: string;
  entity?: string;
}) {
  return (
    <div
      className={`filter-wrap revenue-filter-wrap ${className}`.trim()}
      data-entity={entity}
    >
      {children}
    </div>
  );
}
