"use client";

import * as React from "react";

type Opts<T> = {
  value: T;
  onCommit: (next: T) => void | Promise<void>;
  equals?: (a: T, b: T) => boolean;
};

export function useInlineDraft<T>({ value, onCommit, equals }: Opts<T>) {
  const eq = equals ?? Object.is;

  const [draft, setDraft] = React.useState<T>(value);
  const [isEditing, setIsEditing] = React.useState(false);
  const lastCommittedRef = React.useRef<T>(value);

  // Only sync draft from props when NOT editing (prevents cursor jumps)
  React.useEffect(() => {
    if (!isEditing && !eq(value, lastCommittedRef.current)) {
      lastCommittedRef.current = value;
      setDraft(value);
    }
  }, [value, isEditing, eq]);

  async function commit(next?: T) {
    const v = next ?? draft;
    if (eq(v, lastCommittedRef.current)) return;

    lastCommittedRef.current = v; // optimistic local commit to stop re-sync churn
    await onCommit(v);
  }

  return {
    draft,
    setDraft,
    isEditing,
    bind: {
      value: draft as any,
      onFocus: () => setIsEditing(true),
      onBlur: async () => {
        setIsEditing(false);
        await commit();
      },
      onKeyDown: async (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
          (e.target as HTMLElement).blur(); // triggers commit via onBlur
        }
        if (e.key === "Escape") {
          setDraft(lastCommittedRef.current);
          (e.target as HTMLElement).blur();
        }
      },
    },
    commit,
  };
}
