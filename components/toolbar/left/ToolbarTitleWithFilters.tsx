// ToolbarTitleWithFilters.tsx
"use client";

import * as React from "react";
import { ToolbarLeft } from "./ToolbarLeft";
import { ToolbarTitle } from "./ToolbarTitle";
import type { Entity } from "./ToolbarTitle";

export function ToolbarTitleWithFilters({
  entity,
  title,
  filters,
}: {
  entity: Entity;
  title: string;
  filters?: React.ReactNode;
}) {
  return (
    <ToolbarLeft>
      <div className="toolbar-leftRow">
        <ToolbarTitle entity={entity} title={title} />
        {filters ? <div className="toolbar-leftRow__filters">{filters}</div> : null}
      </div>
    </ToolbarLeft>
  );
}
