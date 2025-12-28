"use client";

import * as React from "react";
import { useToolbar } from "./ToolbarContext";

export default function ToolbarRenderer() {
  const { left, right } = useToolbar();

  return (
    <div className="toolbar" role="banner">
      <div className="toolbar__left">{left}</div>
      <div className="toolbar__spacer" />
      <div className="toolbar__extras">{right}</div>
    </div>
  );
}
