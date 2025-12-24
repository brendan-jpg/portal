"use client";

import * as React from "react";

type ToolbarContextValue = {
  left: React.ReactNode; // page-specific left content (title, etc.)
  right: React.ReactNode; // page-specific right extras (optional)
  setLeft: (node: React.ReactNode) => void;
  setRight: (node: React.ReactNode) => void;
};

const ToolbarContext = React.createContext<ToolbarContextValue | null>(null);

export function ToolbarProvider({ children }: { children: React.ReactNode }) {
  const [left, setLeft] = React.useState<React.ReactNode>(null);
  const [right, setRight] = React.useState<React.ReactNode>(null);

  const value = React.useMemo(
    () => ({ left, right, setLeft, setRight }),
    [left, right]
  );

  return <ToolbarContext.Provider value={value}>{children}</ToolbarContext.Provider>;
}

export function useToolbar() {
  const ctx = React.useContext(ToolbarContext);
  if (!ctx) throw new Error("useToolbar must be used within <ToolbarProvider>");
  return ctx;
}
