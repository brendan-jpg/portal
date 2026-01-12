"use client";

import * as React from "react";
import { useToolbar } from "../ToolbarContext";

/**
 * ToolbarLeft
 * -----------
 * Injects content into the LEFT region of the global toolbar.
 * Cleans up automatically on unmount / route change.
 *
 * ✅ Guarded to avoid infinite loops when callers pass unstable ReactNodes.
 */
export function ToolbarLeft({ children }: { children: React.ReactNode }) {
  const { setLeft } = useToolbar();
  const lastRef = React.useRef<React.ReactNode>(null);

  React.useEffect(() => {
    // Only set if identity actually changed
    if (Object.is(lastRef.current, children)) return;

    lastRef.current = children;
    setLeft(children);

    return () => {
      lastRef.current = null;
      setLeft(null);
    };
  }, [children, setLeft]);

  return null;
}
