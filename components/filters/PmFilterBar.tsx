"use client";

import * as React from "react";

export default function PmFilterBar({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  // Uses your WP classes: filter-wrap + revenue-filter-wrap
  return (
    <div className={`filter-wrap revenue-filter-wrap ${className}`.trim()}>
      {children}
    </div>
  );
}
