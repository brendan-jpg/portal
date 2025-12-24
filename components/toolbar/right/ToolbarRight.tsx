"use client";

import * as React from "react";
import { useToolbar } from "../ToolbarContext";

export function ToolbarRight({ children }: { children: React.ReactNode }) {
  const { setRight } = useToolbar();

  React.useEffect(() => {
    setRight(children);
    return () => setRight(null);
  }, [children, setRight]);

  return null;
}
