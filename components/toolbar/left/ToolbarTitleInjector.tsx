"use client";

import * as React from "react";
import { ToolbarLeft } from "./ToolbarLeft";
import { ToolbarTitle } from "./ToolbarTitle";
import { useToolbar } from "../ToolbarContext";
import type { Entity } from "./ToolbarTitle";

export default function ToolbarTitleInjector({
  entity,
  title,
}: {
  entity: Entity;
  title: string;
}) {
  const { leftInline } = useToolbar();

  return (
    <ToolbarLeft>
      <div className="toolbar-leftRow">
        <ToolbarTitle entity={entity} title={title} />
        {leftInline ? (
          <div className="toolbar-leftRow__inline">{leftInline}</div>
        ) : null}
      </div>
    </ToolbarLeft>
  );
}
