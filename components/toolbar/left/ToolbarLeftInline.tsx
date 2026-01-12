"use client";

import * as React from "react";
import { useToolbar } from "../ToolbarContext";

/**
 * ToolbarLeftInline
 * -----------------
 * Injects content that renders to the RIGHT of the toolbar title.
 *
 * ✅ Guarded to avoid infinite loops when callers pass unstable ReactNodes.
 */
export function ToolbarLeftInline({ children }: { children: React.ReactNode }) {
  const { setLeftInline } = useToolbar();
  const lastRef = React.useRef<React.ReactNode>(null);

  React.useEffect(() => {
    if (Object.is(lastRef.current, children)) return;

    lastRef.current = children;
    setLeftInline(children);

    return () => {
      lastRef.current = null;
      setLeftInline(null);
    };
  }, [children, setLeftInline]);

  return null;
}
