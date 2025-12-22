// components/shared/useOutsideClick.ts
import * as React from "react";

export function useOutsideClick<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  onOutside: () => void
) {
  // keep latest callback without re-binding the document listener
  const onOutsideRef = React.useRef(onOutside);
  React.useEffect(() => {
    onOutsideRef.current = onOutside;
  }, [onOutside]);

  React.useEffect(() => {
    function handler(e: MouseEvent) {
      const el = ref.current;
      if (!el) return;

      // if click is outside the element, fire
      if (!el.contains(e.target as Node)) {
        onOutsideRef.current();
      }
    }

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref]);
}
