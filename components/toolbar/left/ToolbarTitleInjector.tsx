"use client";

import * as React from "react";
import { ToolbarLeft } from "./ToolbarLeft";
import { ToolbarTitle } from "./ToolbarTitle";
import type { Entity } from "./ToolbarTitle";

export default function ToolbarTitleInjector({
  entity,
  title,
}: {
  entity: Entity;
  title: string;
}) {
  return (
    <ToolbarLeft>
      <ToolbarTitle entity={entity} title={title} />
    </ToolbarLeft>
  );
}
