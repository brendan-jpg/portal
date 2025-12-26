import * as React from "react";

export function PageGrid({
  entity,
  children,
  className,
}: {
  entity?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`page-grid${className ? ` ${className}` : ""}`} data-entity={entity}>
      {children}
    </div>
  );
}

export function PageMain({ children }: { children: React.ReactNode }) {
  return <div className="page-main">{children}</div>;
}

export function PageSide({
  children,
  empty,
}: {
  children?: React.ReactNode;
  empty?: React.ReactNode;
}) {
  // If nothing was supplied, render an optional empty state (or nothing).
  if (!children) return <div className="page-side">{empty ?? null}</div>;
  return <div className="page-side">{children}</div>;
}
