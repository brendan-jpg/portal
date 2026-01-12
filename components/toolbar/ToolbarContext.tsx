"use client";

import * as React from "react";

type ToolbarContextValue = {
  left: React.ReactNode; // title region (owned by title injector)
  leftInline: React.ReactNode; // inline add-ons to the right of title (filters, etc.)
  right: React.ReactNode; // right extras (notifications/profile)

  setLeft: (node: React.ReactNode) => void;
  setLeftInline: (node: React.ReactNode) => void;
  setRight: (node: React.ReactNode) => void;
};

const ToolbarContext = React.createContext<ToolbarContextValue | null>(null);

export function ToolbarProvider({ children }: { children: React.ReactNode }) {
  const [left, setLeft] = React.useState<React.ReactNode>(null);
  const [leftInline, setLeftInline] = React.useState<React.ReactNode>(null);
  const [right, setRight] = React.useState<React.ReactNode>(null);

  const value = React.useMemo(
    () => ({ left, leftInline, right, setLeft, setLeftInline, setRight }),
    [left, leftInline, right]
  );

  return (
    <ToolbarContext.Provider value={value}>{children}</ToolbarContext.Provider>
  );
}

export function useToolbar() {
  const ctx = React.useContext(ToolbarContext);
  if (!ctx) throw new Error("useToolbar must be used within <ToolbarProvider>");
  return ctx;
}
