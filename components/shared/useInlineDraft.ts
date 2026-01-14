import * as React from "react";

type DraftOpts<T> = {
  value: T;
  onCommit: (value: T) => void | Promise<void>;
};

export function useInlineDraft<T>({ value, onCommit }: DraftOpts<T>) {
  const [draft, setDraft] = React.useState<T>(value);

  const committedRef = React.useRef(value);
  const onCommitRef = React.useRef(onCommit);

  React.useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  // sync external value → draft
  React.useEffect(() => {
    setDraft(value);
    committedRef.current = value;
  }, [value]);

  const commit = React.useCallback(() => {
    if (draft !== committedRef.current) {
      committedRef.current = draft;
      onCommitRef.current(draft);
    }
  }, [draft]);

  // auto-commit on blur
  const bind = {
    value: draft as any,
    onChange: (e: any) => setDraft(e.target.value),
    onBlur: commit,
    onFocus: () => {}, // noop, allows spreading
    onKeyDown: () => {}, // noop, allows spreading
  };

  // 🔑 NEW: allow parent to force a commit
  return {
    draft,
    setDraft,
    commit,
    bind,
  };
}