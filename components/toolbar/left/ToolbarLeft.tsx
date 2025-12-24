"use client";

import * as React from "react";
import { useToolbar } from "../ToolbarContext";

/**
 * ToolbarLeft
 * -----------
 * Injects content into the LEFT region of the global toolbar.
 * Cleans up automatically on unmount / route change.
 */
export function ToolbarLeft({ children }: { children: React.ReactNode }) {
  const { setLeft } = useToolbar();

  React.useEffect(() => {
    setLeft(children);
    return () => setLeft(null);
  }, [children, setLeft]);

  return null;
}
